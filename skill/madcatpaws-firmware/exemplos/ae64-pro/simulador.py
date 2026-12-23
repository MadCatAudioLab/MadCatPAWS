"""Simulador (unicorn, RISC-V 32) do AE64 Pro V0.0.5.0. Executa o laco real da tarefa, com os sensores lidos do vetor bruto."""
import struct,sys
sys.dont_write_bytecode=True
from unicorn import *; from unicorn.riscv_const import *
E=dict(laco=0x8002793c,relogio=0x80033330,fila=0x80033100,apaga=0x800331b6,grava=0x800331e0,le=0x8003320c,imprime=(0x80036eea,0x80037006),
 carrega=0x8002bf0c,salva=0x8002bf30,cmd=0x8002df6c,envia=0x8002dcce,mapa=0x84fd0,estado=0x82a68,cam=0x82a50,perfil=0x82a5c,bruto=0x81850,rx=0x81010,tx=0x80fd0,lista=0x805e0,qtd=0x8d2a4,tick=0x8d398)
RET=0x80100000
class Fw:
    def __init__(s,arq,e=E,flash=None):
        s.e=e; d=open(arq,'rb').read(); u=s.u=Uc(UC_ARCH_RISCV,UC_MODE_RISCV32)
        u.mem_map(0,0x40000); u.mem_map(0x80000,0x20000); u.mem_map(0x80000000,0x200000); u.mem_map(0xe0000000,0x8000000); u.mem_map(0xf0000000,0x8000000)
        u.mem_write(0x80000000,b'\xff'*0x100000); u.mem_write(0x80020000,d)
        if flash: u.mem_write(0x800a0000,flash)
        u.mem_write(0x80300,d[0x1c300:0x1c300+0x290]); u.mem_write(0xed8,d[0x1c590:0x1c590+0x160])
        s.t=1000; s.saida=[]; s.maxpilha=0x99400
        s.r=lambda i:u.reg_read(UC_RISCV_REG_A0+i)
        def volta(v=None):
            if v is not None: u.reg_write(UC_RISCV_REG_A0,v)
            u.reg_write(UC_RISCV_REG_PC,u.reg_read(UC_RISCV_REG_RA))
        s.volta=volta
        def hk(u,a,z,_):
            a0,a1,a2=s.r(0),s.r(1),s.r(2)
            if a==e['fila']:
                n=u.mem_read(a0+3,1)[0]; s.saida.append((s.t,a0,bytes(u.mem_read(a1,n)))); volta()
            elif a==e['apaga']: u.mem_write(a0,b'\xff'*a1); volta(0)
            elif a==e['grava']:
                v=u.mem_read(a0,a1); w=u.mem_read(a2,a1); u.mem_write(a0,bytes(x&y for x,y in zip(v,w))); volta(0)
            elif a==e['le']: u.mem_write(a2,bytes(u.mem_read(a0,a1))); volta(0)
            else: volta(0)
        for a in(e['fila'],e['apaga'],e['grava'],e['le'],e['envia'],*e['imprime']): u.hook_add(UC_HOOK_CODE,hk,None,a,a)
        u.reg_write(UC_RISCV_REG_GP,0x80b00); u.reg_write(UC_RISCV_REG_TP,0x8d430)
        s.w(e['tick'],struct.pack('<I',s.t))
    def call(s,a,*ar):
        u=s.u; u.reg_write(UC_RISCV_REG_SP,0x99000); u.reg_write(UC_RISCV_REG_RA,RET)
        for i,v in enumerate(ar): u.reg_write(UC_RISCV_REG_A0+i,v)
        try: u.emu_start(a,RET,count=30_000_000)
        except UcError as x: raise RuntimeError(f'{x} em {u.reg_read(UC_RISCV_REG_PC):#x}')
        assert u.reg_read(UC_RISCV_REG_PC)==RET,hex(u.reg_read(UC_RISCV_REG_PC)); return u.reg_read(UC_RISCV_REG_A0)
    def w(s,a,b): s.u.mem_write(a,bytes(b))
    def m(s,a,n): return bytes(s.u.mem_read(a,n))
    def cmd(s,*b): s.w(s.e['rx'],bytes(b)+bytes(64-len(b))); s.call(s.e['cmd']); return list(s.m(s.e['tx'],64))
class Teclado(Fw):
    """teclas: {(linha,coluna): codigo}. Aperta e solta mexendo no valor do sensor; o firmware calcula curso, acionamento e relatorio."""
    ALTO,BAIXO=20000,9700
    def __init__(s,arq,teclas=None,flash=None,voltas=3):
        super().__init__(arq,flash=flash); s.voltas=voltas
        s.u.hook_add(UC_HOOK_CODE,lambda u,a,z,_:s.volta(0),None,0x80033234,0x80033234)
        s.call(s.e['carrega']); s.idx={}
        for r in range(6):
            for c,v in enumerate(struct.unpack('<21H',s.m(0x8003ad48+42*r,42))):
                if v!=0xffff: s.idx[r,c]=(((v>>12)*8+(v>>8&15))*4+(v&255))
        for i in s.idx.values(): s.w(s.e['bruto']+2*i,struct.pack('<H',s.ALTO))
        s.call(0x8002783c); s.w(0x8d368,struct.pack('<I',1)); s.or_(0x8d374,0x200)
        for k,c in (teclas or {}).items():
            for l in(0,4): s.poe(k,l,c)
        s.ms(60); s.saida=[]
    def or_(s,a,v): s.w(a,struct.pack('<I',struct.unpack('<I',s.m(a,4))[0]|v))
    def M(s,k): return s.e['mapa']+k[0]*0x3c6+k[1]*0x2e
    def K(s,k): return s.e['estado']+k[0]*0x63c+k[1]*0x4c
    def poe(s,k,camada,cod): s.w(s.M(k)+camada*2,struct.pack('<H',cod))
    def ms(s,n):
        for _ in range(n):
            s.t+=1; s.w(s.e['tick'],struct.pack('<I',s.t))
            for _ in range(s.voltas): s.call(s.e['laco'])
    def sensor(s,k,v): s.w(s.e['bruto']+2*s.idx[k],struct.pack('<H',v))
    def ap(s,*ks): [s.sensor(k,s.BAIXO) for k in ks]
    def so(s,*ks): [s.sensor(k,s.ALTO) for k in ks]
    def toca(s,*ks): s.ap(*ks); s.ms(30); s.so(*ks); s.ms(30)
