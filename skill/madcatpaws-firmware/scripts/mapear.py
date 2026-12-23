#!/usr/bin/env python3
"""Primeiro contato com um .bin de teclado, de qualquer processador. So le.
  python3 mapear.py arquivo.bin                 processador, endereco de carga, textos e tabela de comandos HID
  python3 mapear.py arquivo.bin --lista s.txt   grava a desmontagem inteira, com enderecos resolvidos e quem chama cada rotina
  python3 mapear.py arquivo.bin --ver s.txt 0x8002d2b6 [linhas]
Conferido em: MK60 2.0.5.0 (ARM Cortex-M4) e AE64 Pro V0.0.5.0 e V0.1.0.0 (RISC-V, HPMicro). Fora desses, trate o resultado como pista."""
import sys,struct,re,collections
sys.dont_write_bytecode=True
from fw import MAGIA,CAB,sha
import zlib
R=['zero','ra','sp','gp','tp','t0','t1','t2','s0','s1','a0','a1','a2','a3','a4','a5','a6','a7','s2','s3','s4','s5','s6','s7','s8','s9','s10','s11','t3','t4','t5','t6']
s12=lambda x:x-4096 if x&0x800 else x
def abre(f):
    b=open(f,'rb').read()
    if b[:4]!=MAGIA: raise SystemExit('Nao comeca com a5 5a af be: nao e um .bin Sparklink conhecido.')
    placa,ini,tam,crc=struct.unpack_from('<4I',b,4); e=[]
    if ini!=CAB or tam!=len(b)-CAB: e.append('tamanho nao confere (arquivo cortado ou alterado)')
    elif crc!=zlib.crc32(b[CAB:]): e.append('CRC32 nao confere')
    return b,placa,e
def processador(b):
    w0,w1=struct.unpack_from('<2I',b,CAB)
    if w0>>20 in(0x100,0x200) and w1&1: return 'arm'      # pilha na RAM e endereco impar de inicio (Thumb)
    if w0&0x7f in(0x17,0x37,0x6f,0x73,0x13): return 'riscv' # auipc, lui, jal, csr ou addi logo no comeco
    return None
def ponteiros(b,cpu):
    """Enderecos absolutos que o codigo monta ou guarda."""
    p=collections.Counter()
    for i in range(CAB,len(b)-3,4): p[struct.unpack_from('<I',b,i)[0]]+=1
    if cpu=='riscv':
        for i in range(CAB,len(b)-24,2):
            w=struct.unpack_from('<I',b,i)[0]
            if w&0x7f!=0x37: continue
            for j in range(i+4,i+20,2):
                x=struct.unpack_from('<I',b,j)[0]
                if x&0x707f==0x13 and x>>15&31==w>>7&31: p[((w&0xfffff000)+s12(x>>20))&0xffffffff]+=1
    else:
        for i in range(CAB,len(b)-12,2):
            a,c=struct.unpack_from('<2H',b,i)
            if a&0xfbf0!=0xf240: continue
            f=lambda a,c:(a&15)<<12|(a>>10&1)<<11|(c>>12&7)<<8|c&255
            for j in range(i+4,i+12,2):
                a2,c2=struct.unpack_from('<2H',b,j)
                if a2&0xfbf0==0xf2c0 and c2>>8&15==c>>8&15: p[f(a2,c2)<<16|f(a,c)]+=1
    return p
def textos(b): return {m.start():m[0] for m in re.finditer(rb'(?<=\x00)[\x20-\x7e\x1b\r\n]{6,}(?=\x00)',b) if m.start()>=CAB}
def carga(b,p):
    """Endereco do byte 0 do arquivo: a diferenca (ponteiro - posicao de texto) que mais se repete."""
    v=collections.Counter(); t=textos(b)
    for a in p:
        if a<0x1000 or a>=0xe0000000: continue
        for s in t:
            if (a-s)&0xff==0: v[a-s]+=1
    return v.most_common(3)
def comandos(b,base,cpu):
    """Tabela de comandos: varias entradas [quantidade, ponteiro para uma lista de rotinas]. O comando e 'categoria sub'."""
    n=len(b); W=lambda o:struct.unpack_from('<I',b,o)[0]; dentro=lambda a:CAB<=a-base<n
    def ent(o):
        if o+8>n: return None
        q,a=struct.unpack_from('<2I',b,o); q&=0xff
        if not(1<=q<=40 and dentro(a) and a%4==0 and a-base+4*q<=n): return None
        r=[W(a-base+4*i) for i in range(q)]
        return r if all(dentro(x&~1) and (cpu!='arm' or x&1) for x in r) else None
    melhor=(0,0)
    o=CAB
    while o<n-8:
        k=0
        while ent(o+8*k): k+=1
        if k>melhor[0]: melhor=(k,o)
        o+=8*k if k else 4
    k,o=melhor
    return (o+base,[ent(o+8*i) for i in range(k)]) if k>=8 else (None,[])
def lista(b,base,cpu,saida):
    import capstone as cs
    md=cs.Cs(cs.CS_ARCH_ARM,cs.CS_MODE_THUMB|cs.CS_MODE_MCLASS) if cpu=='arm' else cs.Cs(cs.CS_ARCH_RISCV,cs.CS_MODE_RISCV32|cs.CS_MODE_RISCVC)
    ins=[]; i=CAB
    while i<len(b)-1:
        parou=i
        for a,t,m,o in md.disasm_lite(b[i:],base+i): ins.append((a,m,o)); parou=a+t-base
        if parou==i: ins.append((base+i,'.short',hex(struct.unpack_from('<H',b,i)[0]))); parou=i+2
        i=parou
    tx=textos(b); reg={}; ch=collections.defaultdict(list); out=[]; gp=None; num=lambda s:int(s.lstrip('#'),0)
    def nota(a): s=tx.get(a-base); return ' ; %#x%s'%(a,' '+repr(s[:60].decode()) if s else '')
    for a,m,o in ins:
        p=[x.strip() for x in o.split(',')]; n=''
        try:
            if cpu=='riscv':
                c=m[2:] if m.startswith('c.') else m; imm=lambda s:num(s)
                if c=='lui': reg[p[0]]=(imm(p[1])<<12)&0xffffffff
                elif c=='auipc': reg[p[0]]=(a+(imm(p[1])<<12))&0xffffffff
                elif c in('addi','mv') and len(p)==3 and p[1] in reg:
                    reg[p[0]]=(reg[p[1]]+imm(p[2]))&0xffffffff; n=nota(reg[p[0]])
                    if p[0]=='gp' and gp is None: gp=reg['gp']
                elif c in('jal','j'):
                    d=imm(p[-1]); d=a+d if not base<=d<base+len(b) else d; ch[d].append(a); n=' -> %#x'%d
                    if c=='jal': reg={k:v for k,v in reg.items() if k[0]=='s' or k=='gp'}
                elif c[0]=='b' and c not in('bseti',): d=imm(p[-1]); d=a+d if not base<=d<base+len(b) else d; n=' -> %#x'%d
                else:
                    q=re.match(r'(-?\w+)\((\w+)\)$',p[-1])
                    if q and q[2] in reg: n=nota((reg[q[2]]+imm(q[1]))&0xffffffff)
                    if c=='jalr' and q and q[2] in reg: ch[(reg[q[2]]+imm(q[1]))&0xffffffff].append(a)
                    if c[0]!='s' and p[0] in reg and p[0]!='gp': reg.pop(p[0])
            else:
                if m.startswith('movw'): reg[p[0]]=num(p[1])
                elif m.startswith('movt') and p[0] in reg: reg[p[0]]=reg[p[0]]&0xffff|num(p[1])<<16; n=nota(reg[p[0]])
                elif m in('bl','b.w','b') and p[0][0]=='#': ch[num(p[0])].append(a)
                elif m.startswith('ldr') and '[pc' in o:
                    q=re.search(r'#(-?\w+)\]',o); d=(a+4&~3)+(int(q[1],0) if q else 0); n=nota(struct.unpack_from('<I',b,d-base)[0])
        except (ValueError,IndexError,struct.error): pass
        out.append((a,m,o,n))
    with open(saida,'w') as f:
        for a,m,o,n in out:
            if a in ch: f.write('\n%#x: << %s\n'%(a,' '.join('%#x'%c for c in ch[a][:12])))
            f.write('%#x %s %s%s\n'%(a,m,o,n))
    print('gravado',saida,len(out),'instrucoes',('gp = %#x'%gp) if gp else '')
if __name__=='__main__':
    A=sys.argv
    if len(A)<2: raise SystemExit(__doc__)
    if '--ver' in A:
        s,al=A[A.index('--ver')+1:][:2]; al=int(al,0); q=int(A[-1]) if A[-1].isdigit() else 60; k=0
        for l in open(s):
            t=l.split(' ',1)[0].rstrip(':\n')
            if t and int(t,16)>=al: print(l.rstrip()); k+=1
            if k>=q: break
        raise SystemExit
    b,placa,e=abre(A[1]); cpu=processador(b); print('SHA-256',sha(b),'|',len(b),'bytes | placa',hex(placa)); [print('PROBLEMA:',x) for x in e]
    print('processador:',{'arm':'ARM Cortex-M (Thumb)','riscv':'RISC-V de 32 bits',None:'nao reconhecido: pare e olhe os primeiros bytes a mao'}[cpu])
    if not cpu: raise SystemExit(1)
    v=carga(b,ponteiros(b,cpu)); base=v[0][0]; print('endereco do byte 0:',hex(base),'| codigo em',hex(base+CAB),'| votos',[(hex(x),n) for x,n in v],'' if v[0][1]>3*v[1][1] else '<- POUCO CLARO: confira a mao')
    for o,s in textos(b).items():
        if re.search(rb'V\d+\.\d|20[2-3]\d|Pro\b|mk\d|MK\d|Config|backup|Param',s): print('  texto',hex(base+o),repr(s.decode().strip())[:90])
    t,l=comandos(b,base,cpu)
    if t:
        vaz=collections.Counter(x for r in l for x in r).most_common(1)[0][0]; print('tabela de comandos HID em',hex(t),'(categoria: sub=rotina; "." = vazio)')
        for i,r in enumerate(l): print('  %02x:'%i,' '.join('.' if x==vaz else '%d=%#x'%(j,x&~1) for j,x in enumerate(r)))
    else: print('tabela de comandos HID: nao encontrada')
    if '--lista' in A: lista(b,base,cpu,A[A.index('--lista')+1])
