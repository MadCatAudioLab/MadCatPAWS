"""python3 -B testar_arm.py oficial.bin modificado.bin mapa.json [partes]   Qualquer FALHA = nao gravar. Roda as partes em paralelo."""
import sys,random,zlib,os,json,struct,subprocess
sys.dont_write_bytecode=True; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from simulador import *
O,N,MAPAJ=sys.argv[1:4]; X=json.load(open(MAPAJ)); E=X['E']; FUNC=X['func']; RAM=E['RAM_NOVA']; PARES=X.get('func2',0)&2; RAM_TAM=E.get('RAM_TAM',1400); FL=E.get('FILAS'); KQ,MQ,CQ=(FL['teclado'],FL['mouse'],FL['midia']) if FL else (E['PENDENTE']+0x10,E['PENDENTE']+0x30,E['PENDENTE']+0x20)
# firmware com o Combine errado de fabrica: a referencia das comparacoes e o oficial com SO essa correcao (scripts/combine.py), provada em separado na parte "combine"
REF=O
if FL:
    REF=MAPAJ+'.ref.bin'
    if not os.path.exists(REF):
        sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','scripts')); import combine as _c; _b=open(O,'rb').read(); _p=_c.procura(_b); assert len(_p)==1,'combine: esperava um trecho'; open(REF+f'.{os.getpid()}','wb').write(_c.corrige(_b,_p[0])); os.replace(REF+f'.{os.getpid()}',REF)
H=lambda *x:struct.pack('<%dH'%len(x),*x); P=lambda b:struct.unpack('<%dI'%(len(b)//4),b); W32=lambda v:list(u32(v)); n=ruim=0
T0=lambda f,*a,**k:Teclado(f,E,*a,**k)
def ok(nome,a,b=True):
    global n,ruim; n+=1
    if a!=b: ruim+=1; print('FALHA',nome,'->',str(a)[:300],'esperado',str(b)[:300],flush=True)
    else: print('ok   ',nome,'->',str(a)[:110],flush=True)
IDX=set(T0(O).idx); livre=[k for k in sorted(IDX) if k[1]<15 and k[0] in(1,2,5)]
def pos(k): return k if k in IDX else livre.pop()
LS,RS,LC,CAPS,A_,B_,G_,CB,FN=[pos(k) for k in((4,0),(4,11),(5,0),(3,0),(3,1),(3,2),(3,3),(3,4),(5,10))]
BASE={LS:0xe1,RS:0xe5,LC:0xe0,CAPS:0x39,A_:4,B_:5,G_:7,CB:0x1106}
D={'DKS':1,'MPT':2,'MT':3,'TGL':4,'END':5,'SOCD':6,'RS':7}; PA,PF,CO,CH=0x1226,0x1227,0x2f,0x122f
NOM={38:'9',39:'0',47:'[',48:']',57:'CAPS',30:'1',4:'a',5:'b',7:'d',41:'ESC',6:'c'}
mt=lambda tap,hold,ms=200,dbl=0,esp=200,op=0:H(tap,hold,ms,dbl,esp)+bytes([op,0xa5,0,0,0,0])
def adv(t,k,modo,dados):
    dados=dados.ljust(16,b'\0'); r=t.cmd(6,2,k[0],k[1],D[modo],*dados); q=r[4]!=0xff
    if q: assert r[:5]==[6,2,*k,D[modo]] and bytes(r[5:21])==dados,r; l=t.cmd(6,1,*k); assert l[4]==D[modo] and bytes(l[5:21])==dados,l
    return q
def novo(*l,fn1={},**k):
    t=T0(N,BASE,**k)
    for q,d in l: assert adv(t,q,'MT',d)
    for q,c in fn1.items(): t.poe(q,1,c); t.poe(q,5,c)
    return t
def tx(t,folga=600):
    t.ms(folga); mod,ks,out=0,set(),[]
    for _,q,b in t.saida:
        if q!=KQ: continue
        for x in b[2:8]:
            if x and x not in ks: out.append(('S+' if b[0]&0x22 else '')+('C+' if b[0]&0x11 else '')+NOM.get(x,str(x)))
        mod,ks=b[0],{x for x in b[2:8] if x}
    assert mod==0 and not ks and t.m(E['QUANTAS'],4)==bytes(4),(out,mod,ks); assert t.m(RAM+5,1)==b'\0','fila presa'; return ' '.join(out)
def seguro(f):
    try: return f()
    except (AssertionError,RuntimeError) as x: return f'{type(x).__name__} {x}'
def base():
    b=open(N,'rb').read(); ok('cabecalho',(struct.unpack_from('<2I',b,12)==(len(b)-4096,zlib.crc32(b[4096:])),b[:8]==open(O,'rb').read()[:8],len(b)<=0x28000),(True,)*3)
    t=T0(N,BASE); ok('versao e funcoes',t.cmd(5,6,0,0,0,0,30,1)[2:8],[X.get('versao',10),FUNC,X.get('func2',0),0,30,0x4d]); ok('partida zera a RAM do patch',Fw(N,E).m(RAM,RAM_TAM)==bytes(RAM_TAM))
    r=[t.cmd(5,6,9,9,9,9,i,m)[7] for i,m in((46+(FUNC>>5&1)+(FUNC>>7&1)+(X.get('func2',0)&1),0),(46+(FUNC>>5&1)+(FUNC>>7&1)+(X.get('func2',0)&1),1),(200,0),(30,0))]; ok('indices invalidos recusados',r,[0]*4); [t.cmd(5,6,9,9,9,9,i,0) for i in(8,44,45)]
    ok('valores invalidos nao gravam',[t.cmd(5,6,0,0,0,0,i,1)[2:6] for i in(8,44,45)],[[1,0,0,0],[32,3,15,0],[32,3,0,0]])
    for f in(O,N):
        t=T0(f,BASE); ok('06 02 sem a marca, '+('oficial' if f==O else 'novo'),[adv(t,A_,m,x) for m,x in(('MT',H(4,0xe1,200)),('MT',H(PA,0xe1,200)),('DKS',H(PA,0,0,0)),('END',H(PA,4,0)),('TGL',H(PA,9)))],[True,False,False,False,False])
    # Combine: no oficial e no novo, o modificador sai antes ou no comeco do relatorio comum
    for f in(O,N):
        r=[]
        for cod,mod,k in((0x1106,1,6),(0x131d,3,0x1d),(0x1807,8,7)):
            t=T0(f,{CB:cod}); t.toca(CB); q=[b for _,q,b in t.saida if q==KQ]; p=next((b for b in q if k in b[2:8]),None); bom=bool(p) and p[0]&mod==mod  # no instante em que a tecla aparece, o modificador ja tem de estar la
            r.append(bom and all(x==KQ for _,x,b in t.saida) and q[-1]==bytes(8))
        ok('Combine com o modificador primeiro, '+('oficial' if f==O else 'novo'),r,[f!=O or not FL]*3)
def casos():
    PL,PR=(LS,mt(PA,0xe1,op=1)),(RS,mt(PF,0xe5,op=1)); c=lambda nome,f,b:ok(nome,seguro(f),b)
    def s(*passos,cfg=(),fn1={}):
        def f():
            t=novo(*cfg,fn1=fn1)
            for p in passos:
                if isinstance(p,int): t.ms(p)
                else: getattr(t,p[0])(*p[1:])
            return tx(t)
        return f
    c('Shifts: toque esq, dir, a',s(('toca',LS),('toca',RS),('toca',A_),cfg=(PL,PR)),'S+9 S+0 a')
    c('segura Shift, a; solta, b',s(('ap',LS),250,('toca',A_),('so',LS),20,('toca',B_),cfg=(PL,PR)),'S+a b')
    c('rapido: 40 ms, a, solta, b',s(('ap',LS),40,('toca',A_),('so',LS),20,('toca',B_),cfg=(PL,PR)),'S+a b')
    c('encavalado',s(('ap',LS),40,('ap',A_),10,('so',LS),10,('so',A_),cfg=(PL,PR)),'S+a')
    c('sem a opcao (so tempo)',s(('ap',LS),40,('toca',A_),('so',LS),cfg=((LS,mt(PA,0xe1)),)),'a S+9')
    DD=(A_,mt(PA,0,dbl=CO)); c('duplo: 1 toque',s(('toca',A_),400,('toca',B_),cfg=(DD,)),'S+9 b'); c('duplo: 2 toques',s(('toca',A_),('toca',A_),('toca',B_),cfg=(DD,)),'[ b')
    c('duplo: 3 toques',s(('toca',A_),('toca',A_),('toca',A_),cfg=(DD,)),'[ S+9'); c('duplo: 2 lentos',s(('toca',A_),300,('toca',A_),300,cfg=(DD,)),'S+9 S+9'); c('1 toque e letra em seguida',s(('toca',A_),('toca',B_),('toca',G_),cfg=(DD,)),'S+9 b d')
    c('toque [, segurar {, duplo (',s(('toca',A_),300,('ap',A_),300,('so',A_),50,('toca',A_),('toca',A_),cfg=((A_,mt(CO,CH,dbl=PA)),)),'[ S+[ S+9')
    CF=(CAPS,mt(0x39,0xf101,op=1)); F1={B_:0x1e}
    c('Caps/Fn1: toque, b',s(('toca',CAPS),('toca',B_),cfg=(CF,),fn1=F1),'CAPS b'); c('segura Fn1, b=1, solta, b',s(('ap',CAPS),250,('toca',B_),('so',CAPS),20,('toca',B_),cfg=(CF,),fn1=F1),'1 b')
    c('Fn1 rapido',s(('ap',CAPS),20,('toca',B_),('so',CAPS),20,('toca',B_),cfg=(CF,),fn1=F1),'1 b')
    c('Caps com duplo Esc',s(('toca',CAPS),('toca',CAPS),('ap',CAPS),20,('toca',B_),('so',CAPS),20,('toca',CAPS),cfg=((CAPS,mt(0x39,0xf101,dbl=0x29,op=1)),),fn1=F1),'ESC 1 CAPS')
    c('Shift + Fn1 + b',s(('ap',LS),20,('ap',CAPS),20,('toca',B_),('so',CAPS),20,('so',LS),20,('toca',B_),cfg=(CF,(LS,mt(PA,0xe1,op=1))),fn1=F1),'S+1 b')
    t=novo((A_,mt(4,0xf206))); t.ap(A_); t.ms(250); t.so(A_); ok('segurar = perfil 2',(seguro(lambda:tx(t)),t.m(E['PERFIL'],1)[0]),('',1))
    outros=lambda t:[b.hex() for _,q,b in t.saida if q in(CQ,MQ)]
    t=novo((A_,mt(4,0x30e9))); t.ap(A_); t.ms(250); t.so(A_); ok('segurar = volume',(seguro(lambda:tx(t)),outros(t)),('',['03e900','030000'])); t=novo((A_,mt(0x4100,4))); t.toca(A_); ok('toque = clique',(seguro(lambda:tx(t)),outros(t)),('',['0401000000','0400000000']))
    random.seed(3); ev=preso=0
    for rod in range(12):
        cods=[4,PA,CO,0x39,0xe1,0x1106,0x30e9]; t=novo(*[(k,mt(random.choice(cods),random.choice(cods+[0,0xf101,0xe0]),random.choice([100,200]),random.choice([0,0]+cods),200,random.choice([0,1]))) for k in(A_,LS,RS,CAPS)],fn1=F1); on=set()
        for _ in range(50): k=random.choice([A_,LS,RS,CAPS,B_,G_]); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,5,30,120,260])); ev+=1
        t.so(*on); r=seguro(lambda:tx(t,1200)); preso+=r.startswith('Asser') or t.m(E['CAMADAS']+1,5)!=bytes(5)
    ok(f'sorteio de tap/hold, {ev} eventos: sessoes com algo preso',preso,0)
    if not FL: return  # daqui para baixo, so provado no MK60 2.0.9.0
    # MT de fabrica e avancado ao mesmo tempo: o de fabrica sai como no oficial, o avancado parado nao mexe nele
    r=[]
    for f in(O,N):
        t=T0(f,BASE); assert adv(t,A_,'MT',H(4,0xe1,150))
        if f==N: assert adv(t,G_,'MT',mt(5,0xe0,150,6,150)) and adv(t,CAPS,'MT',mt(0x39,0xf101,op=1))
        else: t.poe(G_,0,5)
        if f==N: t.toca(G_); t.ms(400); t.toca(CAPS); t.ms(400)
        t.cru=[]; h=t.t
        for p in((A_,20),(A_,250),(B_,10)):
            t.ap(p[0]); t.ms(p[1]); t.so(p[0]); t.ms(40)
        t.ap(A_); t.ms(30); t.toca(B_); t.so(A_); t.ms(300); r.append([(a-h,b) for a,_,b in t.cru])
    ok('MT de fabrica igual ao oficial com MT avancado em outras teclas',(r[0]==r[1],len(r[0])>6),(True,True))
def igual(lote=range(10)):
    def corre(f,s):
        random.seed(s); t=T0(f,BASE); ks=[A_,B_,G_,LS,RS,LC,CB]
        for k in ks:
            m=random.choice([None,*(x for x in D if not(PARES and x in('SOCD','RS')))]); # na v17 esses dois mudam de proposito: testar_pares.py
            o=random.choice([4,5,0xe1,6]); o2=random.choice([6,7,0xe1]); par=random.choice(ks)
            if m: t.w(t.M(k)+0x11,[D[m]]); t.w(t.M(k)+0x1e,{'DKS':H(o,o2,0,0)+bytes([0x1f,1,0,0]),'MPT':H(o,o2,0),'MT':H(o,o2,150),'TGL':H(o,0),'END':H(o,o2,random.choice([0,50])),'SOCD':bytes(par)+H(o,o2)+bytes([0,0,random.randrange(4)]),'RS':bytes(par)+H(o,o2)}[m].ljust(16,b'\0'))
        for l in(0,4): t.poe(CAPS,l,0xf101)
        t.poe(B_,1,0x30e9); t.poe(G_,1,0xf205); t.poe(A_,1,0x1106); ks.append(CAPS); on=set()
        for _ in range(60): k=random.choice(ks); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,5,40,170]))
        if PARES: return t.cru,t.m(E['CAMADAS'],6),t.m(E['PERFIL'],2),t.m(E['MAPA'],0x3c6*6) # a v17 le os sensores de outro jeito: a memoria deles difere
        return t.cru,t.m(E['CAMADAS'],6),t.m(E['PERFIL'],2),t.m(E['ESTADO'],E['LINHA_ESTADO']*6),t.m(E['PENDENTE'],16),t.m(E['REL'],0x70 if FL else 36),t.m(E['MAPA'],0x3c6*6)
    tot=dif=0
    for s in lote:
        a,b=corre(REF,s),corre(N,s); tot+=len(a[0]); dif+=a!=b
    ok(f'funcoes desligadas: {tot} relatorios e a memoria, sessoes diferentes do oficial',(dif,tot>100),(0,True)); ok('o teste sabe falhar',corre(O,1)!=corre(O,2))
def grava(t,i,*b): r=t.cmd(5,6,*b,i,0); assert r[2:8]==[*b,i,0x4d],(i,b,r[:8])
def le(t,i): return tuple(t.cmd(5,6,0,0,0,0,i,1)[2:6])
M_={LS:0xe1,LC:0xe0,A_:4,B_:5,G_:7}
def texto(t):
    t.ms(1200); ks=set(); out=[]; k=[b for _,q,b in t.saida if q==KQ]
    for b in k:
        out+=[(b[0],x) for x in b[2:8] if x and x not in ks]; ks={x for x in b[2:8] if x}
    assert not k or k[-1]==bytes(8),'modificador preso'; assert t.m(E['QUANTAS'],4)==bytes(4) and t.m(RAM+280,3)==bytes(3),'sobrou algo'; return out
def sticky():
    def stk(mods=0xff,ms=800): t=T0(N,M_); grava(t,45,ms&255,ms>>8,mods,0); return t
    t=stk(); t.toca(LS); t.toca(A_); t.toca(B_); ok('sticky: Shift, a, b = A b',texto(t),[(2,4),(0,5)]); t=stk(); t.toca(LS); t.ms(900); t.toca(A_); ok('sticky: passou do tempo',texto(t),[(0,4)])
    t=stk(); t.ap(LS); t.ms(30); t.toca(A_); t.so(LS); t.ms(30); t.toca(B_); ok('sticky: Shift segurado com a, depois b',texto(t),[(2,4),(0,5)]); t=stk(); t.toca(LS); t.toca(LC); t.toca(A_); t.toca(B_); ok('sticky: Shift, Ctrl, a',texto(t),[(3,4),(0,5)])
    t=stk(1); t.toca(LS); t.toca(A_); ok('sticky: so o Ctrl ligado',texto(t),[(0,4)]); t=stk(); t.toca(LS); t.ap(A_); t.ms(5); t.ap(B_); t.ms(40); t.so(A_,B_); ok('sticky: a e b encavaladas = A b',texto(t),[(2,4),(0,5)])
    random.seed(11); dif=ev=0
    for rod in range(12): # sorteio contra um modelo do EPKL escrito a parte
        mods=random.choice([0xff,2,1]); ms=random.choice([200,400,800]); t=stk(mods,ms); arm={}; virt={}; press=set(); esp=[]; on=set()
        for _ in range(45):
            k=random.choice(list(M_)); agora=t.t; virt={m:h for m,h in virt.items() if agora-h<ms}; c=M_[k]; mod=c>=0xe0
            if k in on:
                on.discard(k); t.so(k)
                if mod:
                    press.discard(c)
                    if c in arm:
                        h=arm.pop(c)
                        if agora-h<ms: virt[c]=h
            else:
                on.add(k); t.ap(k)
                if mod:
                    press.add(c)
                    if mods>>(c&7)&1 and c not in virt: arm[c]=agora
                else: esp.append((sum(1<<(m&7) for m in press|set(virt)),c)); arm={}; virt={}
            t.ms(random.choice([12,25,60,130,ms+30])); ev+=1
            while any(abs(t.t-h-ms)<4 for h in[*arm.values(),*virt.values()]): t.ms(1)
        t.so(*on); dif+=seguro(lambda:texto(t))!=esp
    ok(f'sticky: sorteio de {ev} eventos contra o modelo',dif,0)
    t=stk(); t.poe(FN,0,0xf101); t.poe(FN,4,0xf101); t.toca(LS); t.toca(FN); t.toca(A_); ok('sticky + Fn: nada preso',len(texto(t)),1)
def mouse():
    if not FUNC&4: return
    soma=lambda t,i:sum(struct.unpack('b',b[i:i+1])[0] for _,q,b in t.saida if q==MQ); MM={A_:0x4700,B_:0x4600,G_:0x4900,LS:0x4a01,LC:0x4100,CAPS:0x4200}; bot=lambda t:[b[1] for _,q,b in t.saida if q==MQ]
    for dpi in(100,800,2400,10000):
        t=T0(N,MM); grava(t,44,dpi&255,dpi>>8,20,0); t.ap(A_); t.ms(1000); t.so(A_); t.ms(40); s=soma(t,2); ok(f'mouse {dpi}: {s} contagens em 1 s',abs(s-dpi)<=max(4,dpi*.04))
        t=T0(N,MM); grava(t,44,dpi&255,dpi>>8,20,0); t.ap(B_); t.ms(500); t.so(B_); t.ms(40); s=soma(t,2); ok(f'   esquerda, 0,5 s: {s}',abs(s+dpi/2)<=max(4,dpi*.06))
    t=T0(N,MM); t.ap(LS); t.ms(1000); t.so(LS); t.ms(40); s=soma(t,4); ok(f'roda 15 por s: {s}',14<=s<=17 and soma(t,2)==0); t=T0(N,MM); t.ap(A_,G_); t.ms(500); t.so(A_,G_); t.ms(40); x,y=soma(t,2),soma(t,3); ok(f'diagonal: {x},{y}',abs(x-400)<20 and abs(y-400)<20)
    t=T0(N,MM); t.ap(LC); t.ms(60); t.so(LC); t.ms(60); ok('clique',[b.hex() for _,q,b in t.saida if q==MQ],['0401000000','0400000000']); t=T0(N,MM); t.ap(LC); t.ms(20); t.ap(CAPS); t.ms(20); t.so(LC); t.ms(20); t.so(CAPS); t.ms(20); ok('dois botoes',bot(t),[1,3,2,0])
    t=T0(N,MM); t.ap(LC); t.ms(20); t.ap(A_); t.ms(200); t.so(A_); t.ms(50); b=set(bot(t)); t.so(LC); t.ms(20); ok('arrastar',(b,bot(t)[-1]),({1},0)); t=T0(N,MM); t.ap(A_); t.ms(100); t.so(A_); t.ms(100); k=len(t.saida); t.ms(300); ok('soltou, parou',len(t.saida),k)
    ts=[a for a,q,b in t.saida if q==MQ]; ok('um relatorio a cada 4 ms ou mais',min(b-a for a,b in zip(ts[1:],ts[2:]))>=4); ok('aviso de mouse apagado',t.v(E['BANDEIRAS'])&0x100,0)
    t=T0(N,{A_:4,FN:0xf101}); [t.poe(A_,l,0x4700) for l in(1,5)]; t.ap(FN); t.ms(30); t.ap(A_); t.ms(200); t.so(FN); t.ms(30); t.so(A_); t.ms(50); k=len(t.saida); t.ms(300); ok('mouse na camada Fn, solta a Fn antes: para',(k>5,len(t.saida)),(True,k))
    t=T0(N,{A_:0x4100,B_:0x4200,FN:0xf101}); [t.poe(A_,l,4) for l in(1,5)]; [t.poe(B_,l,0x4200) for l in(1,5)]
    for f in(lambda:t.ap(A_),lambda:t.ap(B_),lambda:t.ap(FN),lambda:t.so(A_)): f(); t.ms(30)
    x=bot(t); t.so(B_); t.ms(30); t.so(FN); t.ms(30); ok('dois cliques, entra na Fn, solta um: o outro continua',(x,bot(t)[-1]),([1,3,2],0))
    t=T0(N,{A_:0x4100,FN:0xf101}); [t.poe(A_,l,4) for l in(1,5)]
    for f in(lambda:t.ap(A_),lambda:t.ap(FN),lambda:t.so(A_)): f(); t.ms(30)
    ok('clique, entra na Fn, solta: o botao solta',bot(t),[1,0])
ORD=E.get('ordem_efeitos') or [0]  # no app, efeito 1 = estatico
class Luz(Teclado):
    def __init__(s,f,*a,**k): super().__init__(f,E,*a,**k); s.call(E['prepara_luz']); [s.quadro() for _ in range(80)]; s.t=max(s.t,7000); [s.quadro(E.get('ANIMACAO',10)) for _ in range(4 if 'ANIMACAO' not in E else 10)]; s.w(E['AJUSTES_LUZ']+5,[1,ORD[1]]); s.quadro()  # animacao de ligar; ate 5,5 s o firmware nao pinta Caps nem Fn
    qual=lambda s,a:{E['ESTADO_LUZ']:0,E['ESTADO_LUZ']+0x228:1}.get(a,2)
    def quadro(s,ms=10): s.t+=ms; s.call(E['tarefa_luz']); return [x&0xffffff for x in P(s.m(E['QUADRO'],360))]
def luz():
    if not FUNC&8: return
    AJ=E['AJUSTES_LUZ']+5; PINT=E['PINTURA']; EV=E['EVENTOS']; dif=quad=0; viu=set()
    for op in(0,1):
        for modo in range(16):
            r=[]
            for f in(O,N):
                t=Luz(f,{A_:4}); t.w(AJ,[op,modo]); x=[]
                if modo==3: t.w(PINT,b''.join(u32(0xff102030+i) if i%7==0 and i!=45 else bytes(4) for i in range(90)))
                for q in range(40):
                    if q==20: t.or_(E['LED_CAPS'],2)
                    x.append(t.quadro())
                r.append(x); quad+=40
            dif+=r[0]!=r[1]; viu|={tuple(q) for q in r[1]}
    ok(f'luz de fabrica identica a oficial, {quad//2} quadros com Caps, L1 a L16, ligada e desligada',(dif,len(viu)>100),(0,True))
    fn={(0,1):0x1e,(1,1):0x4700,(2,1):0xf101,(3,1):0xf205,(3,2):0xf206,(3,3):0xf301,(4,2):0xf501,(5,1):1,(3,4):0x30e9,(3,5):0x1106,(4,3):0xffff,(4,4):0}; r=[]
    for f in(O,N):
        t=Luz(f); [t.w(t.M((l,c)),H(*[fn.get((l,c),1)]*8)) for l in range(6) for c in range(21)]; t.or_(E['BANDEIRAS'],0x20); r.append(t.quadro())
    ok('luz da camada Fn de fabrica igual a oficial',r[0],r[1]); novas=[0xff000000|0x111111*(i+1) for i in range(8)]; [grava(t,i,*W32(c)) for i,c in enumerate(novas)]
    q=t.quadro(); ok('cores da Fn escolhidas',[q[l*15+c]|0xff000000 for l,c in((0,1),(1,1),(2,1),(3,2),(3,1),(3,3),(5,1),(4,2))],[novas[i] for i in(1,2,3,4,5,6,7,3)]); t.w(AJ,[1,ORD[1],75,75,0,4]); [grava(t,i,0,0,0,0) for i in range(1,8)]; x=[t.quadro() for _ in range(6)][-1]; ok('luz da Fn desligada: segurar a Fn nao muda o RGB',len(set(x)),1)
    t=Luz(N); [x.w(AJ,[1,ORD[1],75,75,0,4]) for x in(t,)]; grava(t,0,0,0x80,0xff,0xff); t.w(PINT+180,u32(0xffffffff)); a=t.quadro(); x=Luz(N); x.w(AJ,[1,ORD[1],75,75,0,4]); x.quadro(); b=x.quadro(); a=t.quadro(); t.or_(E['LED_CAPS'],2); c=t.quadro(); ok('Caps: apagado segue o RGB, aceso com a cor',(a[0]==a[45] and a[45]==b[45],hex(c[45])),(True,'0xff8000')); t.w(AJ,[0]); q=t.quadro(); ok('Caps com o RGB desligado',(hex(q[45]),sum(1 for x in q if x)),('0xff8000',1))
    if FL:
        r=[]
        for f,z in((O,0),(N,1),(N,2),(N,3)):
            t=Luz(f)
            if z: grava(t,8,z,0,0,0)
            t.w(EV,u32(t.v(EV)&~0x100)); t.w(AJ,[3]); t.quadro(); t.quadro(); t.acesos=[]; t.w(AJ,[0]); t.quadro(); t.quadro(); r.append(t.acesos[-1]&3)
        ok('LEDs com o RGB desligado: oficial; sul, norte, ambos',r,[1,1,2,3])
def luzperfil():
    if not FUNC&8: return
    AJ=E['AJUSTES_LUZ']+5; EV=E['EVENTOS']
    MASK=lambda ks:[sum(1<<(x&31) for x in ks if x>>5==w) for w in range(3)]; TE=[16,31,45,89]
    def prep(teclas,cor=0xffff0000,jeito=(3,20,20,255),fade=31,ef=(0,0,0,0),mais=(),op=1,modo=0,perfil=0,bit=0):
        t=Luz(N); t.w(E['PERFIL'],[perfil]); t.w(AJ,[op,ORD[modo+1],75,75,0,4]); grava(t,9+perfil,*W32(cor)); grava(t,13+perfil,*jeito); m=MASK(teclas); m[2]|=fade<<26|bit<<31; [grava(t,17+3*perfil+i,*W32(m[i])) for i in range(3)]; grava(t,31,*ef)
        for j,(c,ks) in enumerate(mais): grava(t,32+4*j,*W32(c)); [grava(t,33+4*j+i,*W32(v)) for i,v in enumerate(MASK(ks))]
        for _ in range(60): t.quadro()
        return t
    V=0xff0000; t=prep(TE); rgb=t.quadro(); t.or_(EV,8); s=[t.quadro() for _ in range(160)]; f=''.join('#' if q[16]==V else '.' for q in s).rstrip('.'); ok('pisca 3 x 200/200 ms (o motor oficial so redesenha a cada 10 ou 20 ms: a ultima pode sobrar 1 quadro)',f in[('#'*20+'.'*20)*2+'#'*k for k in(20,21)]); ok('   so as teclas escolhidas mudam',all(q[i]==rgb[i] for q in s for i in range(90) if i not in TE) and all(len({q[i] for i in TE})==1 for q in s[:100])); ok('   no fim volta ao RGB',s[-1]==rgb)
    t=prep(TE,jeito=(3|0x80,20,20,255)); t.or_(EV,8); ok('pisca e fica aceso',[t.quadro() for _ in range(160)][-1][16],V); t=prep(TE,jeito=(127,10,10,255)); ok('sem parar',[t.quadro()[16]==V for _ in range(400)].count(True),200)
    x=prep(TE,cor=0).quadro()[16]; ch=next(c for c in(16,8,0) if not x>>c&255); t=prep(TE,cor=0xff000000|255<<ch,jeito=(1,100,0,50),fade=5); t.or_(EV,8); v=[(t.quadro()[16]>>ch&255)/255 for _ in range(180)]; ok('acende em 500 ms e apaga aos poucos',(v[0]<.05,all(v[i]<=v[i+1]+.01 for i in range(50)),all(x==1 for x in v[50:100])),(True,)*3)
    t=prep(TE,mais=[(0xff00ff00,[17,18]),(0xff0000ff,[60]),(0xffffffff,[61])],jeito=(127,100,0,255)); q=t.quadro(); ok('quatro cores',[q[i] for i in(16,17,18,60,61)],[V,0xff00,0xff00,0xff,0xffffff]); t=prep([],jeito=(127,100,0,255),bit=1); t.w(t.M((2,5))+4,H(0xf205)); ok('tecla do perfil (Fn2), sem segurar a Fn',t.quadro()[35],V)
    ruins=[]; viva=0; TT=TE+[20,50,70,75]; fora=[i for i in range(90) if i not in TT]
    for e in range(1,17):
        r=[]
        for liga in(0,1): t=prep(TT,ef=(e if liga else 0,0,80,0),cor=0xff00ff00 if liga else 0,modo=8); r.append([t.quadro() for _ in range(120)])
        dentro={q[i] for q in r[1] for i in TT}
        if any(a[i]!=b[i] for a,b in zip(*r) for i in fora) or any(c&0xff00ff for c in dentro): ruins.append(e)
        viva+=any(c for c in dentro)
    ok('L1 a L16 so nas teclas escolhidas, na cor certa',(ruins,viva),([],16)); ruins=[]
    for m in(6,7,13):
        for e in(7,8,14):
            r=[]
            for liga in(0,1): t=prep(TE,ef=(e if liga else 0,0,80,0),cor=0xff00ff00 if liga else 0,modo=m); r.append([[x for i,x in enumerate(t.quadro()) if i not in TE] for _ in range(200)])
            if r[0]!=r[1]: ruins.append((m+1,e))
    ok('RGB em L7, L8 e L14 intacto com os mesmos efeitos por cima',ruins,[]); t=prep(TE,ef=(1,10,80,0)); t.or_(EV,8); s=[t.quadro()[16]==V for _ in range(130)]; ok('efeito por 1 s ao entrar',(all(s[25:95]),any(s[101:])),(True,False))
    t=prep(TE,ef=(1,0,80,0),op=0); t.quadro(); q=t.quadro(300); ok('RGB desligado: so as teclas do perfil',([q[i] for i in TE],sum(1 for x in q if x)),([V]*4,4)); g=[]
    for e in range(1,17): t=prep(TE,ef=(e,0,80,0),cor=0xffffffff); g.append((e,len({tuple(t.quadro()) for _ in range(60)})>1))
    ok('so o L1 e estatico, como no app',[e for e,m in g if not m],[1])
    t=prep(TE,jeito=(1,20,20,255)); grava(t,29,0,0,0,0); ok('testar agora',t.quadro()[16],V)
def memoria():
    def salva(t):
        for _ in range(4): t.t+=600; t.call(E['tarefa_salva'])
    random.seed(5); t=T0(N,{A_:4}); val={}
    for i in[*range(8),*range(9,29),*range(31,44)]: val[i]=tuple(random.randrange(256) for _ in range(4)); grava(t,i,*val[i])
    val[8]=(3,0,0,0); val[44]=(0x40,6,30,0); val[45]=(0xf4,1,0x22,0); [grava(t,i,*val[i]) for i in(8,44,45)]; assert adv(t,A_,'MT',mt(PA,0xf101,250,CO,180,1)); mp=t.m(t.M(A_),0x2e); salva(t); fl=t.flash(); z=T0(N,flash=fl); ok('46 ajustes salvos e lidos ao ligar',{i:le(z,i) for i in val}==val)
    for f in(N,O): z=T0(f,flash=fl); ok('tap/hold salvo e lido, '+('oficial' if f==O else 'novo'),z.m(z.M(A_),0x2e)==mp)
    AJ=E['AJUSTES_LUZ']; o,l=T0(O,flash=fl),T0(O); ok('oficial le a memoria deixada pelo novo',(o.m(AJ,0x60)==l.m(AJ,0x60),o.m(E['PERFIL'],12)==l.m(E['PERFIL'],12)),(True,)*2)
    o.w(AJ+6,[5]); o.or_(E['SALVAR'],1); salva(o); z=T0(N,flash=o.flash()); ok('oficial grava por cima, novo le de volta',({i:le(z,i) for i in val}==val,z.m(AJ+6,1)[0]),(True,5))
    t=T0(N,{A_:0xf205,B_:0xf206},flash=fl); t.toca(B_); assert t.m(E['PERFIL'],1)[0]==1; salva(t); grava(t,45,0,2,1,0); salva(t); t.poe(A_,0,0xf205); t.toca(A_); salva(t); t.poe(B_,0,0xf206); ok('sticky por perfil',le(t,45),val[45]); t.toca(B_); salva(t); ok('   perfil 2',le(t,45),(0,2,1,0)); a=le(t,9)
    for k in range(400): grava(t,0,k&255,k>>8,1,2); grava(t,10,k&255,k>>8,3,4); salva(t)
    fl=t.flash(); z=T0(N,flash=fl); p=z.m(E['PERFIL'],1)[0]; ok('400 gravacoes seguidas, perfil certo ao religar',(p,le(z,0),le(z,10),le(z,45),le(z,9)),(1,(143,1,1,2),(143,1,3,4),(0,2,1,0),a)); o=T0(O,flash=fl); ok('   oficial ainda le',(o.m(AJ,0x60)[5:0x30]==z.m(AJ,0x60)[5:0x30],o.m(E['PERFIL'],2)==z.m(E['PERFIL'],2)),(True,True))
def misto():
    random.seed(77); ev=preso=0
    for rod in range(12):
        T={LS:0xe1,LC:0xe0,A_:4,B_:random.choice([0x4100,0x4700,5]),G_:7,CAPS:0x39,FN:0xf101}; t=T0(N,T); grava(t,45,0x20,3,random.choice([255,2]),0)
        for k in(LS,CAPS,A_):
            if random.random()<.6: assert t.cmd(6,2,*k,3,*mt(random.choice([4,0x1226,0xe1,0x39,0x4100]),random.choice([0xe1,0xf101,0xe0,0x4700]),random.choice([100,200]),random.choice([0,0,0x2f,0xe2]),200,random.choice([0,1])))[4]!=0xff
        on=set()
        for _ in range(70): k=random.choice(list(T)); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,4,12,40,150,300])); ev+=1
        t.so(*on); t.ms(1500); k=[b for _,q,b in t.saida if q==KQ]; m=[b for _,q,b in t.saida if q==MQ]; preso+=not all((not k or k[-1]==bytes(8),not m or m[-1][1]==0,t.m(E['QUANTAS'],4)==bytes(4),t.m(RAM+280,3)==bytes(3),t.m(RAM+5,1)==b'\0'))
    ok(f'tudo ligado junto, {ev} eventos: sessoes com algo preso',preso,0); r=[]
    for f in(O,N):
        t=(Luz if FUNC&8 else (lambda f,*a:T0(f,*a)))(f,{A_:0x4700,LS:0xe1}); mi=[1<<32]
        if f==N: grava(t,45,32,3,255,0); grava(t,9,0,0,255,255); grava(t,17,255,255,255,255); grava(t,31,8,0,80,0)
        t.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:mi.__setitem__(0,min(mi[0],u.reg_read(UC_ARM_REG_SP)))); t.toca(LS); t.ap(A_); t.ms(8); t.so(A_); t.ms(8); l=[t.sp-mi[0]]; mi[0]=1<<32
        if FUNC&8:
            for e in(0,7,13,15): t.w(E['AJUSTES_LUZ']+6,[e]); [t.quadro() for _ in range(3)]
        l.append(t.sp-mi[0] if mi[0]<1<<32 else 0); r.append(l)
    ok(f'pilha: oficial {r[0]}, novo {r[1]} de 4096 (laco, luz)',max(r[1])<3000 and all(b-a<700 for a,b in zip(*r)))
def combine():
    """o Combine junto de tudo: camadas Fn, toque, segurar, toque duplo, sticky, Shift e Ctrl de verdade. Vale o que o COMPUTADOR le: no instante em que a tecla aparece, o modificador ja esta la"""
    C_,V_,Z_,X_=0x1106,0x1119,0x111d,0x111b; SZ=0x131d; TX=E['PENDENTE']
    def le_(t,folga=900):
        t.ms(folga); ks=set(); out=[]; k=[b for _,q,b in t.saida if q==KQ]
        for b in k: out+=[(b[0],x) for x in b[2:8] if x and x not in ks]; ks={x for x in b[2:8] if x}
        assert not k or k[-1]==bytes(8),'preso no computador'; assert t.m(E['QUANTAS'],4)==bytes(4) and t.m(RAM+280,3)==bytes(3) and t.m(RAM+5,1)==b'\0' and t.m(E['CAMADAS']+1,5)==bytes(5),'preso no teclado'; return out
    def tec(mapa,adv_=(),stk=None,arq=N):
        t=T0(arq,{k:c for (k,l),c in mapa.items() if l==0})
        for (k,l),c in mapa.items(): t.poe(k,l,c); t.poe(k,l+4,c)
        if stk: grava(t,45,stk[1]&255,stk[1]>>8,stk[0],0)
        for k,d in adv_: assert adv(t,k,'MT',d)
        return t
    quatro=[(1,6),(1,0x19),(1,0x1d),(1,0x1b)]
    for nome,cam,fn in(('Fn1',1,0xf101),('Fn2',2,0xf102),('Fn3',3,0xf103)):
        m={(FN,0):fn,(FN,cam):fn,(A_,0):4,(B_,0):5,(G_,0):7,(CB,0):9,(A_,cam):C_,(B_,cam):V_,(G_,cam):Z_,(CB,cam):X_}
        for ritmo,(d,p) in(('devagar',(60,120)),('rapido',(6,6)),('no limite',(1,2))):
            def f():
                t=tec(m); t.ap(FN); t.ms(25)
                for _ in range(5):
                    for k in(A_,B_,G_,CB): t.ap(k); t.ms(d); t.so(k); t.ms(p)
                t.so(FN); return le_(t)
            ok(f'Ctrl+C, V, Z, X pela {nome}, 5 vezes, {ritmo}',seguro(f),quatro*5)
    def of():
        t=tec({(FN,0):0xf101,(FN,1):0xf101,(A_,0):4,(A_,1):C_},arq=O); t.ap(FN); t.ms(25); t.toca(A_); t.so(FN); t.ms(300); return next(b[0] for _,q,b in t.saida if q==KQ and 6 in b[2:8])
    if FL: ok('o teste sabe falhar: no oficial, a letra chega sem o Ctrl',of(),0)
    m={(FN,0):0xf101,(FN,1):0xf101,(A_,0):4,(A_,1):C_}
    def f(): t=tec(m); t.ap(FN); t.ms(20); t.ap(A_); t.ms(20); t.so(FN); t.ms(20); t.so(A_); t.ms(20); t.toca(A_); return le_(t)
    ok('solta a Fn antes do Combine: sem nada preso, e a letra volta ao normal',seguro(f),[(1,6),(0,4)])
    CF=(CAPS,mt(0x39,0xf101,100,op=1)); m={(CAPS,0):0xf101,(A_,0):4,(A_,1):C_,(B_,0):5,(B_,1):V_}
    def f(): t=tec(m,[CF]); t.ap(CAPS); t.ms(20); t.toca(A_); t.toca(B_); t.so(CAPS); t.ms(30); t.toca(A_); return le_(t)
    ok('Caps = Fn1 ao segurar: Ctrl+C, Ctrl+V, depois a',seguro(f),[(1,6),(1,0x19),(0,4)])
    D3=(A_,mt(C_,SZ,150,V_,150)); m={(A_,0):4,(B_,0):5,(G_,0):7}
    def f():
        t=tec(m,[D3]); t.toca(A_); t.ms(300); t.ap(A_); t.ms(250); t.so(A_); t.ms(300); t.toca(A_); t.toca(A_); t.ms(300); t.toca(A_); t.toca(B_); return le_(t)
    ok('toque Ctrl+C, segurar Ctrl+Shift+Z, duplo Ctrl+V, toque e letra',seguro(f),[(1,6),(3,0x1d),(1,0x19),(1,6),(0,5)])
    m={(LS,0):0xe1,(LC,0):0xe0,(A_,0):4,(CB,0):C_,(B_,0):5}
    for nome,k,mod in(('Shift',LS,2),('Ctrl',LC,1)):
        def f(): t=tec(m); t.ap(k); t.ms(30); t.toca(CB); t.toca(A_); t.so(k); t.ms(30); t.toca(CB); t.toca(A_); return le_(t)
        ok(f'{nome} de verdade apertado + Combine, depois sem ele',seguro(f),[(1|mod,6),(mod,4),(1,6),(0,4)])
        def f(): t=tec(m,stk=(0xff,800)); t.toca(k); t.toca(CB); t.toca(A_); t.toca(CB); return le_(t)
        ok(f'sticky {nome} + Combine, depois letra e Combine',seguro(f),[(1|mod,6),(0,4),(1,6)])
    def f(a): t=tec(m,arq=a); t.ap(LC); t.ap(A_); t.ms(30); t.so(LC,A_); t.ms(30); return t.cru
    if PARES: # v17: a leitura registra as duas na mesma varredura, e a letra ja sai com o Ctrl
        t=tec(m); t.ap(LC); t.ap(A_); t.ms(30); t.so(LC,A_); t.ms(30); ok('Ctrl de verdade e letra no mesmo instante: a letra sai com ele',le_(t),[(1,4)])
    else: ok('Ctrl de verdade e letra no mesmo instante: igual ao oficial',f(O)==f(N))
    random.seed(41); ev=ruins=total=0; COMB={C_:(1,6),V_:(1,0x19),SZ:(3,0x1d),0x1807:(8,7)}
    for rod in range(16):
        m={(FN,0):0xf101,(FN,1):0xf101,(LS,0):0xe1,(LC,0):0xe0,(A_,0):C_,(B_,0):0x1807,(G_,0):SZ,(CB,0):0x2c,(A_,1):V_,(B_,1):SZ,(G_,1):C_,(CB,1):0x1807}
        a=[(k,mt(random.choice(list(COMB)),random.choice(list(COMB)),random.choice([100,200]),random.choice([0,0,*COMB]),150,random.choice([0,1]))) for k in(A_,B_) if random.random()<.6]
        t=tec(m,a,(random.choice([255,2,3]),random.choice([300,800])) if rod%2 else None); on=set(); teclas={x:mo for mo,x in COMB.values()}
        for _ in range(60): k=random.choice([FN,LS,LC,A_,B_,G_,CB]); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,2,5,12,40,150,300])); ev+=1
        t.so(*on); r=seguro(lambda:le_(t,1500))
        if isinstance(r,str): ruins+=1; print(r)
        else: x=[(mo,k) for mo,k in r if k in teclas]; total+=len(x); ruins+=any(mo&teclas[k]!=teclas[k] for mo,k in x)
    ok(f'sorteio com Combine em tudo: {ev} eventos, {total} atalhos lidos; sessoes com atalho sem modificador ou algo preso',(ruins,total>200),(0,True))
def fn():
    if FUNC&16: [_fn(th) for th in(0,1)]
def _fn(th):  # th=0: tecla so Fn, nada no segurar; th=1: tap/hold que a pessoa montou, com a Fn momentanea no segurar
    C3,PAR=0x1106,PA; ALT=[(1,0xe2)]+[x for n in(0x62,0x59,0x60,0x5e) for x in((1,n),(0,n))]+[(0,0xe2)]
    def tec(f=1,modo=0x10,atraso=1,mais=(),adv_=(),base={}):  # FN = tecla Fn com o modo; na camada: A = atalho, B = (, G = macro Alt+0186
        t=T0(N,{**BASE,FN:0xf100|f,**base}); assert adv(t,FN,'MT',mt(0xf100|modo|f,0xf100|f,200,op=1) if th else mt(0xf100|modo|f,0,200))
        for k,c in {A_:C3,B_:PAR,G_:0xf500,**dict(mais)}.items():
            for l in range(1,4): t.poe(k,l,c); t.poe(k,l+4,c)
        for k,d in adv_: assert adv(t,k,'MT',d)
        t.cmd(7,2,0,1,len(ALT),0,1,0,0); t.cmd(7,4,0,0,*b''.join(struct.pack('<I',s<<31|atraso<<16|k) for s,k in ALT)); t.saida=[]; return t
    def le_(t,folga=600):
        t.ms(folga); ant=set(); o=[]
        for _,q,b in t.saida:
            if q!=KQ: continue
            o+=[(b[0],x) for x in b[2:8] if x and x not in ant]; ant={x for x in b[2:8] if x}; ult=b
        assert not o or ult[:8]==bytes(8),'algo preso'; assert t.m(E['QUANTAS'],4)==bytes(4),'lista'; return o,t.m(E['CAMADAS']+1,5)==bytes(5)
    def c(nome,f,b): ok(('tap/hold: ' if th else 'so Fn: ')+nome,seguro(f),(b,True))
    a,b_,d=(0,4),(0,5),(0,7); X3,P9=(1,6),(2,38); M=[(4,0x62),(4,0x59),(4,0x60),(4,0x5e)]
    def s(*p,**k):
        def f():
            t=tec(**k)
            for x in p: t.ms(x) if isinstance(x,int) else getattr(t,x[0])(*x[1:])
            return le_(t)
        return f
    tf=('toca',FN); ta,tb,tg=(('toca',k) for k in(A_,B_,G_))
    for f in(1,2,3):
        c(f'Fn{f} uma vez: atalho e volta',s(tf,ta,ta,tb,f=f),[X3,a,b_]); c(f'Fn{f} trava: liga, usa, desliga',s(tf,ta,tb,ta,tf,ta,f=f,modo=0x20),[X3,P9,X3,a])
        if th:
            for m in(0x10,0x20): c(f'Fn{f} modo {m:#x}: segurar e momentanea',s(('ap',FN),300,ta,tb,('so',FN),30,ta,f=f,modo=m),[X3,P9,a])
        else:
            for h in(10,300,4000):
                c(f'Fn{f} uma vez, segurada {h} ms: vale so a proxima',s(('ap',FN),h,ta,tb,ta,('so',FN),30,ta,tb,f=f),[X3,b_,a,a,b_]); c(f'Fn{f} trava, segurada {h} ms: continua ligada',s(('ap',FN),h,ta,('so',FN),30,tb,tf,tb,f=f,modo=0x20),[X3,P9,b_])
            c(f'Fn{f} uma vez, segurada 4 s e solta: ainda vale',s(('ap',FN),4000,('so',FN),500,ta,tb,f=f),[X3,b_]); c(f'Fn{f} uma vez, usada segurando, e de novo',s(('ap',FN),50,ta,50,('so',FN),30,tf,tb,ta,f=f),[X3,P9,a])
            c(f'Fn{f} uma vez, apertada com outra tecla ainda no fundo',s(('ap',A_),40,('ap',FN),30,('so',A_),30,('so',FN),30,tb,ta,f=f),[a,P9,a])
            for m in([(B_,0x20e9)],[(B_,0xf302)],[(B_,0x4100)]): c(f'Fn{f} uma vez segurada, midia, luz ou clique: gasta',s(('ap',FN),60,tb,60,ta,('so',FN),30,ta,f=f,mais=m),[a,a])
            c(f'Fn{f} uma vez segurada, macro inteiro',s(('ap',FN),60,tg,200,ta,('so',FN),30,ta,f=f),M+[a,a])
        c(f'Fn{f} uma vez: macro Alt+0186 inteiro',s(tf,tg,200,ta,f=f),M+[a])
    if th:  # toque = uma Fn (uma vez ou trava), segurar = outra Fn: A da 6 na camada do toque e 7 na do segurar
        for x,y in((1,2),(2,1),(1,3),(3,1),(2,3),(3,2)):
            def duas(modo,*p):
                def f():
                    t=tec(adv_=[(CB,mt(0xf100|modo|x,0xf100|y,150))])
                    for l in(1,2,3): v={x:6,y:7}.get(l,1); t.poe(A_,l,v); t.poe(A_,l+4,v); t.poe(CB,l,1); t.poe(CB,l+4,1)
                    for q in p: t.ms(q) if isinstance(q,int) else getattr(t,q[0])(*q[1:])
                    return le_(t)
                return f
            tc=('toca',CB); se=(('ap',CB),300,ta,ta,('so',CB),30)
            c(f'toque Fn{x} uma vez, segurar Fn{y}',duas(0x10,tc,ta,ta,*se,ta,tc,ta,ta),[(0,6),a,(0,7),(0,7),a,(0,6),a])
            c(f'toque Fn{x} trava, segurar Fn{y}',duas(0x20,tc,ta,ta,tc,ta,*se,ta),[(0,6),(0,6),a,(0,7),(0,7),a])
            c(f'toque Fn{x} trava e segurar com ela ligada: desliga primeiro',duas(0x20,tc,ta,('ap',CB),300,('so',CB),30,ta,*se,ta),[(0,6),a,(0,7),(0,7),a])
        # toque = Fn, segurar = tecla comum
        for x in(1,2,3):
            for op in(0,1):
                def com(modo,hold,*p):
                    def f():
                        t=tec(adv_=[(CB,mt(0xf100|modo|x,hold,150,op=op))],mais=[(CB,1)])
                        for q in p: t.ms(q) if isinstance(q,int) else getattr(t,q[0])(*q[1:])
                        return le_(t)
                    return f
                tc=('toca',CB); sh=(('ap',CB),300,ta,tb,('so',CB),30)
                c(f'toque Fn{x} uma vez, segurar Shift, op={op}',com(0x10,0xe1,tc,ta,ta,*sh,ta,tc,tb,ta),[X3,a,(2,4),(2,5),a,P9,a])
                c(f'toque Fn{x} trava, segurar Shift, op={op}',com(0x20,0xe1,tc,ta,tb,tc,ta,*sh,ta),[X3,P9,a,(2,4),(2,5),a])
                c(f'toque Fn{x} uma vez, segurar letra, op={op}',com(0x10,7,('ap',CB),300,('so',CB),30,tc,ta,ta),[d,X3,a])
    for at in(1,4,10): c(f'macro com atraso {at}: segurar e soltar a Fn no meio',s(('ap',FN),250,('ap',G_),5,('so',FN),20,('so',G_),300,ta,atraso=at),M+[a])
    for q in(1,3,5,10,20): c(f'uma vez, tecla seguinte {q} ms depois',s(tf,('ap',B_),q+8,('ap',A_),25,('so',B_),10,('so',A_)),[P9,a])
    c('Fn e tecla roladas (vale como segurar)',s(('ap',FN),20,('ap',B_),20,('so',FN),20,('so',B_),30,ta),[P9,a]); c('uma vez, 1 s parado',s(tf,1000,tb,ta),[P9,a]); c('uma vez, passou de 3 s',s(tf,3200,tb),[b_]); c('uma vez, tocou de novo: cancela',s(tf,tf,tb),[b_])
    c('uma vez, tecla segurada 500 ms',s(tf,('ap',B_),500,('so',B_),30,tb),[P9,b_]); c('trava, 20 s parado',s(tf,20000,tb,tf,tb,modo=0x20),[P9,b_]); c('trava, dois macros',s(tf,tg,150,tg,150,tf,ta,modo=0x20),M+M+[a])
    c('uma vez com Shift apertado no meio',s(tf,('ap',LS),40,('toca',A_),('so',LS),40,ta,mais=[(LS,1)]),[(0,0xe1)]*0+[(3,6),a]); c('uma vez, tecla sem funcao na camada',s(tf,tb,tb,mais=[(B_,0)]),[b_]); c('uma vez, tecla transparente',s(tf,tb,ta,mais=[(B_,1)]),[b_,a])
    c('uma vez, tecla de luz',s(tf,tb,100,ta,mais=[(B_,0xf302)]),[a]); c('uma vez, midia',s(tf,tb,100,ta,mais=[(B_,0x20e9)]),[a]); c('uma vez, clique do mouse',s(tf,tb,100,ta,mais=[(B_,0x4100)]),[a])
    c('trava Fn1 e Fn2 comum por cima, depois casa',s(tf,('ap',CB),40,('toca',B_),('so',CB),40,ta,tf,ta,modo=0x20,base={CB:0xf102},mais=[(CB,1)]),[P9,X3,a]); c('uma vez Fn1 e Fn2 comum: vale a Fn2',s(tf,('ap',CB),40,('toca',B_),('toca',A_),('so',CB),40,ta,base={CB:0xf102},mais=[(CB,1)]),[P9,X3,a])
    c('trava Fn2 e toque na Fn1 comum: casa, e a trava segue boa',s(tf,('toca',CB),ta,tf,ta,tf,ta,f=2,modo=0x20,base={CB:0xf101},mais=[(CB,1)]),[a,X3,a])
    CF=(CAPS,mt(0x39,0xf101,op=1)); c('Caps/Fn1 de sempre, com a Fn3 uma vez',s(('toca',CAPS),('ap',CAPS),250,ta,('so',CAPS),30,tf,tb,ta,f=3,adv_=[CF]),[(0,0x39),X3,P9,a])
    # trocar de perfil com a Fn travada: volta para casa
    for m in(0x10,0x20):
        def f():
            t=tec(modo=m,mais=[(CB,0xf206)]); t.toca(FN); t.toca(CB); t.ms(400); cam=t.m(E['CAMADAS']+1,5)==bytes(5); p=t.m(E['PERFIL'],1)[0]; return (cam,p),True
        ok(f'th={th} modo {m:#x}: tecla de perfil na camada troca e volta',seguro(f),((True,1),True))
    def f(): t=tec(modo=0x20); r=t.cmd(5,6,32,3,2,0,45,0); t.toca(FN); t.toca(LS); t.toca(B_); t.toca(FN); t.toca(A_); return le_(t,1500)
    ok(f'th={th}: trava com sticky ligado: nada preso',seguro(lambda:f()[1]),True)
    random.seed(77); ev=ruins=0
    for rod in range(16):
        fs=[random.choice([0x10,0x20]) for _ in range(2)]; cb=random.choice([(0xf101,1),(0xf102,1),(0x1106,random.choice([0x20e9,0xf302,5]))]); t=tec(f=random.choice([1,2,3]),modo=fs[0],atraso=random.choice([1,5]),mais=[(CB,cb[1])],base={CB:cb[0]},adv_=[(CAPS,mt(random.choice([0x39,0xf100|fs[1]|2]),0xf102,op=1))]); on=set()
        if rod%2: t.cmd(5,6,32,3,3,0,45,0)
        for _ in range(70): k=random.choice([FN,FN,CAPS,LS,A_,B_,G_,CB]); (t.so if k in on else t.ap)(k); on^={k}; t.ms(random.choice([1,2,5,15,40,120,260])); ev+=1
        t.so(*on); t.ms(500)
        for k in(FN,CAPS):  # quem ficou travado desliga com um toque
            if t.m(E['CAMADAS']+1,5)!=bytes(5): t.toca(k); t.ms(3500)
        r=seguro(lambda:le_(t,3500)); mau=isinstance(r,str) or not r[1]; ruins+=mau
        if mau: print('sorteio',rod,str(r)[-200:],t.m(E['CAMADAS'],6).hex())
    ok(f'sorteio dos modos da Fn: {ev} eventos; sessoes com camada ou tecla presa',ruins,0)
PARTES=dict(fn=fn,fn0=lambda:_fn(0),fn1=lambda:_fn(1),base=base,combine=combine,casos=casos,igual1=igual,igual2=lambda:igual(range(10,20)),luzperfil=luzperfil,sticky=sticky,mouse=mouse,luz=luz,memoria=memoria,misto=misto)
if __name__=='__main__':
    a=sys.argv[4:]; lim=200
    if '--limite' in a: i=a.index('--limite'); lim=int(a[i+1]); del a[i:i+2]
    if a:
        for p in a: PARTES[p]()
        sys.exit(1 if ruim else 0)
    # cada parte aprovada fica anotada; se o tempo acabar, rode de novo o mesmo comando e ele continua
    import time,hashlib; ini=time.time(); h=hashlib.sha256(b''.join(open(f,'rb').read() for f in(O,N,MAPAJ,__file__,os.path.join(os.path.dirname(os.path.abspath(__file__)),'simulador.py')))).hexdigest(); reg=MAPAJ+'.testes'
    try: feito=json.load(open(reg)); feito=feito if feito.get('h')==h else {'h':h}
    except (OSError,ValueError): feito={'h':h}
    fila=[p for p in(*(['combine'] if FL else []),*(['fn0','fn1'] if FUNC&16 else []),'luzperfil','memoria','misto','luz','igual1','igual2','casos','sticky','mouse','base') if p not in feito]; rod={}; mau=[]
    while rod or (fila and time.time()-ini<lim):
        while fila and time.time()-ini<lim and len(rod)<max(1,os.cpu_count() or 1): p=fila.pop(0); f=open(f'{MAPAJ}.{p}.log','w+'); rod[p]=(subprocess.Popen([sys.executable,'-B',__file__,O,N,MAPAJ,p],stdout=f,stderr=subprocess.STDOUT),f,time.time())
        for p in list(rod):
            try: c=rod[p][0].wait(.3)
            except subprocess.TimeoutExpired: continue
            _,f,t0=rod.pop(p); f.seek(0); s=f.read(); f.close(); os.remove(f.name); k=sum(x.startswith('ok') for x in s.split('\n')); print(f'{p}: {k} certos em {time.time()-t0:.0f} s'+('' if c==0 else ', COM FALHA'),flush=True)
            if c: mau.append(p); print('\n'.join(x for x in s.split('\n') if x and not x.startswith('ok'))[-1500:])
            else: feito[p]=k; json.dump(feito,open(reg,'w'))
    if mau: print('RESULTADO FALHOU em',', '.join(mau)); sys.exit(1)
    if fila: print('RESULTADO INCOMPLETO, faltam:',', '.join(fila)); sys.exit(3)
    print('RESULTADO TUDO CERTO:',sum(v for q,v in feito.items() if q!='h'),'testes'); sys.exit(0)
