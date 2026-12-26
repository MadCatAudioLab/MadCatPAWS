"""python3 -B testar_luz.py v16.bin [v14.bin]   Padrao capturado, indicacao de perfil e atalho OnOff da v16 no simulador. Qualquer FALHA = nao gravar."""
import sys,os
V=sys.argv[1]; S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
sys.dont_write_bytecode=True; sys.path[:0]=[S+'/arm',S+'/mk60-2.0.9.0']
import struct,mapa; from simulador import *
E=dict(mapa.E); ORD=E['ordem_efeitos']; AJ=E['AJUSTES_LUZ']+5; EV=E['EVENTOS']; P=lambda b:struct.unpack('<%dI'%(len(b)//4),b)
ruim=0
def ok(n,a,b=True):
    global ruim; ruim+=a!=b; print('ok   ' if a==b else 'FALHA',n,'->',str(a)[:200],'' if a==b else f'esperado {b}',flush=True)
class Luz(Teclado):
    qual=lambda s,a:{E['ESTADO_LUZ']:0,E['ESTADO_LUZ']+0x228:1}.get(a,2)
    def __init__(s,flash=None,arq=V,**k):
        super().__init__(arq,E,flash=flash,**k); s.prende(0x80164ac,lambda:s.volta(s.t-s.r(0))); s.call(E['prepara_luz'])
        s.boot=[s.quadro() for _ in range(80)]; s.t=max(s.t,7000); s.boot+=[s.quadro(600) for _ in range(10)]
    def quadro(s,ms=10): s.t+=ms; s.call(E['tarefa_luz']); return [x&0xffffff for x in P(s.m(E['QUADRO'],360))]
def g(t,i,*b): r=t.cmd(5,6,*b,i,0); assert r[7]==0x4d and r[2:6]==list(b),(i,r[:9])
le=lambda t,i:t.cmd(5,6,0,0,0,0,i,1)[2:8]
def pef(cores,ms,leds=range(90)): # um quadro por cor, tudo da mesma cor (RRGGBB)
    m=[0,0,0]; leds=list(leds)
    for i in leds: m[i>>5]|=1<<(i&31)
    n=len(cores); b=b'PEF1'+struct.pack('<HBBHH3I',n,len(leds),4,ms,n,*m)+bytes(8)+struct.pack(f'<{n}I',*cores)
    for i in range(n): b+=bytes([i*17])*((len(leds)+1)//2)
    return b.ljust((len(b)+7)//8*8,b'\xff')
def grava(t,a=None,b=None):
    assert t.cmd(5,6,0,0,0,0,46,0)[7]==0x4d; ps=[]
    if a: ps.append((0,a))
    if b: o=8184-len(b); ps+=[(o,b),(8184,b'PEF2'+struct.pack('<HH',o,0xffff))]
    for o,x in ps:
        for k in range(0,len(x),56): d=x[k:k+56]; r=t.cmd(5,6,1,len(d),(o+k)&255,(o+k)>>8,46,0,*d); assert r[7]==0x4d and bytes(r[8:8+len(d)])==d
def liga(t,seg=1): assert t.cmd(5,6,2,seg,0,0,46,0)[7]==0x4d
def rgb(t,lum=100,vel=50,op=3,modo=1): t.w(AJ,[op,ORD[modo],lum,vel]+[0,4])
def B(t,cor=0xff0000,teclas=(16,17),ef=1,dur=20,vel=80,fade=0,sobe=255,cap=0,jeito=(1,20,20)):
    m=[0,0,0]
    for x in teclas: m[x>>5]|=1<<(x&31)
    m[2]|=(31 if not fade else fade)<<26
    g(t,9,cor&255,cor>>8&255,cor>>16,255); g(t,13,*jeito,sobe); [g(t,17+i,*struct.pack('<I',v)) for i,v in enumerate(m)]; g(t,31,ef,dur,vel,cap<<2)
def entra(t): t.or_(EV,8)
hx=lambda q,*k:[hex(q[i]) for i in k]
t=Luz(); ok('versao e funcoes',le(t,30),[16,255,1,0,30,0x4d]); ok('indice 47 de fabrica: junto',le(t,47)[:4],[0,0,0,0]); ok('indice 8 so os LEDs',le(t,8)[:4],[1,0,0,0])
g(t,47,1,120,0,0); g(t,8,3,0,0,0); ok('8 nao estraga o 47',(le(t,47)[:2],le(t,8)[:4]),([1,120],[3,0,0,0])); r=t.cmd(5,6,2,0,0,0,47,0); ok('47 recusa valor errado',r[7],0); g(t,47,0,0,0,0)
VM,AZ=0xff0000,0x0000ff
rgb(t); grava(t,pef([VM,AZ],1000)); liga(t); t.quadro(); q=[t.quadro()[20] for _ in range(420)]; ok('A capturada a 100 e 50: igual ao capturado',(q[0]>>16>240,abs((q[49]>>16)-127)<8,q.count(max(q))>0,abs((q[98]&255)-255)<8,q[5]==q[205]),(True,)*5)
rgb(t,lum=50); x=max(max(c>>16,c&255) for c in(t.quadro()[20] for _ in range(210))); ok('brilho 50 = metade',abs(x-127)<4)
def periodo(t,n=900):
    s=[t.quadro()[20]>>16 for _ in range(n)]; pk=[i for i in range(1,n-1) if s[i]>=250 and s[i]>s[i-1] and s[i]>=s[i+1]]; return (pk[-1]-pk[0])/(len(pk)-1)*10 if len(pk)>1 else 0
r=[]
for v in(50,100,25): rgb(t,vel=v); r.append(round(periodo(t),-1))
ok('volta de 2 s: velocidade 50, 100 e 25',[abs(a-b)<=30 for a,b in zip(r,(2000,1000,4000))],[True]*3)
rgb(t,vel=50); a=t.quadro()[20]; rgb(t,vel=100); b=t.quadro()[20]; ok('mudar a velocidade nao da salto',abs((a>>16)-(b>>16))<9)
liga(t,0); rgb(t,lum=20,vel=100); ok('sem a marca (padrao ligado na v14): ignora brilho e velocidade',(max((t.quadro()[20]>>16) for _ in range(210))>245,abs(periodo(t)-2000)<=30),(True,True))
rgb(t,op=0); ok('RGB desligado apaga a A',set([t.quadro() for _ in range(3)][-1]),{0})
# ordem
for nome,cap in(('L estatico',0),('capturada',1)):
    t=Luz(); rgb(t); AM=[t.quadro() for _ in range(12)][-1][20]
    if cap: grava(t,pef([0x00ff00,0x00ff00,AZ],1000)); liga(t); [t.quadro() for _ in range(150)]; AM=0x00ff00
    B(t); entra(t); q=[t.quadro() for _ in range(260)]; ok(f'A {nome}, misturar: a A segue no resto',(all(x[16]==VM for x in q[2:198]),all(x[20] for x in q),q[205][16]!=VM),(True,)*3)
    g(t,47,1,0,0,0); entra(t); q=[t.quadro() for _ in range(300)]
    ok(f'A {nome}, B antes: resto apagado por 2 s',(all(x[16]==VM for x in q[:199]),all(x[20]==0 for x in q[:199])),(True,True)); s=[max(x[20]>>16,x[20]>>8&255) for x in q[199:260]]; ok('   depois a A entra aos poucos em 0,4 s',(s[0]<20,all(a<=b+1 for a,b in zip(s,s[1:])),q[245][20]),(True,True,AM)); ok('   e toma as teclas da B',q[245][16],AM)
    g(t,31,1,120,80,0); entra(t); q=[t.quadro(100) for _ in range(130)]; i=next(k for k,x in enumerate(q) if x[20]); ok('   B de 12 s: a A so entra depois dos 12 s',119<=i<=121)
    g(t,31,1,0,80,0); g(t,47,1,30,0,0); entra(t); q=[t.quadro() for _ in range(600)]; ok('   manter, espera de 3 s: A em volta e B fica',(all(x[20]==0 for x in q[:299]),q[345][20]==AM,all(x[16]==VM for x in q)),(True,)*3)
    g(t,31,0,0,0,0); g(t,13,2,20,20,255); g(t,47,1,0,0,0); entra(t); q=[t.quadro() for _ in range(200)]; f=''.join('#' if x[16]==VM else '.' for x in q[:60]); ok('   piscar 2x',f in('#'*20+'.'*20+'#'*20,'#'*19+'.'*20+'#'*20+'.','#'*20+'.'*20+'#'*19+'.')); ok('   resto apagado no piscar',(all(x[20]==0 for x in q[:59]),q[105][20]),(True,AM))
    g(t,13,2|128,20,20,255); entra(t); q=[t.quadro() for _ in range(200)]; ok('   piscar e ficar aceso',(q[105][20],q[190][16]),(AM,VM))
# em todos os L: passada a entrada, a A e identica a de um teclado sem B, e na entrada nao pisca
mau=[]
for modo in range(16):
    r=[]
    for liga_ in(1,0):
        t=Luz(); rgb(t,modo=modo); [t.quadro() for _ in range(12)]; B(t,teclas=(16,)); g(t,47,1,0,0,0)
        if liga_: entra(t)
        r.append([t.quadro() for _ in range(300)])
    a,b=r; lum=lambda x:sum((c>>16)+(c>>8&255)+(c&255) for x_ in [x] for i,c in enumerate(x_) if i!=16)
    if a[245:]!=b[245:] or any(c&0xffffff for x in a[:199] for i,c in enumerate(x) if i!=16) or any(lum(x)>lum(y)+90 for x,y in zip(a[200:245],b[200:245])) or any(lum(a[k])<lum(a[k-1])*.5-300 and lum(b[k])>lum(b[k-1])*.8 for k in range(201,245)): mau.append(modo+1)
ok('L1 a L16 com a B antes: apagado, entra sem piscar e segue igual',mau,[])
# volta ao primeiro quadro
t=Luz(); rgb(t); grava(t,pef([VM,AZ],1000)); liga(t); [t.quadro() for _ in range(77)]; B(t,cor=0x00ff00); g(t,47,1,0,0,0); entra(t); q=[t.quadro() for _ in range(260)]; ok('A capturada recomeca do primeiro quadro',abs((q[250][20]>>16)-(255-128))<14)
t.or_(E['LED_CAPS'],2); entra(t); q=[t.quadro() for _ in range(260)]; ok('Caps ligado continua aceso com o resto apagado',(all(x[45]==0xffffff for x in q),q[50][44]),(True,0))
# B capturada
for ordem in(0,1):
    t=Luz(); rgb(t); AM=[t.quadro() for _ in range(12)][-1][20]; a=pef([VM,AZ],1000); b=pef([0x00ff00,0xffffff,0x00ff00],500,range(0,60)); grava(t,a,b); ok('estado: A e B salvas',t.cmd(5,6,0,0,0,0,46,1)[2]&17,17)
    B(t,ef=0,dur=0,vel=50,cap=1,teclas=()); g(t,47,ordem,0,0,0); entra(t); q=[t.quadro() for _ in range(300)]
    ok(f'B capturada, ordem {ordem}: uma volta de 1,5 s',(q[2][20],q[50][20],q[140][20]>>8&255>240,q[200][20]),(0x5ff05,0xffffff,q[140][20]>>8&255>240,AM) if q[2][20]==0x5ff05 else (q[2][20],0xffffff,q[140][20]>>8&255>240,AM)); ok('   fora da mascara dela',(q[50][80]),0 if ordem else AM)
    ok('   nao repete',[t.quadro() for _ in range(400)][-1][20],AM); g(t,31,7,30,80,4); g(t,47,ordem,0,50,0); entra(t); q=[t.quadro() for _ in range(130)]; ok('   velocidade 100: metade do tempo',q[25][20],0xffffff); ok('   acabou antes',q[122][20],AM)
    liga(t); ok('   ligar a A nao mexe na velocidade da B',le(t,47)[:3],[ordem,0,50]); entra(t); [t.quadro() for _ in range(160)]; q=[t.quadro() for _ in range(210)]; ok('   A capturada junto com B capturada',{0} != {x[20] for x in q}); 
    for _ in range(4): t.t+=600; t.call(E['tarefa_salva'])
    z=Luz(flash=t.flash()); ok('   desligar e ligar: tudo guardado',(le(z,47)[:3],le(z,31)[:4],z.cmd(5,6,0,0,0,0,46,1)[2]&0x33),([ordem,0,50],[7,30,80,4],0x33)); ok('   ao ligar, a B nao toca',any(x[20]==0xffffff for x in z.boot),False)
t=Luz(); rgb(t); AM=[t.quadro() for _ in range(12)][-1][20]; B(t,ef=0,dur=0,cap=1,teclas=()); g(t,47,1,0,0,0); entra(t); q=[t.quadro() for _ in range(50)]; ok('B capturada sem padrao salvo: a A nao apaga',{x[20] for x in q},{AM})
g(t,9,0,0,0,0); g(t,31,1,20,80,0); entra(t); ok('B desligada: a A nao apaga',{t.quadro()[20] for _ in range(50)},{AM})
# arquivo quebrado
b=bytearray(pef([VM,AZ],1000)); b[4:6]=b'\xff\xff'; grava(t,None,bytes(b)); g(t,9,0,0,255,255); g(t,31,0,0,50,4); entra(t); ok('padrao B quebrado: ignorado',{t.quadro()[20] for _ in range(50)},{AM})
# troca de perfil de verdade, pela tecla
t=Luz(teclas={(2,2):0xf206,(2,3):0xf205}); rgb(t); g(t,10,0,0,255,255); [g(t,20+i,*struct.pack('<I',v)) for i,v in enumerate((1<<16,0,31<<26))]; g(t,14,1,20,20,255); t.toca((2,2)); [t.ms(5) for _ in range(20)]; ok('a tecla troca de perfil',t.m(E['PERFIL'],1)[0],1)
# custo: instrucoes por quadro
def conta(arq,ordem,cap=0):
    t=Luz(arq=arq); rgb(t); leds=range(90); grava(t,pef([VM,AZ],1000)); liga(t); B(t)
    if ordem: g(t,47,1,0,0,0)
    if cap: grava(t,pef([VM,AZ],1000),pef([VM,AZ],2000)); liga(t); g(t,31,0,0,50,4)
    entra(t); t.quadro(); n=[0]; h=t.u.hook_add(UC_HOOK_CODE,lambda *_:n.__setitem__(0,n[0]+1)); [t.quadro() for _ in range(10)]; t.u.hook_del(h); return n[0]//10
c=[conta(sys.argv[2],0) if len(sys.argv)>2 else '-',conta(V,0),conta(V,1),conta(V,1,1)]; print('instrucoes por quadro de luz: v14',c[0],'| v16 misturar',c[1],'| B antes',c[2],'| B capturada antes',c[3])
# atalho OnOff (F307) apertado de verdade, na camada principal
K1=(2,3)
def ciclo(t,n=8,ini=0):
    t.w(AJ,[ini]); r=[]
    for _ in range(n): t.toca(K1); r.append(t.m(AJ,1)[0])
    return r
def T(arq=V,flash=None): t=Luz(arq=arq,flash=flash); [t.poe(K1,c,0xf307) for c in(0,4)]; t.ms(50); return t
t=T(); ok('atalho de fabrica: sul, norte, ambos, desligado',ciclo(t),[1,2,3,0]*2); ok('   indice 48 le os tres',le(t,48),[7,0,0,0,48,0x4d]); ok('   aceso em ambos: desliga',ciclo(t,1,3),[0])
for q in range(1,8):
    g(t,48,q,0,0,0); vale=[x for x in(1,2,3) if q>>(x-1)&1]; ok(f'atalho com {vale}',ciclo(t,8),((vale+[0])*8)[:8])
    ok(f'   partindo de cada estado',[ciclo(t,1,o)[0] for o in range(4)],[next((x for x in vale if x>o),0) for o in range(4)])
for x in(0,8,255): t.w(E['TX'],bytes(8)); r=t.cmd(5,6,x,0,0,0,48,0); ok(f'48 recusa {x}',(r[2],r[7]!=0x4d),(255,True))
g(t,48,4,0,0,0); g(t,44,0x40,6,20,0); ok('teclas de mouse e atalho dividem a palavra sem se estragar',(le(t,44)[:4],le(t,48)[0]),([0x40,6,20,0],4)); g(t,48,5,0,0,0); ok('   e na outra ordem',(le(t,44)[:4],le(t,48)[0]),([0x40,6,20,0],5))
g(t,48,4,0,0,0); [(setattr(t,'t',t.t+600),t.call(E['tarefa_salva'])) for _ in range(20)]; f=t.flash(); u_=T(flash=f); ok('desligar e ligar o teclado: guardado',(le(u_,48)[0],le(u_,44)[:4],ciclo(u_,4)),(4,[0x40,6,20,0],[3,0,3,0]))
for p in range(4): u_.w(E['PERFIL'],[p]); ok(f'   vale no perfil {p+1}',ciclo(u_,4),[3,0,3,0])
u_.w(E['PERFIL'],[0]); rgb(u_); grava(u_,pef([VM,VM],1000)); liga(u_); u_.quadro(); a=u_.quadro()[20]; u_.toca(K1); b=[u_.quadro() for _ in range(3)][-1]; u_.toca(K1); c=[u_.quadro() for _ in range(3)][-1][20]; ok('padrao capturado: o atalho apaga e acende',(a,set(b),c),(VM,{0},VM))
print('FALHAS',ruim); sys.exit(1 if ruim else 0)
