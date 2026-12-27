# v3: luz por perfil, indicacao, cores ao vivo e primeira partida em teste
from lab import *
import itertools
def luz(l,*v,c=7,n=40):
    b=bytearray(64);b[0]=c;b[1:1+len(v)]=bytes(v);b[8]=255-(sum(b[:8])&255);l.f.manda(bytes(b),n)
BUF={'2304':(0x20000a64,0x200004ac),'2307':(0x20008a98,0x200084e0)}
def leds(l,q=1):
    d=l.m_(BUF[l.m][q],0x5b8);o=[]
    for i in range(61):
        x=d[i*24:i*24+24];o.append(tuple(sum((x[j*8+k]==0xf0)<<7-k for k in range(8)) for j in range(3)))
    return o
C=E=0
def ok(n,a,b):
    global C,E
    if a==b:C+=1
    else:
        E+=1
        if E<12:print('FALHA',n,'\n   veio',str(a)[:150],'\n   quer',str(b)[:150])
import tempfile
TMP=tempfile.mkdtemp()
# lugar do campo 'conexao de antes' na memoria do patch
open(TMP+'/o.c','w').write('#include <stddef.h>\n#define ALVO "'+P_+'alvo-2307.h"\n#include "'+P_+'comum.h"\nint x=offsetof(Est,pm);')
subprocess.run(['arm-none-eabi-gcc','-mcpu=cortex-m4','-mthumb','-ffreestanding','-S','-o',TMP+'/o.s',TMP+'/o.c','-I'+P_],check=True,capture_output=True)
OFF=int(re.search(r'x:\n\s+\.word\s+(\d+)',open(TMP+'/o.s').read())[1])
LED={}
for m in('2304','2307'):LED[m]=eval('['+re.search(r'LUGAR_LED (.*)',open(P_+f'alvo-{m}.h').read())[1]+']')
def poe(l,k,**q):  # espera o laco, com passo real
    l.f.voltas(k)
def perfil(l,p):l.man(0x04,p,v=60)
def bl(l):P_=l.A.PERFIL;d=l.m_(P_,0xec);return d[8:9]+d[10:11]+d[0x22:0xd0]
def vivo(l):
    o=[]
    for pg in range(4):o+=[tuple(l.man(0xd7,7,pg)[8+i*3:11+i*3]) for i in range(18)]
    return o[:61]
def reg(tipo,cor,vez,on,off,dur,fade,resto,teclas):
    b=bytearray(32);b[0]=tipo;b[1:4]=bytes(cor);b[4:10]=bytes([vez,on,off,dur,fade,resto])
    for k in teclas:b[16+k//8]|=1<<k%8
    return bytes(b)
def espia(l,n):  # quadros gravados a cada copia
    q=[];h=l.u.hook_add(UC_HOOK_CODE,lambda *a:q.append(leds2(l)),begin=l.A.f_copia if hasattr(l.A,'f_copia') else 0,end=(l.A.f_copia if hasattr(l.A,'f_copia') else 0)+1)
    l.f.voltas(n);l.u.hook_del(h);return q
def leds2(l,q=1):return [(x[1],x[0],x[2]) for x in leds(l,q)]
for of,no in(('2304_v309','pro_v5'),('2307_v306','ultra_v5')):
    if not quais(no):continue
    l=Lab(no);m=l.m;L=LED[m];q=l.man(0xd7,0)
    ok('versao',(q[4],q[5],q[15],q[16],q[17],q[18]),(5,0xff,0x7f if SO=='2304' else 0x3f,0,1,0))
    ok('caixa armada',l.m_(0x08004800,4).hex(),'aa55aa55');ok('sem lacre',l.m_(0x0803f800,4).hex(),'ffffffff')
    ok("com 0,7 s ainda nao confirma",l.m_(0x08004800,4).hex(),'aa55aa55')
    l.f.voltas(60);ok('confirmou',(l.man(0xd7,0)[17],l.m_(0x08004800,4).hex(),l.m_(0x0803f800,4)!=b'\xff'*4),(0,'ffffffff',True))
    F0=l.m_(0x08028000,0x18000);l2=Lab(no,flash=F0);l2.f.voltas(100);ok('segunda ligada nao arma',(l2.m_(0x08004800,4).hex(),l2.man(0xd7,0)[17]),('ffffffff',0))
    n3=Lab(no);u0=0
    import itertools
    k=0
    while n3.m_(0x08004800,4)!=b'\xff'*4 and k<150:n3.f.voltas(100);k+=1
    ok('sem computador, confirma em 2 min',k,120)
    # ---- luz por perfil
    luz(l,1,2,4,7,200,10,20,n=60);A0=bl(l);ok('sem setor 8 ate aqui',l.m_(0x0803c7fc,4).hex(),'ffffffff')
    ok('liga propria',l.man(0xd7,8,1,1)[1]!=0xee,True);l.f.voltas(80);ok('mascara',l.man(0xd7,0)[16],2);ok('perfil 0 igual',bl(l),A0)
    perfil(l,1);ok('perfil 1 comeca igual',bl(l),A0);ok('bloco em uso',l.man(0xd7,0)[18],2)
    luz(l,1,2,4,7,0,200,0,n=60);A1=bl(l);ok('mudou',A1!=A0,True)
    perfil(l,2);ok('perfil 2 usa a comum',bl(l),A0);luz(l,2,3,3,7,9,9,99,n=60);A2=bl(l)
    perfil(l,0);ok('comum mudou para os dois',bl(l),A2);perfil(l,1);ok('perfil 1 guardou',bl(l),A1)
    l.f.voltas(400);l3=Lab(no,flash=l.m_(0x08028000,0x18000));ok('religou no perfil 1',(l3.b(l3.A.PERFIL)&3,bl(l3)),(1,A1));perfil(l3,0);ok('comum depois de religar',bl(l3),A2)
    r=random.Random(5);T=[A2,A1,A2,A2];cor=[A2,A1]
    for _ in range(60):
        p=r.randrange(4);perfil(l,p);ok('sorteio',bl(l),cor[p==1])
        if r.random()<.4:luz(l,r.randrange(1,20),r.randrange(5),r.randrange(5),7,*r.randbytes(3),n=60);cor[p==1]=bl(l)
    perfil(l,1);ok('desliga propria',l.man(0xd7,8,1,0,v=80)[1]!=0xee,True);ok('voltou a comum',bl(l),cor[0]);l.man(0xd7,8,1,1,v=80);perfil(l,0);l.man(0xd7,8,3,1,v=80);ok('mascara',l.man(0xd7,0)[16],0b1010)
    # brilho pela Fn grava no perfil certo: tecla de luz do fabricante
    # ---- cor do Caps, por perfil
    lk=Lab(no);lo=Lab(of);cp=lk.A.CAPS;BR=(170,170,170)
    def quadros(x,n=60):
        q=[];fim=x.A.f_passo;h=x.u.hook_add(UC_HOOK_CODE,lambda *a:q.append(leds2(x)),begin=fim,end=fim+1);x.f.voltas(n);x.u.hook_del(h);return q
    def caps(x,on,n=300):x.w(cp,2 if on else 0);x.f.voltas(n);return leds2(x)
    for x in(lo,lk):luz(x,1,2,4,7,200,10,20,n=60)
    a,b=caps(lo,0),caps(lk,0);ok('sem Caps igual ao oficial',b,a);base_=a;a,b=caps(lo,1),caps(lk,1);ok('Caps sem cor escolhida = branco do fabricante',(b,b[28]),(a,BR));ok('LED 28 e o Caps',L[28],3)
    ok('sem cor lida',lk.man(0xd7,12,0)[8:12],bytes(4));lk.man(0xd7,13,0,d=bytes([1,200,40,0]),v=80);lk.f.voltas(200);ok('cor lida',lk.man(0xd7,12,0)[8:12].hex(),'01c82800')
    b=leds2(lk);ok('Caps com a cor',b[28],(133,26,0));ok('so ele',b[:28]+b[29:],a[:28]+a[29:]);ok('desligou: volta a luz',caps(lk,0),base_)
    lk.w(cp,1);lk.f.voltas(200);ok('Num Lock nao acende',leds2(lk),base_);lk.w(cp,7);lk.f.voltas(200);ok('os tres ligados',leds2(lk)[28],(133,26,0));caps(lk,1)
    ok('sem piscar branco no meio',{x[28] for x in quadros(lk,300)},{(133,26,0)})
    lk.man(0xd7,13,1,d=bytes([1,0,0,255]),v=80);perfil(lk,1);lk.f.voltas(300);ok('perfil 2 com a dele',leds2(lk)[28],(0,0,169));perfil(lk,2);lk.f.voltas(300);ok('perfil 3 sem escolher: branco',leds2(lk)[28],BR);perfil(lk,0);lk.f.voltas(300);ok('perfil 1',leds2(lk)[28],(133,26,0))
    for x in(lo,lk):luz(x,0,2,4,7,200,10,20,n=60)
    a,b=caps(lo,1),caps(lk,1);ok('com a luz apagada: acende so o Caps',(b[28],a[28],b[:28]+b[29:]==a[:28]+a[29:]),((133,26,0),BR,True))
    lk.man(0xd7,8,0,1,v=80);lk.f.voltas(300);ok('com luz propria',leds2(lk)[28],(133,26,0));ok('perfil 4 recusa',lk.man(0xd7,13,4)[1],0xee)
    lk.f.voltas(200);lr=Lab(no,flash=lk.m_(0x08028000,0x18000));lr.f.voltas(60);lr.w(cp,2);lr.f.voltas(300);ok('religou',leds2(lr)[28],(133,26,0))
    lk.man(0xd7,13,0,d=bytes(4),v=80);lk.f.voltas(200);ok('desligar a cor',leds2(lk)[28],BR)
    # ---- cores ao vivo
    luz(l,1,2,4,7,200,10,20,n=60);l.f.voltas(400);D=[(x[1],x[0],x[2]) for x in leds(l,1)];ok('ao vivo = o que vai para os leds',vivo(l),D);ok('pagina 4 recusa',l.man(0xd7,7,4)[1],0xee)
    # ---- indicacao
    for i in range(9):ok('indicacao vazia',l.man(0xd7,9,i)[8:40],bytes(32))
    ok('indicacao 9 recusa',[l.man(0xd7,c,9)[1] for c in(9,10,11)],[0xee]*3)
    R={};K=[1,7,13,83]
    for i in range(9):
        R[i]=reg(1+(i&1),r.randbytes(3),3,10,8,5,0,i&1,K[:1+i%4])
        l.man(0xd7,10,i,0,0,int(i==8),d=R[i])
    l.f.voltas(80)
    for i in range(9):ok('indicacao guardada',bytes(l.man(0xd7,9,i)[8:40]),R[i])
    luz(l,1,2,4,7,0,0,200,n=60);l.f.voltas(400);base=leds2(l)
    def roda(f,i,troca=0):
        qd=[];fim=l.A.f_passo # antes de cada passo, o que esta indo para os LEDs
        h=l.u.hook_add(UC_HOOK_CODE,lambda *a:qd.append(leds2(l)),begin=fim,end=fim+1);f();n=0
        while len(qd)<75 and n<60:l.f.voltas(40);n+=1
        l.u.hook_del(h);T=R[i];K=[k for k in range(128) if T[16+k//8]>>k%8&1];ac=[]
        for x in qd:
            c=[x[j] for j in range(61) if L[j] in K];o=[x[j] for j in range(61) if L[j] not in K];ac.append(1 if all(y==tuple(v*100//200 for v in T[1:4]) for y in c) else 0)
            if ac[-1] and T[9]&1:ok('resto apagado',set(o),{(0,0,0)})
            if ac[-1] and not T[9]&1 and not troca:ok('resto igual',o,[base[j] for j in range(61) if L[j] not in K])
        s=''.join(map(str,ac));return [(k,len(list(g))) for k,g in itertools.groupby(s)]
    for i in range(9):
        g=roda(lambda:l.man(0xd7,11,i,v=1),i);z=[x for x in g if x[0]=='1'];ok(f'tocar {i}',[x[1] for x in z],[10,10,10] if R[i][0]==1 else [50])
        if R[i][0]==1:ok('apagado',[x[1] for x in g if x[0]=='0'][-3:-1],[8,8])
        l.f.voltas(200)
    l.f.voltas(300)
    for p in(1,2,3,0):
        # luz propria muda a base; so confere quantas vezes acendeu
        perfil(l,p);l.f.voltas(500)
    l.man(0xd7,8,1,0,v=80);l.man(0xd7,8,3,0,v=80)
    for p in(1,2,3,0):
        l.f.voltas(300);g=roda(lambda:l.man(0x04,p,v=1),p,1);z=[x[1] for x in g if x[0]=='1'];ok(f'troca de perfil {p}',sum(z),29 if R[p][0]==1 else 49) # o fabricante apaga um quadro (10 ms) ao trocar
    g=roda(lambda:l.man(0x04,0,v=1),0);ok('mesmo perfil nao pisca',[x for x in g if x[0]=='1'],[])
    FX=l.m_(0x08028000,0x18000)
    if m=='2307':
        for v,i in((0,4),(1,5),(2,6),(5,7),(6,8)):
            l=Lab(no,flash=FX);l.passos(3);l.w(l.A.MODO+0x1a,v^1 if v<5 else 6 if v==5 else 5);l.w(0x20014000+OFF,l.b(l.A.MODO+0x1a));l.w(l.A.MODO+0x1a,v);l.passos(1)
            # a indicacao que ficou tocando, vista no que vai para os LEDs
            l.f.isr=False;d=l.A.QUADRO if hasattr(l.A,'QUADRO') else 0x200084e0
            l.chama(l.Y['quadro'],d,0x20008a98,0x5b8);c=tuple(x*100//200 for x in R[i][1:4]);K_=[k for k in range(128) if R[i][16+k//8]>>k%8&1]
            ok(f'conexao {v}',{leds2(l)[j] for j in range(61) if L[j] in K_},{c});l.f.isr=True
        l=Lab(no,flash=FX)
    # cor por tecla so nas teclas que existem: nenhuma pode ficar apagada (a tabela lida fora do limite pelo fabricante)
    lc=Lab(no);bb=bytearray(384)
    for k in L:bb[k*3:k*3+3]=b'\0\0\xff'
    for i in range(7):lc.man(0x0c,0,0xff,i,56 if i<6 else 42,int(i==6),d=bytes(bb[i*56:i*56+(56 if i<6 else 42)]),v=12)
    lc.f.voltas(200);luz(lc,13,2,4,7,0,200,200,n=80);lc.f.voltas(400);ok('cor por tecla acende todas',set(leds2(lc)),{(0,0,127)})
    # restaurar de fabrica apaga
    l.man(0x01,v=200);l.f.voltas(200);l4=Lab(no,flash=bytes([255])*0x2000+l.m_(0x0802a000,0x16000));l4.f.voltas(200);ok('sem ajustes apaga a nossa luz',l4.m_(0x0803c7fc,4)==b'\xff'*4,True)
    print(no,'v3: certos',C,'errados',E);C=E=0

# o bootloader de verdade ligando com a caixa armada (firmware travou) e sem ela
for no in quais('pro_v5','ultra_v5'):
    for cx in(0,1):
        f=Fw(FB+no+'.bin',0);u=f.u;f.quieto=1
        if cx:u.mem_write(0x08004800,struct.pack('<I',0x55aa55aa))
        sp,pc=struct.unpack('<II',f.D[:8]);u.reg_write(UC_ARM_REG_SP,sp);r=[0]
        def h(u,a,n,_):r[0]=a;u.emu_stop()
        u.hook_add(UC_HOOK_CODE,h,begin=0x08005000,end=0x08028000)
        try:u.emu_start(pc|1,0,0,30000000)
        except UcError as e:print('  erro',e,hex(u.reg_read(UC_ARM_REG_PC)))
        assert bool(r[0])!=bool(cx)
        print(no,'caixa armada' if cx else 'caixa vazia','->','firmware em '+hex(r[0]) if r[0] else 'ficou no modo de gravacao, pc '+hex(u.reg_read(UC_ARM_REG_PC)))
