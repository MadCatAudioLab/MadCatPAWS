import sys,struct,collections
from unicorn import *
from unicorn.arm_const import *
class Fw:
    nivel=0xffff
    def __init__(s,bin,laco,buf=0x2000ee20,verb=0):
        s.D=open(bin,'rb').read();s.v=verb;s.buf=buf;s.laco=laco
        u=s.u=Uc(UC_ARCH_ARM,UC_MODE_THUMB|UC_MODE_MCLASS);u.ctl_set_cpu_model(UC_CPU_ARM_CORTEX_M4)
        u.mem_map(0x08000000,0x80000);u.mem_write(0x08000000,b'\xff'*0x80000);u.mem_write(0x08000000,s.D)
        u.mem_map(0,0x10000);u.mem_map(0x20000000,0x20000);u.mem_map(0x1ffff000,0x1000);u.mem_write(0x1ffff000,b'\xff'*0x1000)
        s.io={};s.gpio={};s.rep=collections.Counter();s.ult=None;s.ap=0;s.nap=[]
        for a,n in((0x40000000,0x100000),(0x40100000,0x100000),(0x50000000,0x100000),(0xe0000000,0x100000)):
            u.mmio_map(a,n,s.le,a,s.gr,a)
        u.hook_add(UC_HOOK_MEM_INVALID,s.inval);s.flash=[]
        u.hook_add(UC_HOOK_INTR,s.intr)
        sp,pc=struct.unpack('<II',s.D[0x5200:0x5208]);u.reg_write(UC_ARM_REG_SP,sp);s.pc=pc
    def intr(s,u,n,_):print('excecao',n,hex(u.reg_read(UC_ARM_REG_PC)));u.emu_stop()
    def pula(s,*as_):
        for a in as_:s.u.mem_write(a,b'\x70\x47')
    def le(s,u,off,n,base):
        a=base+off;v=s.io.get(a&~3,0)
        if s.ult==a:s.ap+=1
        else:s.ult=a;s.ap=0
        if a&~3==0x40023c0c:v=0x20
        elif 0x40012000<=a<0x40013000 and a&0xff==0:v=0xffffffff
        elif 0x40000000<=a<0x40015000 and a&0x3ff==0x10 and not 0x40012000<=a<0x40013000:v=0xffff
        elif a in(0x40026000,0x40026400):v=0xffffffff
        elif a&~3==0xe000e010:v|=0x10000
        elif 0x40020000<=a<0x40022000 and a&0x3fc==0x10:v=s.gpio.get(a&~3,s.nivel)
        elif a&0xfffc==0x0808 and a>=0x40040000:s.sof=(getattr(s,'sof',0)+1)&0x3fff;v=s.sof<<8
        elif a&~3==0x40023800:v|=0xfe020002
        elif a&~3==0x40023808:v=v&~12|(v&3)<<2
        elif s.ap>3:v=v^0xffffffff if s.ap&1 else v
        return (v>>(8*(a&3)))&(256**n-1)
    def gr(s,u,off,n,v,base):
        a=base+off;s.ult=None;w=s.io.get(a&~3,0);sh=8*(a&3);m=(256**n-1)<<sh;s.io[a&~3]=w&~m|(v<<sh)&m
        if a==0x40023c14:s.end=v
        if a==0x40023c10 and v&0x42==0x42:
            p=s.end&~0x7ff;s.flash.append(p);s.apaga=p
            if p<0x08028000 and p!=0x08004800 and not getattr(s,'quieto',0):print('APAGAR FORA DOS AJUSTES',hex(p))
            u.mem_write(p,b'\xff'*0x800)
        if a==0x40023c10:s.io[a]&=~0x40
    def inval(s,u,t,a,n,v,_):
        print('invalido',hex(a),t,'pc',hex(u.reg_read(UC_ARM_REG_PC)),'lr',hex(u.reg_read(UC_ARM_REG_LR)));return False
def pac(cmd,args=(),dados=b''):
    p=bytearray(64);p[:1+len(args)]=bytes([cmd,*args]);n=8 if cmd in(7,8) else 7;p[n]=255-(sum(p[:n])&255)
    p[8:8+len(dados)]=bytes(dados) if len(dados) else p[8:8];return bytes(p)
