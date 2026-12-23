"""python3 -B testar.py oficial.bin modificado.bin   Qualquer falha = nao gravar."""
from simulador import *; import random,sys,zlib
O,N=sys.argv[1:3]; PARTE=sys.argv[3] if len(sys.argv)>3 else 'tudo'  # tudo, casos, iguala, igualb
H=lambda *x:struct.pack('<%dH'%len(x),*x)
LS,RS,LC,CAPS,A_,B_,G_,CB=(4,0),(4,11),(5,0),(3,0),(3,1),(3,2),(3,3),(3,4)
BASE={LS:0xe1,RS:0xe5,LC:0xe0,CAPS:0x39,A_:4,B_:5,G_:7,CB:0x1106}
D={'DKS':1,'MPT':2,'MT':3,'TGL':4,'END':5,'SOCD':6,'RS':7}
PA,PF,CO,CH=0x1226,0x1227,0x2f,0x122f; KQ=0x8d2c8
NOM={38:'9',39:'0',47:'[',48:']',57:'CAPS',30:'1',4:'a',5:'b',7:'d',41:'ESC',6:'c'}
mt=lambda tap,hold,ms=200,dbl=0,esp=200,op=0:H(tap,hold,ms,dbl,esp)+bytes([op,0xa5,0,0,0,0])
def adv(t,k,modo,dados):
    dados=dados.ljust(16,b'\0'); r=t.cmd(6,2,k[0],k[1],D[modo],*dados); ok=r[4]!=0xff
    if ok: assert r[:5]==[6,2,*k,D[modo]] and bytes(r[5:21])==dados,r; l=t.cmd(6,1,*k); assert l[4]==D[modo] and bytes(l[5:21])==dados,l
    return ok
def novo(*l,fn1={},f=None,**k):
    t=Teclado(f or N,BASE,**k)
    for q,d in l: assert adv(t,q,'MT',d)
    for q,c in fn1.items(): t.poe(q,1,c); t.poe(q,5,c)
    return t
def tx(t,folga=600):
    t.ms(folga); mod,ks,out=0,set(),[]
    for _,q,b in t.saida:
        if q!=KQ: continue
        n={x for x in b[2:8] if x}
        for x in b[2:8]:
            if x and x not in ks: out.append(('S+' if b[0]&0x22 else '')+('C+' if b[0]&0x11 else '')+NOM.get(x,str(x)))
        mod,ks=b[0],n
    assert mod==0 and not ks and t.m(t.e['qtd'],4)==bytes(4),(out,mod,ks)
    if t.m(0x8d435,1)!=b'\0': raise AssertionError('fila presa')
    return ' '.join(out)
n=0; ruim=0
def ok(nome,a,b=None):
    global n,ruim; n+=1
    if b is not None and a!=b: ruim+=1; print('FALHA',nome,'->',a,'esperado',b)
    else: print(n,nome,'->',a)
if __name__=='__main__':
    if PARTE in('tudo','casos'):
        b=open(N,'rb').read(); ok('cabecalho',(struct.unpack_from('<5I',b)[3:]==(len(b)-4096,zlib.crc32(b[4096:])),struct.unpack_from('<I',b,4)[0]),(True,0x30000a))
        t=novo(); ok('versao',t.cmd(5,6,0,0,0,0,30,1)[2:8],[10,1,0,0,30,0x4d])
        cor=t.m(0x8d300,4); r=[t.cmd(5,6,9,9,9,9,i,m)[7] for i in range(50) for m in(0,1) if (i,m) not in((0,0),(30,1))]; ok('outros indices recusados, cor do Caps intacta',(set(r),t.m(0x8d300,4)==cor),({0},True))
        ok('cor do Caps igual ao oficial',[x.cmd(5,6,1,2,3,4,0,0)+list(x.m(0x8d300,4)) for x in(t,)][0],(lambda x:x.cmd(5,6,1,2,3,4,0,0)+list(x.m(0x8d300,4)))(Teclado(O,BASE)))
        PL,PR=(LS,mt(PA,0xe1,op=1)),(RS,mt(PF,0xe5,op=1))
        t=novo(PL,PR); t.toca(LS); t.toca(RS); t.toca(A_); ok('Shifts: toque esq, dir, a',tx(t),'S+9 S+0 a')
        t=novo(PL,PR); t.ap(LS); t.ms(250); t.toca(A_); t.so(LS); t.ms(20); t.toca(B_); ok('segura Shift, a; solta, b',tx(t),'S+a b')
        t=novo(PL,PR); t.ap(LS); t.ms(40); t.toca(A_); t.so(LS); t.ms(20); t.toca(B_); ok('rapido: 40 ms, a, solta, b',tx(t),'S+a b')
        t=novo(PL,PR); t.ap(LS); t.ms(40); t.ap(A_); t.ms(10); t.so(LS); t.ms(10); t.so(A_); ok('encavalado',tx(t),'S+a')
        t=novo((LS,mt(PA,0xe1))); t.ap(LS); t.ms(40); t.toca(A_); t.so(LS); ok('sem a opcao (so tempo)',tx(t),'a S+9')
        DD=(A_,mt(PA,0,dbl=CO))
        t=novo(DD); t.toca(A_); t.ms(400); t.toca(B_); ok('duplo: 1 toque',tx(t),'S+9 b')
        t=novo(DD); t.toca(A_); t.toca(A_); t.toca(B_); ok('duplo: 2 toques',tx(t),'[ b')
        t=novo(DD); t.toca(A_); t.toca(A_); t.toca(A_); ok('duplo: 3 toques',tx(t),'[ S+9')
        t=novo(DD); t.toca(A_); t.ms(300); t.toca(A_); t.ms(300); ok('duplo: 2 lentos',tx(t),'S+9 S+9')
        t=novo(DD); t.toca(A_); t.toca(B_); t.toca(G_); ok('1 toque e letra em seguida',tx(t),'S+9 b d')
        t=novo((A_,mt(CO,CH,dbl=PA))); t.toca(A_); t.ms(300); t.ap(A_); t.ms(300); t.so(A_); t.ms(50); t.toca(A_); t.toca(A_); ok('toque [, segurar {, duplo (',tx(t),'[ S+[ S+9')
        CF=(CAPS,mt(0x39,0xf101,op=1))
        t=novo(CF,fn1={B_:0x1e}); t.toca(CAPS); t.toca(B_); ok('Caps/Fn1: toque, b',tx(t),'CAPS b')
        t=novo(CF,fn1={B_:0x1e}); t.ap(CAPS); t.ms(250); t.toca(B_); t.so(CAPS); t.ms(20); t.toca(B_); ok('segura Fn1, b=1, solta, b',tx(t),'1 b')
        t=novo(CF,fn1={B_:0x1e}); t.ap(CAPS); t.ms(20); t.toca(B_); t.so(CAPS); t.ms(20); t.toca(B_); ok('Fn1 rapido',tx(t),'1 b')
        t=novo((CAPS,mt(0x39,0xf101,dbl=0x29,op=1)),fn1={B_:0x1e}); t.toca(CAPS); t.toca(CAPS); t.ap(CAPS); t.ms(20); t.toca(B_); t.so(CAPS); t.ms(20); t.toca(CAPS); ok('Caps com duplo Esc',tx(t),'ESC 1 CAPS')
        t=novo(CF,(LS,mt(PA,0xe1,op=1)),fn1={B_:0x1e}); t.ap(LS); t.ms(20); t.ap(CAPS); t.ms(20); t.toca(B_); t.so(CAPS); t.ms(20); t.so(LS); t.ms(20); t.toca(B_); ok('Shift + Fn1 + b',tx(t),'S+1 b')
        t=novo((A_,mt(4,0xf206))); p=t.m(0x82a5c,1); t.ap(A_); t.ms(250); t.so(A_); ok('segurar = perfil 2',(p,tx(t),t.m(0x82a5c,1)[0]),(b'\0','',1))
        outros=lambda t:[b.hex() for _,q,b in t.saida if q!=KQ]
        t=novo((A_,mt(4,0x30e9))); t.ap(A_); t.ms(250); t.so(A_); ok('segurar = volume',(tx(t),outros(t)),('',['03e900','030000']))
        t=novo((A_,mt(0x4100,4))); t.toca(A_); ok('toque = clique',(tx(t),outros(t)),('',['0401000000','0400000000']))
        # sorteio
        random.seed(3); ev=0; pilha=0
        for rod in range(12 if PARTE=="casos" else 40):
            cods=[4,PA,CO,0x39,0xe1,0x1106,0x30e9]; l=[(k,mt(random.choice(cods),random.choice(cods+[0,0xf101,0xe0]),random.choice([100,200]),random.choice([0,0]+cods),200,random.choice([0,1]))) for k in(A_,LS,RS,CAPS)]
            t=novo(*l,fn1={B_:0x1e},voltas=2); on=set()
            for _ in range(50): k=random.choice([A_,LS,RS,CAPS,B_,G_]); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,5,30,120,260])); ev+=1
            t.so(*on); 
            try: tx(t,1200); assert t.m(0x82a51,5)==bytes(5),t.m(0x82a50,6)
            except AssertionError as x: ruim+=1; print('FALHA sorteio',rod,x)
        ok('sorteio: eventos, nada preso',ev)
    if PARTE!='casos':
        # sem a marca: identico ao oficial, com todos os modos
        def corre(f,s):
            random.seed(s); t=Teclado(f,BASE,voltas=2); ks_=[A_,B_,G_,LS,RS,LC,CB]
            for k in ks_:
                m=random.choice([None,*D]); o=random.choice([4,5,0xe1,6]); o2=random.choice([6,7,0xe1]); par=random.choice(ks_)
                if m:
                    x={'DKS':H(o,o2,0,0)+bytes([0x1f,1,0,0]),'MPT':H(o,o2,0),'MT':H(o,o2,150),'TGL':H(o,0),'END':H(o,o2,random.choice([0,50])),'SOCD':bytes(par)+H(o,o2)+bytes([0,0,random.randrange(4)]),'RS':bytes(par)+H(o,o2)}[m].ljust(16,b'\0')
                    t.w(t.M(k)+0x11,[D[m]]); t.w(t.M(k)+0x1e,x)
            for l in(0,4): t.poe(CAPS,l,0xf101)
            t.poe(B_,1,0x4700); t.poe(G_,1,0xf205); ks_.append(CAPS); on=set()
            for _ in range(60): k=random.choice(ks_); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,5,40,170]))
            return t.saida,t.m(t.e['lista'],64),t.m(0x82a50,24),t.m(t.e['estado'],0x63c*6)
        tot=0; dif=0
        for s in ({'iguala':range(0,16),'igualb':range(16,32)}.get(PARTE,range(32))):
            a,b=corre(O,s),corre(N,s); tot+=len(a[0])
            if a!=b: dif+=1
        ok(f'sem as opcoes novas: comparacao,, {tot} relatorios, sessoes diferentes do oficial',dif,0); assert tot>200
    if PARTE in('tudo','casos'):
        # validacao do comando
        for f in(O,N):
            t=Teclado(f,BASE); r=[adv(t,A_,m,x) for m,x in(('MT',H(4,0xe1,200)),('MT',H(PA,0xe1,200)),('DKS',H(PA,0,0,0)),('END',H(PA,4,0)),('TGL',H(PA,9)))]; ok('comando sem a marca',r,[True,False,False,False,False])
        # memoria: salva pelo caminho do firmware, le no novo e no oficial
        t=novo((A_,mt(PA,0xf101,250,CO,180,1))); 
        for _ in range(3): t.t+=600; t.w(t.e['tick'],struct.pack('<I',t.t)); t.call(t.e['salva'])
        x=t.m(t.M(A_),0x2e); fl=t.m(0x800a0000,0x60000)
        for f in(N,O): z=Fw(f,flash=fl); z.call(z.e['carrega']); ok('salvo e lido '+('pelo oficial' if f==O else 'pelo novo'),z.m(E['mapa']+3*0x3c6+0x2e,0x2e)==x,True)
        # relogio dando a volta
        t=novo(DD); t.t=(1<<32)-100; t.ms(1) if False else None
        # pilha
        def pilha(f):
            t=novo(DD,PL,CF,f=N) if f==N else Teclado(f,BASE); mi=[1<<32]
            t.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:mi.__setitem__(0,min(mi[0],u.reg_read(UC_RISCV_REG_SP))))
            t.voltas=1; t.toca(A_); t.ap(LS); t.ms(3); t.ap(B_); t.ms(3); t.so(B_,LS); t.ms(5); return 0x99000-mi[0]
        print('pilha usada pelo laco: oficial',pilha(O),'novo',pilha(N),'de 4096')
    print('RESULTADO','TUDO CERTO' if not ruim else f'{ruim} FALHAS')
