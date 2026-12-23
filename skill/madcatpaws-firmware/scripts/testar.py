#!/usr/bin/env python3
"""python3 testar.py oficial.bin modificado.bin   Compara no simulador. Qualquer falha = nao entregar o .bin."""
import sys,random,struct
sys.dont_write_bytecode=True
from simulador import *; from fw import cabecalho
if len(sys.argv)!=3: raise SystemExit(__doc__)
O,N=sys.argv[1:]; falhas=0
def teste(nome,f):
    global falhas
    try: r=f(); print('ok   ',nome,'->',r)
    except Exception as x: falhas+=1; print('FALHA',nome,'->',type(x).__name__,x)
LS,A,B=(3,0),(2,1),(2,2); T={LS:0xe1,A:4,B:5,(4,0):0xe0,(2,3):0x1106}
def ig(a,b): assert a==b,(a,b); return a
def cab():
    for f in(O,N): ig(cabecalho(open(f,'rb').read())[1],[])
    return 'tamanho e CRC certos'
def versao(): c=Fw(N); r=c.cmd(5,6,0,0,0,0,30,1); return ig((r[0],r[5]),(10,0x4d))
def digita():
    r=[]
    for f in(O,N):
        random.seed(5); t=Teclado(f,T); on=set()
        for _ in range(200): k=random.choice(list(T)); (t.solta if k in on else t.aperta)(k); on^={k}; t.ms(2)
        r.append(t.saida)
    assert r[0] and r[0]==r[1],'relatorios diferentes'; return f'{len(r[0])} relatorios identicos ao oficial'
def sticky():
    def novo(m): t=Teclado(N,T); ig(t.cmd(5,6,0x20,3,m,0,45,0)[:6],[0x20,3,m,0,45,0x4d]); t.saida=[]; return t
    t=novo(0); t.toca(LS); t.toca(A); ig(t.texto(),('a',0))
    t=novo(2); t.toca(LS); t.toca(A); t.toca(B); ig(t.texto(),('Ab',0))
    t=novo(2); t.toca(LS); t.ms(900); t.toca(A); ig(t.texto(),('a',0))
    t=novo(2); t.aperta(LS); t.ms(50); t.toca(A); t.toca(B); t.solta(LS); t.toca(A); ig(t.texto(),('ABa',0)); return 'toque, tempo esgotado, segurar e desligado'
H=lambda *x:struct.pack('<%dH'%len(x),*x)
tap=lambda toque,segura,duplo=0,outra=0,ms=200,espera=200:H(toque,segura,ms,duplo,espera)+bytes([outra,0xa5,0,0,0,0])
def taphold():
    S,P,C_,CAPS=(3,0),(2,1),(2,2),(2,0); AB,CO=0x1226,0x2f; n=lambda *x:[(b>0,c) for b,c in x]
    def novo(k,d,fn=None):
        t=Teclado(N,{S:0xe1,P:4,C_:5,CAPS:0x39}); assert t.avancada(*k,3,d),'o comando recusou'
        if fn: t.w(t.M(*C_)+2,H(fn)); t.w(t.M(*C_)+10,H(fn))
        t.saida=[]; return t
    t=novo(S,tap(AB,0xe1,0,1)); t.toca(S); t.toca(P); t.ms(300); ig(t.codigos(),n((1,38),(0,4)))
    t=novo(S,tap(AB,0xe1,0,1)); t.aperta(S); t.ms(40); t.toca(P); t.solta(S); t.toca(C_); t.ms(300); ig(t.codigos(),n((1,4),(0,5)))
    t=novo(P,tap(AB,0,CO)); t.toca(P); t.ms(300); t.toca(P); t.toca(P); t.toca(P); t.toca(C_); t.ms(300); ig(t.codigos(),n((1,38),(0,47),(1,38),(0,5)))
    t=novo(CAPS,tap(0x39,0xf101,0,1),0x1e); t.toca(CAPS); t.aperta(CAPS); t.ms(250); t.toca(C_); t.solta(CAPS); t.toca(C_); t.ms(300); ig(t.codigos(),n((0,57),(0,30),(0,5)))
    t=novo(P,tap(4,0xf206)); t.aperta(P); t.ms(250); t.solta(P); ig(t.m(t.e['perfil'],1)[0],1)
    o=Fw(O); assert o.avancada(2,1,3,H(4,0xe1,200)) and not o.avancada(2,1,3,H(AB,0xe1,200)),'o oficial deveria recusar'
    random.seed(3)
    for _ in range(25):
        t=novo(S,tap(random.choice([4,AB,0x39]),random.choice([0xe1,0xf101,0,0x1106]),random.choice([0,CO,5]),random.choice([0,1]))); on=set()
        for _ in range(40): k=random.choice([S,P,C_,CAPS]); (t.solta if k in on else t.aperta)(k); on^={k}; t.ms(random.choice([1,5,30,120,260]))
        for k in list(on): t.solta(k)
        t.ms(900); t.codigos(); ig(t.m(t.e['camada']+1,5),bytes(5))
    return 'toque, segurar, duplo, Fn, perfil, digitacao rapida; 1000 eventos sem nada preso'
def avancadas_iguais():
    tot=0
    for sm in range(24):
        r=[]
        for f in(O,N):
            random.seed(sm); ks=[(2,1),(2,2),(2,3),(3,0),(4,0)]; t=Teclado(f,dict(zip(ks,(4,5,6,0xe1,0xe0))))
            for k in ks:
                m=random.randrange(8); a,b=random.choice([4,5,0xe1]),random.choice([6,7]); par=random.choice(ks)
                if m: t.avancada(*k,m,{1:H(a,b,0,0)+bytes([0x1f]*2+[0]*2),2:H(a,b,0),3:H(a,b,150),4:H(a,0),5:H(a,b,0),6:bytes(par)+H(a,b,0)+bytes([random.randrange(4)]),7:bytes(par)+H(a,b,0)}[m].ljust(16,b'\0'))
            t.saida=[]; on=set()
            for _ in range(80): k=random.choice(ks); (t.solta if k in on else t.aperta)(k); on^={k}; t.ms(random.choice([1,5,40,170]))
            r.append(t.saida)
        assert r[0]==r[1],('mudou com as funcoes de fabrica',sm); tot+=len(r[0])
    return f'{tot} relatorios identicos ao oficial, com todos os modos avancados'
def mouse():
    q=[]
    for d in(400,800,1600):
        t=Teclado(N,{A:0x4700}); ig(t.cmd(5,6,d&255,d>>8,15,0,44,0)[5],0x4d); t.saida=[]; t.aperta(A); t.ms(1000); x=t.mouse(); assert abs(x[0]-d)<=max(5,d*.01) and x[1:]==(0,0),(d,x); n=len(t.saida); t.solta(A); m=t.mouse(); t.ms(200); ig(t.mouse(),m); q.append(x[0])
    return q
def luz():
    cs=[]
    for f in(O,N):
        c=Fw(f); c.w(c.e['ligada'],[1]); c.w(c.e['brilho'],struct.pack('<H',256)); c.w(c.e['rgb'],[1]+[0]*31); c.w(c.e['evento']+1,[4])
        for r in range(6):
            for k in range(15): c.w(c.e['tecla']+r*0x690+k*0x50,[1])
        cs.append(c)
    n=0; viu=set()
    for modo in range(16):
        for c in cs: c.w(c.e['luz']+5,[3,modo,80,80,0,1])
        for _ in range(30):
            for c in cs: c.tick+=10; c.call(c.e['tarefa'])
            a,b=[c.m(c.e['quadro'],360) for c in cs]; viu.add(a); assert all((x^y)&0xffffff==0 for x,y in zip(struct.unpack('<90I',a),struct.unpack('<90I',b))),f'L{modo+1} mudou'; n+=1
    assert len(viu)>50,'a luz nao variou: o teste nao prova nada'; return f'{n} quadros L1 a L16 iguais ao oficial'
def luz_perfil():
    alvo=(23,37,52); o=[]
    for efeito in(0,2,4,11):
        cs=[]
        for f in(O,N):
            c=Fw(f); c.w(c.e['ligada'],[1]); c.w(c.e['brilho'],struct.pack('<H',256)); c.w(c.e['rgb'],[1]+[0]*31); c.w(c.e['evento']+1,[4]); c.w(c.e['luz']+5,[3,0,80,80,0,1])
            for l in range(8):
                for r in range(6):
                    for k in range(21): c.w(c.e['mapa']+r*0x3c6+k*0x2e+l*2,struct.pack('<H',4))
            for r in range(6):
                for k in range(15): c.w(c.e['tecla']+r*0x690+k*0x50,[1])
            cs.append(c)
        a,b=cs; m=sum(1<<x for x in alvo)
        b.cmd(5,6,255,0,0,255,9,0); b.cmd(5,6,2,20,20,0,13,0)
        for i in range(3): b.cmd(5,6,*struct.pack('<I',m>>32*i&0xffffffff),17+i,0)
        b.cmd(5,6,efeito,10,80,0,31,0); b.w(b.e['evento'],[b.m(b.e['evento'],1)[0]|8]); mudou=0
        for t in range(250):
            for c in cs: c.tick+=10; c.call(c.e['tarefa'])
            q=[struct.unpack('<90I',c.m(c.e['quadro'],360)) for c in cs]; d={i for i in range(90) if (q[0][i]^q[1][i])&0xffffff}
            assert d<=set(alvo),('teclas fora da escolha mudaram',efeito,t,d-set(alvo)); mudou+=bool(d)
            if t>200: assert not d,('nao voltou ao normal',efeito,t)
        assert mudou>20,(efeito,'nada acendeu'); o.append(mudou)
    return f'so as teclas escolhidas mudam e depois voltam {o}'
def memoria():
    c=Fw(N); random.seed(1); val={}
    for p in range(4):
        c.w(c.e['perfil'],[p]); c.call(c.e['p_carrega'])
        for i,v in((0,[random.randrange(256) for _ in range(4)]),(45,[0x20,3,p+1,0])): c.cmd(5,6,*v,i,0); val[p,i]=v
        c.call(c.e['p_salva'])
    c.cmd(5,6,0x40,6,20,0,44,0); c.call(c.e['g_salva']); c.call(c.e['g_carrega']); ig(c.cmd(5,6,0,0,0,0,44,1)[:4],[0x40,6,20,0])
    for p in range(4):
        c.w(c.e['perfil'],[p]); c.call(c.e['p_carrega'])
        for i in(0,45): ig(c.cmd(5,6,0,0,0,0,i,1)[:4],val[p,i])
    d=tap(0x1226,0xf101,0x2f,1); assert c.avancada(2,1,3,d); c.call(c.e['m_salva']); a=c.e['mapa']+2*0x3c6+0x2e; c.w(a,bytes(0x2e)); c.call(c.e['m_carrega']); ig((c.m(a+0x11,1),c.m(a+0x1e,16)),(b'\3',d))
    o=Fw(O); o.w(o.e['cab_flash'],c.m(c.e['cab_flash'],0x28000)); o.call(o.e['g_carrega'])
    for p in range(4): o.w(o.e['perfil'],[p]); o.call(o.e['p_carrega'])
    return 'ajustes guardados por perfil; o oficial le a memoria de volta'
for n,f in(('cabecalho',cab),('versao',versao),('digitacao igual',digita),('sticky',sticky),('tap/hold avancado',taphold),('avancadas de fabrica',avancadas_iguais),('mouse',mouse),('luz normal igual',luz),('luz do perfil',luz_perfil),('memoria',memoria)): teste(n,f)
print('RESULTADO:','TUDO CERTO' if not falhas else f'{falhas} FALHA(S): NAO ENTREGAR'); sys.exit(bool(falhas))
