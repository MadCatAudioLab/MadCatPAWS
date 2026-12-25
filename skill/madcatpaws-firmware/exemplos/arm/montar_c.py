#!/usr/bin/env python3
"""python3 -B montar_c.py pasta_do_teclado oficial.bin saida.bin [--fn] [-v]   Compila o patch em C, encaixa no firmware ARM e confere. --fn: com os modos da Fn (v12). Sem --fn sai um .bin menor que o aprovado: o aprovado da etapa 1 e o da receita em assets/. So monta: quem aprova e o testar_arm.py.
A pasta tem alvo.h, tudo.c, ganchos.S e mapa.py (molde: ../mk60-2.0.9.0). Precisa de clang, ld.lld (pacotes clang e lld) e "pip install capstone".
Faltou espaco? O codigo de fabrica que os ganchos deixam sem uso (LIVRE, em mapa.py) recebe funcoes nossas; o resto vai para o fim do arquivo."""
import sys,os,struct,zlib,hashlib,subprocess,tempfile,importlib.util,json,shutil
sys.dont_write_bytecode=True; D=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[D]
from achar import Codigo,CARGA,CAB,num
from portar_arm import salto,elf,mov
LIMITE=0x28000
CC='clang --target=thumbv7em-none-eabi -mcpu=cortex-m4 -mfloat-abi=soft -Oz -fomit-frame-pointer -mllvm -inline-threshold=0 -mllvm -disable-block-placement -ffreestanding -fno-builtin -ffunction-sections -fdata-sections -fno-asynchronous-unwind-tables -fno-unwind-tables -Wall -Wno-incompatible-library-redeclaration -Wno-unused-function -c'
def quer(c,m):
    if not c: raise SystemExit('RECUSADO: '+m)
def monta(pasta,b,fala=print,fn=False):
    s=importlib.util.spec_from_file_location('mapa',os.path.join(pasta,'mapa.py')); M=importlib.util.module_from_spec(s); s.loader.exec_module(M)
    quer(hashlib.sha256(b).hexdigest()==M.SHA,'o arquivo nao e o oficial '+M.NOME); C=Codigo(b); T=tempfile.mkdtemp()
    r=lambda c:subprocess.check_call(c,shell=True)
    # tudo numa pasta so: compilado de ae64-pro/, cada .c pegaria o alvo.h do AE64, e nao o deste teclado
    for f in('ae64-pro/taphold.c','ae64-pro/sticky.c','ae64-pro/mouse.c','ae64-pro/luz.c','ae64-pro/ajustes.c','combine/combine.c'): shutil.copy(os.path.join(D,'..',f),T)
    for f in('alvo.h','tudo.c','ganchos.S'): shutil.copy(os.path.join(pasta,f),T)
    r(f'{CC} {"-DFN_MODOS" if fn else ""} {T}/tudo.c -o {T}/c.o'); r(f'clang --target=thumbv7em-none-eabi -mcpu=cortex-m4 -c {T}/ganchos.S -o {T}/g.o')
    # quem cabe onde: as maiores primeiro, nos espacos livres; o que sobrar vai para o fim
    fim=(CARGA+len(b)+3)&~3; lugar=[[a,z,[]] for a,z in sorted(M.LIVRE,key=lambda x:x[0]-x[1])]; final=[]; secs=[]
    for f in('c.o','g.o'):
        d,S,nome,_=elf(f'{T}/{f}'); secs+=[(x[5],f,n,x[8]) for x,n in zip(S,nome) if x[2]&2 and x[5] and not n.startswith('.ARM')]
    quer(not[n for _,_,n,_ in secs if n.startswith(('.data','.bss'))],'variavel global: use a RAM de alvo.h')
    for t,f,n,al in sorted(secs,reverse=True):
        for l in lugar:
            a=(l[0]+max(al,4)-1)&~(max(al,4)-1)
            if n.startswith('.text') and a+t<=l[1]: l[0]=a+t; l[2].append((a,f,n)); break
        else: final.append((f,n))
    ld='SECTIONS{\n'; k=0
    for l in lugar:
        for a,f,n in l[2]: ld+=f' .p{k} {a:#x} : {{ {T}/{f}({n}) }}\n'; k+=1
    ld+=f' .fim {fim:#x} : {{ '+' '.join(f'{T}/{f}({n})' for f,n in final)+' }\n /DISCARD/ : { *(.ARM*) *(.comment) *(.note*) }\n}\n'; open(f'{T}/l.ld','w').write(ld)
    r(f'ld.lld --no-relax -e {fim} -T {T}/l.ld '+' '.join(f'--defsym={n}={v|1:#x}' for n,v in M.SIM.items())+f' {T}/c.o {T}/g.o -o {T}/p.elf')
    d,S,nome,sim=elf(f'{T}/p.elf'); sy={n:v&~1 for n,v,i,x in sim if n and i>>4 and x}; o=bytearray(b); usados=[]
    def poe(a,novo):
        p=a-CARGA; quer(not any(x<p+len(novo) and p<y for x,y in usados),f'dois trechos no mesmo lugar: {a:#x}'); usados.append((p,p+len(novo)))
        if p+len(novo)>len(o): o.extend(b'\0'*(p+len(novo)-len(o)))
        o[p:p+len(novo)]=novo
    livre=0
    for x,n in zip(S,nome):
        if x[2]&2 and x[5] and x[1]==1:
            quer(x[3]>=fim or any(a<=x[3] and x[3]+x[5]<=z for a,z in M.LIVRE),'secao fora do lugar '+n); poe(x[3],d[x[4]:x[4]+x[5]]); livre+=x[5] if x[3]<fim else 0
    trechos=[(a,z) for a,z in M.LIVRE]
    for a,velho,novo in M.GANCHOS:
        n=len(velho.split('; ')); i=C.ins(a,n); quer(C.txt(a,n)==velho,f'{a:#x}: esperava "{velho}", ha "{C.txt(a,n)}"'); tam=sum(C.t[x][0] for x,_,_ in i); c=b''
        for t in novo:
            p=t.replace(',',' ').split()
            if p[0]=='nop': c+=b'\x00\xbf'
            elif p[0]=='mov': c+=mov(p[1],p[2])
            else: quer(p[0] in('bl','b.w') and(p[1] in sy or p[1].startswith('0x')),'gancho: '+t); c+=salto(a+len(c),sy.get(p[1]) or int(p[1],16),p[0]=='bl')
        quer(len(c)<=tam,f'{a:#x}: o gancho tem {len(c)} bytes e o trecho, {tam}'); poe(a,c); trechos.append((a,a+tam))
    # nada de fora pode saltar para o meio do que mudou
    dentro=lambda a:any(x<=a<y for x,y in trechos)
    for a,(z,m,op) in C.t.items():
        if (m[0]=='b' and m.split('.')[0] not in('bic','bics','bfi','bfc','bkpt') or m in('cbz','cbnz')) and '#' in op and not dentro(a):
            alvo=num(op.split(',')[-1]); quer(not any(x<alvo<y for x,y in M_h(M,C)) and not any(x<=alvo<y for x,y in M.LIVRE),f'{a:#x} salta para {alvo:#x}, que mudou') if a in REAL(C) else None
    topo=struct.unpack_from('<I',b,CAB)[0]; quer(M.RAM+M.RAM_TAM==topo and M.RAM%8==0,'RAM no topo da pilha')
    quer(any(struct.unpack_from('<I',b,q+4)[0]+struct.unpack_from('<I',b,q+8)[0]==topo and 0x20000000<=struct.unpack_from('<I',b,q+4)[0]<topo for q in range(CAB,len(b)-15,4)),'a partida nao zera a RAM ate o topo da pilha')
    for a in M.PILHA: quer(struct.unpack_from('<I',b,a-CARGA)[0]==topo,f'pilha em {a:#x}'); poe(a,struct.pack('<I',M.RAM))
    o+=b'\0'*(-len(o)%8); quer(len(o)<=LIMITE,f'nao cabe: {len(o)} bytes para {LIMITE}'); struct.pack_into('<2I',o,12,len(o)-CAB,zlib.crc32(bytes(o[CAB:])))
    for i in range(CAB,len(b)): quer(o[i]==b[i] or any(x<=i<y for x,y in usados),f'byte fora dos ganchos: {i:#x}')
    fala(f'{M.NOME}: codigo nosso {sum(x[0] for x in secs)} bytes, {livre} em espaco reaproveitado | arquivo {len(b)} -> {len(o)}, sobram {LIMITE-len(o)}')
    return bytes(o),M,sy,secs
_r={}
def REAL(C):
    """enderecos de instrucao de verdade: leitura em linha reta (dentro de tabelas pode haver engano, e ai o montador recusa para voce olhar)"""
    if id(C) not in _r:
        a=CARGA+CAB; s=set()
        while a<CARGA+len(C.b)-1:
            if a in C.t: s.add(a); a+=C.t[a][0]
            else: a+=2
        _r[id(C)]=s
    return _r[id(C)]
def M_h(M,C): return [(a,a+sum(C.t[x][0] for x,_,_ in C.ins(a,len(v.split('; '))))) for a,v,_ in M.GANCHOS]
if __name__=='__main__':
    if len(sys.argv)<4: raise SystemExit(__doc__)
    b=open(sys.argv[2],'rb').read(); fn='--fn' in sys.argv; o,M,sy,secs=monta(sys.argv[1],b,fn=fn); open(sys.argv[3],'wb').write(o)
    json.dump({'E':M.E,'R':{},'func':31 if fn else 15,'versao':12 if fn else 10,'placa':struct.unpack_from('<I',b,4)[0]},open(sys.argv[3]+'.mapa.json','w'))
    if '-v' in sys.argv: [print(f'  {t:5} {n}') for t,_,n,_ in sorted(secs,reverse=True)]
    print('SHA-256',hashlib.sha256(o).hexdigest(),'| CRC',f'{zlib.crc32(o[CAB:]):08x}','| NAO TESTADO: rode testar_arm.py oficial.bin',sys.argv[3],sys.argv[3]+'.mapa.json')
