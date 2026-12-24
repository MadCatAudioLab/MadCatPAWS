#!/usr/bin/env python3
"""Erro do Combine: procura, corrige e testa. Leia references/combine.md.
  python3 combine.py procurar arquivo.bin
  python3 combine.py corrigir arquivo.bin saida.bin    so acrescenta a correcao; serve no oficial e num porte ja pronto
  python3 combine.py testar arquivo.bin saida.bin      executa o trecho dos dois no simulador (unicorn)
Automatico so em ARM (familia do MK60). Em RISC-V, siga references/combine.md e use exemplos/combine/combine.c."""
import sys,re,struct,random,capstone
sys.dont_write_bytecode=True
from fw import *
TAM=17 # id, 15 bytes de teclas, modificadores no ultimo
# entra: r0 fila, r1 relatorio, ip relatorio anterior. Se ha modificador novo E tecla nova, envia antes o anterior + o modificador novo.
COD=bytes.fromhex('f0b585b005460c466646237c327c93431ad000270121625c705c8243174301311029f8d1002f0fd00021725c6846425401311029f9d1327c1a430274227802706946284600bf00bf2846214600bf00bf05b0f0bd'); CHAMA=(68,76)
RN={'r%d'%i:i for i in range(13)}|{'sb':9,'sl':10,'fp':11,'ip':12}
def bl(de,para):
    o=para-de-4; assert o%2==0 and -(1<<24)<=o<1<<24; s=o>>24&1; j1=(~(o>>23)^s)&1; j2=(~(o>>22)^s)&1
    return struct.pack('<2H',0xf000|s<<10|o>>12&0x3ff,0xd000|j1<<13|j2<<11|o>>1&0x7ff)
def addw(rd,rn,n): assert 0<=n<4096; return struct.pack('<2H',0xf200|(n>>11&1)<<10|rn,(n>>8&7)<<12|rd<<8|n&255)
def linhas(b):
    md=capstone.Cs(capstone.CS_ARCH_ARM,capstone.CS_MODE_THUMB|capstone.CS_MODE_MCLASS); i=CAB; o=[]
    while i<len(b)-1:
        x=next(md.disasm_lite(b[i:i+4],CARGA+i-CAB,1),None)
        if x: o.append((x[0],x[1],x[2]+' '+x[3])); i+=x[1]
        else: i+=2
    return o
def procura(b):
    """trechos: por na fila um relatorio de 17 bytes e guardar a copia dele como 'anterior'. Devolve [dict]"""
    l=linhas(b); r=[]
    for i,(a,_,t) in enumerate(l):
        if t.split()[0] not in('movs','mov.w') or not re.search(r' r2, #0x11$',t): continue
        c=l[max(0,i-8):i]; f=l[i+1] if i+1<len(l) else None
        if not f or not f[2].startswith('bl #'): continue
        n=next((k for k in range(len(c)-1,-1,-1) if c[k][2].startswith('bl #')),None)
        if n is None: continue
        antes={}; 
        for _,_,x in c[:n]:
            if m:=re.match(r'mov r1, (\w+)$',x): antes['r1']=m[1]
        ant=[re.match(r'(?:add\.w|addw|adds) r0, (\w+), #(\w+)$',x) for _,_,x in c[n+1:]]; ant=next((m for m in ant if m),None)
        fonte=next((m[1] for _,_,x in c[n+1:] if (m:=re.match(r'mov r1, (\w+)$',x))),None)
        if not ant or not fonte or antes.get('r1')!=fonte or ant[1] not in RN or not 4<=RN[ant[1]]<=11: continue
        base=next((re.match(r'(?:add\.w|addw|adds) '+fonte+r', (\w+), #(\w+)$',x) for _,_,x in reversed(l[max(0,i-14):i]) if re.match(r'(?:add\.w|addw|adds) '+fonte+r', (\w+), #',x)),None)
        r.append(dict(chama=c[n][0],envia=int(c[n][2][4:],16),reg=ant[1],desl=int(ant[2],0),pos=int(base[2],0) if base else None,trecho=c+[l[i],f]))
    # o ultimo byte (posicao + 16) tem de receber o modificador: "and #7; lsl; ... orrs; strb [x, #pos+16]"
    for x in r:
        x['modificador']=[hex(l[k][0]) for k,(_,_,t) in enumerate(l) if x['pos'] is not None and re.match(r'strb(\.w)? \w+, \[\w+, #%#x\]$'%(x['pos']+16),t) and any(re.search(r', #7$',y[2]) for y in l[max(0,k-9):k]) and any(y[2].startswith('lsl') for y in l[max(0,k-9):k])]
    for x in r: x['corrigido']=sum(t==f"bl #{x['envia']:#x}" for _,_,t in l)==1 # a rotina da fila e chamada de varios lugares; uma so chamada = correcao ja encaixada
    return r
def corrige(b,x):
    o=bytearray(b); a=off(x['chama']); assert o[a:a+4]==bl(x['chama'],x['envia']),'a chamada nao e a esperada'
    while len(o)%4: o.append(0)
    novo=CARGA+len(o)-CAB; c=bytearray(addw(12,RN[x['reg']],x['desl'])+COD)
    for p in CHAMA: c[4+p:8+p]=bl(novo+4+p,x['envia'])
    o[a:a+4]=bl(x['chama'],novo); o+=c; o+=b'\0'*(-len(o)%8)
    if len(o)>LIMITE: raise SystemExit(f'NAO CABE: {len(o)} bytes, limite {LIMITE}')
    return fecha(o)
def roda(b,x,atual,ant):
    """executa o trecho real, da chamada ate depois da copia, com um relatorio atual e um anterior dados"""
    from unicorn import Uc,UC_ARCH_ARM,UC_MODE_THUMB,UC_MODE_MCLASS,UC_HOOK_CODE; from unicorn import arm_const as A
    u=Uc(UC_ARCH_ARM,UC_MODE_THUMB|UC_MODE_MCLASS); u.mem_map(0x08000000,0x100000); u.mem_write(CARGA,b[CAB:]); u.mem_map(0x20000000,0x20000); u.mem_map(0xe0000000,0x100000); u.mem_write(0xe000ed88,b'\0\0\xf0\0')
    R=[getattr(A,'UC_ARM_REG_R%d'%i) for i in range(13)]; f,p=x['trecho'][0][0],0x20001000; saida=[]
    val={i:0x1000+i for i in range(13)}; fonte=next(m[1] for _,_,t in x['trecho'] if (m:=re.match(r'mov r1, (\w+)$',t)))
    val[RN[x['reg']]]=0x20002000; val[RN[fonte]]=p; val[0]=0x20003000; val[1]=p
    for i,v in val.items(): u.reg_write(R[i],v)
    u.mem_write(p,atual); u.mem_write(0x20002000+x['desl'],ant); u.reg_write(A.UC_ARM_REG_SP,0x2000f000); fila=[0x20003000]
    def hk(u,a,z,_): fila.append(u.reg_read(R[0])); saida.append(bytes(u.mem_read(u.reg_read(R[1]),TAM))); u.reg_write(A.UC_ARM_REG_PC,u.reg_read(A.UC_ARM_REG_LR))
    u.hook_add(UC_HOOK_CODE,hk,None,x['envia'],x['envia']); fim=x['trecho'][-1][0]+4
    u.emu_start(x['chama']|1,fim,count=10000); assert u.reg_read(A.UC_ARM_REG_PC)==fim and u.reg_read(A.UC_ARM_REG_SP)==0x2000f000,'nao terminou certo'
    assert len(set(fila))==1,'fila trocada'; assert all(u.reg_read(R[i])==val[i] for i in range(4,12)),'registrador estragado'
    return saida,bytes(u.mem_read(0x20002000+x['desl'],TAM))
def le(rels,ant=bytes(TAM)):
    """o que o computador entende lendo cada relatorio do primeiro ao ultimo bit: [(modificadores, tecla)]"""
    t=set(); m=ant[16]; r=[]
    t={k for k in range(120) if ant[1+k//8]>>k%8&1}
    for x in rels:
        for k in range(120):
            if x[1+k//8]>>k%8&1:
                if k not in t: t.add(k); r.append((m,k))
            else: t.discard(k)
        m=x[16]
    return r
def testa(b,o,x):
    rel=lambda m,*k:bytes([1])+sum(1<<i for i in k).to_bytes(15,'little')+bytes([m]); nada=rel(0)
    a,_=roda(b,x,rel(1,6),nada); d,_=roda(o,x,rel(1,6),nada)
    print('Ctrl+tecla, antes :',[y.hex(' ') for y in a],'-> modificador lido',le(a)[0][0]); print('Ctrl+tecla, depois:',[y.hex(' ') for y in d],'-> modificador lido',le(d)[0][0])
    assert le(a)[0][0]==0,'o original nao mostra o erro: nao entregue'; assert le(d)==[(1,6)]
    random.seed(1); extra=0
    for _ in range(1500):
        c=lambda n:rel(random.choice([0,0,1,2,8,random.randrange(256)]),*random.sample(range(120),random.randrange(n)))
        ant,atu=c(5),c(6); p,g=roda(b,x,atu,ant); q,h=roda(o,x,atu,ant); assert p==[atu] and g==h==atu
        nm=atu[16]&~ant[16]; nt=any(atu[i]&~ant[i] for i in range(1,16))
        if nm and nt: extra+=1; assert q==[ant[:0]+atu[:1]+ant[1:16]+bytes([ant[16]|nm]),atu] and all(m&nm==nm for m,_ in le(q,ant))
        else: assert q==p
    dif=[i for i in range(CAB,len(b)) if b[i]!=o[i]]; assert all(off(x['chama'])<=i<off(x['chama'])+4 for i in dif),'mudou byte fora do lugar'
    print(f'sorteio: 1500 relatorios certos, {extra} com o envio extra; os outros iguais ao original\nbytes trocados: {len(dif)}, todos na chamada {x["chama"]:#x}\nOK')
if __name__=='__main__':
    if len(sys.argv)<3 or sys.argv[1] not in('procurar','corrigir','testar') or len(sys.argv)!=(3 if sys.argv[1]=='procurar' else 4): raise SystemExit(__doc__)
    b=open(sys.argv[2],'rb').read(); placa,e=cabecalho(b)
    if e: raise SystemExit('PROBLEMA: '+'; '.join(e))
    if struct.unpack_from('<I',b,CAB)[0]>>20!=0x200: raise SystemExit('NAO E ARM: este script nao decide. Siga references/combine.md, parte "RISC-V".')
    r=[x for x in procura(b) if x['modificador'] and x['envia']>=CARGA]
    if len(r)!=1:
        if len(r)>1: raise SystemExit('AMBIGUO: '+', '.join(hex(x['chama']) for x in r)+'. Resolva na desmontagem.')
        raise SystemExit('NAO ACHEI o envio NKRO com os modificadores no fim. Bom sinal, mas nao e prova: confirme no simulador (references/combine.md, "Como confirmar").')
    x=r[0]
    if x['corrigido'] or b[off(x['envia'])+4:off(x['envia'])+24]==COD[:20]: raise SystemExit('JA CORRIGIDO: a chamada em %#x ja passa pela correcao.'%x['chama'])
    print(f"ERRO DO COMBINE PRESENTE: relatorio NKRO de {TAM} bytes com os modificadores no ultimo\n  envio em {x['chama']:#x} (rotina da fila {x['envia']:#x}); relatorio anterior em {x['reg']}+{x['desl']:#x}; modificadores gravados em {', '.join(x['modificador'])}")
    if sys.argv[1]=='corrigir': o=corrige(b,x); open(sys.argv[3],'wb').write(o); print('gravado',sys.argv[3],len(b),'->',len(o),'bytes, SHA-256',sha(o),'\nFalta: python3 combine.py testar',sys.argv[2],sys.argv[3])
    if sys.argv[1]=='testar':
        o=open(sys.argv[3],'rb').read(); assert not cabecalho(o)[1],cabecalho(o)[1]; testa(b,o,x)
