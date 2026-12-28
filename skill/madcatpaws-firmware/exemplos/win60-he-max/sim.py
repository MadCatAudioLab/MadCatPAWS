# Roda o laco principal de verdade (0x8a8e) do WIN 60 HE MAX, original ou modificado: teclas, relatorios USB, memoria e LEDs simulados.
import ctypes,struct,os
X=ctypes.CDLL(os.path.dirname(os.path.abspath(__file__))+('/cpu.dll' if os.name=='nt' else '/cpu.so'));u32=ctypes.c_uint32;P_=ctypes.c_void_p
X.novo.restype=X.copia.restype=P_
for f,a in dict(copia=[P_],livre=[P_],escreve=[P_,u32,ctypes.c_char_p,u32],ler=[P_,u32,ctypes.c_char_p,u32],roda=[P_,u32,ctypes.c_uint64],marca=[P_,u32,ctypes.c_uint8],reg=[P_,ctypes.c_int],poe=[P_,ctypes.c_int,u32],info=[P_,P_],zera=[P_]).items():getattr(X,f).argtypes=a
X.reg.restype=u32
OF=open(os.environ['OFICIAL'],'rb').read() # caminho do .bin oficial 1.1.1; cpu.so: gcc -O3 -shared -fPIC -o cpu.so cpu.c
def w(x):return [x&255,x>>8&255]
def pac(c,d):
    p=bytearray(64);p[0]=0x5c;p[1]=len(d);p[2]=c;p[3]=(53+0x5c+len(d)+c+d[-1])&255;p[4:4+len(d)]=bytes(d);return bytes(p)
def abre(r):
    n=r[1];return r[2],list(r[4:4+n]),r[3]==(53+r[0]+n+r[2]+r[3+n])&255
POS={0x29:(1,0),**{0x1e+i:(1,1+i) for i in range(10)},0x2a:(1,13),0x2b:(2,0),0x39:(3,0),0x28:(3,13),0xe1:(4,0),0xe5:(4,12),0xe0:(5,0),0xe2:(5,2),0x2c:(5,6)}
for r,l in((2,'qwertyuiop'),(3,'asdfghjkl'),(4,'zxcvbnm')):
    for i,c in enumerate(l):POS[4+ord(c)-97]=(r,i+(1 if r<4 else 2))
S=0x2000f000
W68=OF[0x4290-0x4000:0x4292-0x4000]==b'68' # WIN 68 HE MAX: 15 colunas, 68 teclas
NL,NC=(68,15) if W68 else (61,14)
class Erro(Exception):pass
class Tec:
    def __init__(s,bin=OF,flash=None,perfil=0):
        s.c=X.novo();s.t=1000;s.log=[];s.led=[];s.raw={};s.ocupado=lambda t:False;s.resp=None;s.pilha=0;s.extra=None;s.salva=0
        s.w(0x4000,bin);R=s.ret
        s.st={0x17310:lambda:R(s.t),0x172d8:lambda:R(s.t),0x7c04:lambda:R(1),0x7e08:s.usb,0x7e26:s.usb,0x77b4:R,0x77be:R,0x11b76:R,0x9462:R,0x1736a:R,0x1a422:R,0x1a2de:R,0xa732:s.envia,
            0x11e76:lambda:(s.w(s.a(0)&~255,b'\xff'*256),R()),0x11e5a:lambda:(s.w(s.a(0)&~4095,b'\xff'*4096),R()),0x11e92:lambda:(s.w(s.a(0),s.r(s.a(1),256)),R()),0x11e14:R,
            0x11ec4:lambda:(s.w(s.a(0)&~3,s.r(s.a(1),4*s.a(2))),R()),0x112f6:s.dma,0x11ef6:R}
        for a in s.st:X.marca(s.c,a,1)
        X.zera(s.c);X.poe(s.c,32,0x9790);s.anda(0x97e2);s.gp=X.reg(s.c,3)
        if flash:s.w(0x8020000,flash)
        s.perfil(perfil)
    def __del__(s):X.livre(s.c)
    def w(s,a,b):X.escreve(s.c,a,bytes(b),len(b))
    def r(s,a,n):b=ctypes.create_string_buffer(n);X.ler(s.c,a,b,n);return b.raw
    def r32(s,a):return struct.unpack('<I',s.r(a,4))[0]
    def w32(s,a,v):s.w(a,struct.pack('<I',v&0xffffffff))
    def a(s,i):return X.reg(s.c,10+i)
    def ret(s,v=0):X.poe(s.c,10,v&0xffffffff);X.poe(s.c,32,X.reg(s.c,1))
    def anda(s,fim,lim=30000000):
        while True:
            q=X.roda(s.c,fim,lim)
            if q==0:return
            if q==1:s.st[X.reg(s.c,32)]();continue
            i=(u32*6)();X.info(s.c,i);raise Erro(f'cpu {q} erro {i[0]} pc {i[1]:#x} end {i[2]:#x} agora {X.reg(s.c,32):#x}')
    def chama(s,f,*a):
        X.poe(s.c,3,s.gp);X.poe(s.c,2,S)
        for i,x in enumerate(a):X.poe(s.c,10+i,x)
        X.poe(s.c,1,0x7fff0);X.poe(s.c,32,f);s.anda(0x7fff0);return s.a(0)
    def perfil(s,p):
        s.chama(0x12e52);s.chama(0x1479e);s.chama(0x12ee6);s.manda(pac(0,[112,p,255,255]));s.w(0x20002eb0,struct.pack('<6I',*[0x1fffff]*6)) if not any(s.r(0x20002eb0,24)) else 0
    def envia(s):s.resp=s.r(s.a(0),256);s.ret()
    def usb(s):
        if s.ocupado(s.t):return s.ret(0)
        a=s.a(0);s.log.append((s.t-1000,a&0xff,s.r(a,s.a(1))));s.ret(1)
    def dma(s):s.led.append((s.t-1000,s.a(1)));s.ret()
    def manda(s,p):
        s.w(S,bytes(0x200));s.w(S+0xc0,bytes(p).ljust(256,b'\0'));s.resp=None;g=s.gp;X.poe(s.c,3,g);X.poe(s.c,2,S)
        for r,v in((21,s.t),(22,0x20001000),(23,0x1d4c0),(18,g-0x71c),(19,0x20001250),(20,s.r32(0x436c)),(11,p[2])):X.poe(s.c,r,v)
        s.w32(g-0x69c,s.r32(g-0x69c)&0x7fffffff);X.poe(s.c,32,0xa906);s.anda(0xa942,60000000);return s.resp
    def le(s,c,d):return abre(s.manda(pac(c,d)))
    def tecla(s,k,v):r,c=POS[k] if not isinstance(k,tuple) else k;s.raw[(r,c)]=v;s.w(0x20007400+r*21+c,[v])
    def volta(s):
        g=s.gp;q=S-0x400
        for r,v in((21,0x20002e60),(19,0x2000511c),(20,g-0x74c),(23,g-0x750),(25,0),(26,0x86),(27,0xff),(18,0),(3,g),(2,q)):X.poe(s.c,r,v)
        for o,v in((8,s.t),(0x10,1800000),(0x14,s.salva),(0x18,s.t+1800000),(0x1c,0)):s.w32(q+o,v)
        s.w32(g-0x69c,(s.r32(g-0x69c)|1)&~8);X.poe(s.c,32,0x8b00);X.zera(s.c)
        s.w32(g-0x750,s.t+1000);        s.anda(0x8c20,3000000);
        # daqui em diante o laco salva 0,5 s depois da ultima mudanca (0x8c2e a 0x8c66)
        f=s.r32(g-0x69c)
        if f&0x20000:s.w32(g-0x69c,f&~0x20000);s.salva=s.t+500
        if s.salva and s.salva<s.t:s.salva=0;i=(u32*6)();X.info(s.c,i);m=i[3];s.chama(0x11d50,0x4390);s.chama(0x1328a,1);X.zera(s.c);s.pilha=max(s.pilha,q-m)
        i=(u32*6)();X.info(s.c,i);s.pilha=max(s.pilha,q-i[3])
    def roda(s,ev,fim,sub=1,ini=0):
        """ev: [(ms,tecla,1|0)]. Estados crus do sensor: 1 apertou, 7 segura, 8 soltou, 0 solta"""
        s.log=[];ev=sorted(ev,key=lambda x:x[0]);i=0
        for t in range(ini,fim):
            s.t=1000+t
            while i<len(ev) and ev[i][0]<=t:s.tecla(ev[i][1],1 if ev[i][2] else 8);i+=1
            for _ in range(sub):
                s.volta()
                for p,v in list(s.raw.items()):
                    if v in(1,8):s.tecla(p,7 if v==1 else 0)
                    elif v==0:del s.raw[p]
        return s.log
NM=['Ctrl','Shift','Alt','Win','RCtrl','RShift','RAlt','RWin']
def tn(c):return chr(93+c) if 4<=c<30 else '1234567890'[c-30] if 30<=c<40 else hex(c)
def txt(log):
    o=[]
    for t,a,b in log:
        if a==0x22:o.append((t,'+'.join([NM[i] for i in range(8) if b[0]>>i&1]+[tn(c) for c in b[2:] if c]) or '-'))
        elif a==0x41:o.append((t,f'consumo {b[1]|b[2]<<8:#x}'))
        elif a==0x44:o.append((t,'mouse',b[1],*struct.unpack('3b',b[2:5])))
        else:o.append((t,hex(a),b.hex()))
    return o
