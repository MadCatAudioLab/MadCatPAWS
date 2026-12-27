import re,struct
from emu import *
import capstone as C
def MD():
    m=C.Cs(C.CS_ARCH_ARM,C.CS_MODE_THUMB|C.CS_MODE_MCLASS);m.skipdata=True;return m
REGS=[UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3,UC_ARM_REG_R4,UC_ARM_REG_R5,UC_ARM_REG_R6,UC_ARM_REG_R7,UC_ARM_REG_R8,UC_ARM_REG_R9,UC_ARM_REG_R10,UC_ARM_REG_R11,UC_ARM_REG_R12,UC_ARM_REG_SP,UC_ARM_REG_LR,UC_ARM_REG_XPSR]
class Gen(Fw):
    """trat = tratador de comandos, pac = memoria do pacote"""
    LIM=80000000
    def __init__(s,bin,trat,pacr):
        s.trat=trat;super().__init__(bin,0,pacr);s.isr=True
        s.u.hook_add(UC_HOOK_CODE,s.bate,begin=trat,end=trat+1);s.k=0;s.alvo=1<<60
        s.TMR=set([28,29,30,50,54,55,43,44,45,24,25,26,27])
    def bate(s,u,a,n,_):
        s.k+=1
        if s.k>=s.alvo:u.emu_stop()
    def corre(s,alvo,lim,fatia=200000):
        s.alvo=alvo;s.k=0;feito=0
        while s.k<alvo and feito<lim:
            s.u.emu_start(s.pc|1,0,0,fatia);s.pc=s.u.reg_read(UC_ARM_REG_PC)
            dorme=bytes(s.u.mem_read(s.pc-2,2)) in(b'\x30\xbf',b'\x20\xbf')
            feito+=20000 if dorme else fatia
            if s.k<alvo and s.isr:s.interr()
        return s.k>=alvo
    def liga(s,lim=400000000):
        assert s.corre(1,lim),'nao chegou ao tratador: '+hex(s.pc)
        s.tics=s.contadores();s.voltas(20);return s
    tics=()
    def contadores(s):
        lr=(s.u.reg_read(UC_ARM_REG_LR)&~1);I=list(MD().disasm(s.D[lr-0x08000000:][:0xa0],lr));o=[]
        for a,b,c in zip(I,I[1:],I[2:]):
            m=re.fullmatch(r'(\w+), \[(\w+)(?:, #(\w+))?\]',a.op_str);n=re.fullmatch(r'(\w+), #(\w+)',b.op_str)
            if a.mnemonic.startswith('ldrb') and m and n and b.mnemonic.startswith('cmp') and n[1]==m[1] and c.mnemonic.startswith('blo'):
                o.append((s.u.reg_read(getattr(__import__('unicorn.arm_const',fromlist=['x']),'UC_ARM_REG_'+m[2].upper()))+int(m[3] or '0',0),int(n[2],0)))
        return o
    def interr(s):
        u=s.u;r=[u.reg_read(x) for x in REGS]
        for i in range(112):
            if s.io.get(0xe000e100+4*(i//32),0)>>(i%32)&1 and i in s.TMR:
                v=struct.unpack('<I',s.D[0x5240+4*i:0x5244+4*i])[0]
                u.reg_write(UC_ARM_REG_LR,0x1ffff001);u.reg_write(UC_ARM_REG_SP,r[13]-0x100&~7)
                u.emu_start(v|1,0x1ffff000,0,200000)
        for x,v in zip(REGS,r):u.reg_write(x,v)
    def voltas(s,n=1):
        for _ in range(n):
            if s.isr:s.interr()
            for a,v in s.tics:s.u.mem_write(a,bytes([v]))
            if not s.corre(2,s.LIM):raise RuntimeError('preso em '+hex(s.pc)+' lr '+hex(s.u.reg_read(UC_ARM_REG_LR)))
    def manda(s,p,n=2):
        s.u.mem_write(s.buf+2,bytes(p));s.u.mem_write(s.buf,b'\1');s.voltas(n)
    def le_(s):return bytes(s.u.mem_read(s.buf+2,64))
