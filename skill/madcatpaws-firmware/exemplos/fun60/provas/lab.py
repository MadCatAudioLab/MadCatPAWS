from gen import *
import random,subprocess,os
P_=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
FB=os.path.join(os.environ.get('FUN60_PASTA','.'),'') # pasta com os .bin; quem prepara e provar.py
SO=os.environ.get('FUN60_MODELO')
def quais(*l):return [x for x in l if not SO or SO==(x if x in('2304','2307') else MODS[x][0])]
def alvo(m):
    d={}
    for l in open(P_+f'alvo-{m}.h'):
        q=re.match(r'#define (\w+)\s+(0x[0-9a-fA-F]+|\d+)',l)
        if q:d[q[1]]=int(q[2],0)
    return d
def elf(m):return {l.split()[2]:int(l.split()[0],16) for l in subprocess.run(['arm-none-eabi-nm',P_+f'fun60-{m}.elf'],capture_output=True,text=True).stdout.splitlines()}
class T:pass
MODS={}
for m,of,no in(('2304','2304_v309','pro_v5'),('2307','2307_v306','ultra_v5')):
    MODS[of]=(m,0);MODS[no]=(m,1)
MODS['ultra_v1']=('2307',2)
V1=dict(comando=0,passo=0)
H=lambda x:bytes.fromhex(x)
_c={}
class Lab:
    semradio=False
    def __init__(s,fw,flash=None,sujo=0):
        s.fw=fw;s.m,s.no=MODS[fw];s.A=T();[setattr(s.A,k,v) for k,v in alvo(s.m).items()]
        A=s.A
        if s.no==1:Y=elf(s.m);s.Y=Y;trat=Y['comando'];s.passo_=Y['passo'];s.tempo_=Y['tempo']
        else:
            trat=A.f_comando;s.passo_=A.f_passo;s.tempo_=A.f_tempo
            if s.no==2:
                D=open(FB+'ultra_v1.bin','rb').read()
                def bl(a):
                    i=next(MD().disasm(D[a-0x08000000:][:4],a));return int(i.op_str[1:],16)
                trat=bl(0x08014c1a);s.passo_=bl(0x08014c4a)
        s.Y=getattr(s,'Y',{'comando':trat})
        s.f=Gen(FB+fw+'.bin',trat,A.PAC);s.u=s.f.u
        if flash:s.u.mem_write(0x08028000,flash)
        if sujo:s.u.mem_write(0x20000000,bytes(random.Random(sujo).randbytes(0x18000)))
        s.f.liga();s.cap=[];s.t5=0
        s.u.hook_add(UC_HOOK_CODE,s._ex,begin=A.f_executa,end=A.f_executa+1)
    def _ex(s,u,a,n,_):
        c=u.reg_read(UC_ARM_REG_R0)&0xffffffff;s.cap.append((struct.pack('<I',c).hex(),u.reg_read(UC_ARM_REG_R1)))
        if s.semradio and c&255==0x0e:u.reg_write(UC_ARM_REG_R0,0xff)
    def chama(s,a,*r,lim=3000000):
        s.f.alvo=1<<60;u=s.u;v=[u.reg_read(x) for x in REGS]
        u.reg_write(UC_ARM_REG_SP,v[13]-0x200&~7);u.reg_write(UC_ARM_REG_LR,0x1ffff001)
        for x,y in zip(REGS,r):u.reg_write(x,y)
        u.emu_start(a|1,0x1ffff000,0,lim);assert u.reg_read(UC_ARM_REG_PC)==0x1ffff000,hex(u.reg_read(UC_ARM_REG_PC))
        q=u.reg_read(UC_ARM_REG_R0)
        for x,y in zip(REGS,v):u.reg_write(x,y)
        return q
    def ev(s,k,p,lay=0):
        s.cap.clear();b=s.A.BAIXO+0x15*lay+k//6;v=s.b(b)
        s.w(b,v|1<<k%6 if p else v&~(1<<k%6));s.chama(s.A.f_evento,k//6,k%6,lay,p);return list(s.cap)
    def b(s,a):return s.u.mem_read(a,1)[0]
    def w(s,a,v):s.u.mem_write(a,bytes([v]) if isinstance(v,int) else v)
    def m_(s,a,n):return bytes(s.u.mem_read(a,n))
    def man(s,*a,d=b'',v=30):
        b=bytearray(64);b[:len(a)]=bytes(a);b[7]=255-(sum(b[:7])&255);b[8:8+len(d)]=d;s.f.manda(bytes(b),v);return s.f.le_()
    def passos(s,n):
        for _ in range(n):s.chama(s.passo_)
VARRE={'2304':0x0800e560,'2307':0x0800e760}
class P(Lab):
    """teclas pela profundidade, com o tempo de 5 e 10 ms"""
    def __init__(s,fw,**k):
        super().__init__(fw,**k);s.dp={};s.at={};s.t=0;s.log=[];s.roda(2)
    def modo(s,k,m,tempo=50):s.w(s.A.TECLAS+k,m);s.w(s.A.TECLAS+k+0x8dc,tempo)
    def par(s,k,o):
        for a,b in((k,o),(o,k)):s.w(s.A.TECLAS+0x152a+a,b%6);s.w(s.A.TECLAS+0x15a8+a,b//6)
    def put(s,k,h,l=0):s.w(s.A.MAPARAM+l*512+k*4,H(h))
    def fnm(s,f,k,h):
        """uma tecla da Fn1, Fn2 ou Fn3 (f = 0 a 2) do Windows, direto na memoria: no oficial, na Fn dele; no nosso, na do perfil em uso"""
        if s.no!=1:s.w(0x0802a800+f*0x200+k*4,H(h));return
        a=0x08038000+(s.b(s.A.PERFIL)&3)*0x800+(0x4800 if f==2 else 0)
        if s.m_(a+0x7fc,4)!=b'1FPM':
            s.w(a,bytes(0x7fc)+b'1FPM')
            if f<2:
                for x in(0,0x400):s.w(a+x,s.m_(s.A.FABRICA+x,0x200))
        s.w(a+(0x200 if f==1 else 0)+k*4,H(h))
    def le(s,k,d):
        """uma leitura do sensor: so chama a rotina se o curso mudou, como o firmware"""
        if d<20:d=0
        if s.at.get(k,0)!=d:
            s.chama(VARRE[s.m],k%6,k//6,d);s.w(s.A.TECLAS+0xfc0+k*2,struct.pack('<H',d));s.at[k]=d
    def tick(s,envia=True):
        s.t+=1;F_=s.A.FILA
        if envia:s.w(F_,s.b(F_)&~0x61)
        s.w(s.A.TIQUE,1);n=len(s.cap);s.chama(s.tempo_)
        if envia:s.w(F_,s.b(F_)&~0x61)
        if s.t%2==0:s.passos(1)
    def roda(s,n):
        for _ in range(n):
            for k,d in s.dp.items():s.le(k,d)
            s.tick()
    def ap(s,k,n=2):
        s.dp[k]=120;s.roda(1);s.dp[k]=300;s.roda(n)
    def so(s,k,n=2):
        for d in(200,90,0):s.dp[k]=d;s.roda(1)
        s.roda(n)
    def pega(s):c=list(s.cap);s.cap.clear();return c
    def rec(s,k,*b,p=0):
        d=bytes(b).ljust(8,b'\0');s.man(0xd7,6,p,k,0,1,d=d);s.f.voltas(60)
        for _ in range(3):s.w(s.A.FILA,s.b(s.A.FILA)&~0x10);s.f.voltas(20)
    def d7(s,*x,d=b''):
        r=s.man(0xd7,*x,d=d)
        if x[0] in(1,2,3,6):
            for _ in range(3):s.w(s.A.FILA,s.b(s.A.FILA)&~0x10);s.f.voltas(20)
        return r
