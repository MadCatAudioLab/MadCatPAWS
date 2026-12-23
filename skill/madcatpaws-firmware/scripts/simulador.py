"""Simulador (unicorn) do firmware do MK60. Executa as rotinas reais do .bin, sem teclado.
Para outro firmware: copie E, troque TODOS os enderecos pelos achados e rode antes com o .bin OFICIAL, para provar que o simulador esta certo."""
import struct,sys
sys.dont_write_bytecode=True
from unicorn import *; from unicorn.arm_const import *
from fw import CARGA,CAB
E=dict(ini=0x8009219,main=0x8009bf4,apaga=0x800c338,grava=0x800c384,relogio=0x8015f7c,leds=0x800c420,envia=0x80198dc,
 g_carrega=0x800e038,g_salva=0x800eb4c,p_carrega=0x800e8dc,p_salva=0x800ecdc,prep=0x801d788,cmd=0x8017b00,laco=0x801be44,tarefa=0x8026028,
 m_carrega=0x800e06c,m_salva=0x800eb80,av_grava=0x801338c,av_resp=0x2000071c,depura=0x802a39c,
 cab_flash=0x08058000,perfil=0x200045ec,camada=0x200045f8,mapa=0x20007284,tecla=0x20004b24,curso=0x20004638,sinais=0x2000996c,rx=0x20009970,tx=0x2000072e,
 rel=0x20000870,lista=0x200005f8,fila_tecl=0x20000614,fila_mouse=0x20000634,quadro=0x20009ab4,luz=0x20009c44,evento=0x2000a2a4,ligada=0x2000a810,brilho=0x20004600,rgb=0x20000828)
RAM=0x20000000; RET=0x08001000; RG=[UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3]
class Fw:
    def __init__(s,arq,e=E):
        s.e=e; d=open(arq,'rb').read()[CAB:]; u=s.u=Uc(UC_ARCH_ARM,UC_MODE_THUMB|UC_MODE_MCLASS)
        u.mem_map(0x08000000,0x100000); u.mem_write(0x08000000,b'\xff'*0x100000); u.mem_write(CARGA,d)
        u.mem_map(RAM,0x20000); u.mem_map(0x40000000,0x100000); u.mem_map(0xe0000000,0x100000)
        s.sp=struct.unpack_from('<I',d,0)[0]; s.tick=1000; s.saida=[]
        def hk(u,a,z,_):
            r=[u.reg_read(x) for x in RG]
            if a==e['apaga']: u.mem_write(r[0],b'\xff'*r[1])
            elif a==e['grava']:
                n=(r[1]+7)//8*8; v=u.mem_read(r[0],n); w=u.mem_read(r[2],n); u.mem_write(r[0],bytes(x&y for x,y in zip(v,w)))
            elif a==e['relogio']: u.reg_write(RG[0],s.tick)
            elif a==e['envia']: s.saida.append((s.tick,r[0],bytes(u.mem_read(r[1],16))))
            u.reg_write(UC_ARM_REG_PC,u.reg_read(UC_ARM_REG_LR))
        for a in(e['apaga'],e['grava'],e['relogio'],e['leds'],e['envia'],e['depura']): u.hook_add(UC_HOOK_CODE,hk,None,a,a)
        u.mem_write(e['cab_flash'],struct.pack('<2I',0x20250508,0x20260402)); u.mem_write(0xe000ed88,struct.pack('<I',0xf00000))
        u.reg_write(UC_ARM_REG_SP,s.sp); u.reg_write(UC_ARM_REG_LR,RET|1); u.emu_start(e['ini'],e['main'])
        s.call(e['g_carrega']); s.w(e['perfil'],[0]); s.call(e['p_carrega']); s.call(e['prep'])
    def call(s,a,pilha=()):
        sp=s.sp-0x100
        if pilha: s.w(sp,struct.pack('<%dI'%len(pilha),*pilha))
        s.u.reg_write(UC_ARM_REG_SP,sp); s.u.reg_write(UC_ARM_REG_LR,RET|1); s.u.emu_start(a|1,RET,count=20_000_000)
        pc=s.u.reg_read(UC_ARM_REG_PC); assert pc==RET,f'nao voltou: parou em {pc:#x}'
    def w(s,a,b): s.u.mem_write(a,bytes(b))
    def m(s,a,n): return bytes(s.u.mem_read(a,n))
    def cmd(s,*b):
        b=list(b); s.w(s.e['rx'],bytes(b)+bytes(64-len(b))); s.w(s.e['tx'],bytes(b)+bytes(62-len(b))); s.call(s.e['cmd']); return list(s.m(s.e['tx'],8))
    def avancada(s,l,c,modo,dados):
        """comando 06 02 de verdade: devolve se o teclado aceitou"""
        p=bytes([6,2,l,c,modo])+dados; s.w(s.e['rx'],p+bytes(64-len(p))); s.w(s.e['av_resp'],bytes(80)); s.call(s.e['av_grava']); return s.m(s.e['av_resp']+0x14,1)[0]!=0xff
class Teclado(Fw):
    """teclas: {(linha,coluna): codigo}. Roda o laco real."""
    def __init__(s,arq,teclas,e=E):
        super().__init__(arq,e)
        for r in range(6):
            for k in range(21):
                s.w(s.K(r,k),bytes(0x50))
                for l in range(8): s.w(s.M(r,k)+l*2,struct.pack('<H',1))
        s.w(e['camada'],[0]*6); s.w(e['rel'],[0]*40); s.w(e['sinais'],[0,2,0,0]); s.w(e['lista'],[0]*16)
        for (r,k),c in teclas.items():
            for l in(0,4): s.w(s.M(r,k)+l*2,struct.pack('<H',c))
            s.w(s.M(r,k)+0x11,[0]); s.w(e['curso']+r*0xd2+k*10+2,struct.pack('<H',340))
        s.volta(); s.saida=[]
    K=lambda s,r,k:s.e['tecla']+r*0x690+k*0x50
    M=lambda s,r,k:s.e['mapa']+r*0x3c6+k*0x2e
    def volta(s,mudou=False):
        if mudou: s.w(s.e['sinais'],[s.m(s.e['sinais'],1)[0]|1])
        s.call(s.e['laco'],(0,RET|1))
    def _muda(s,k,est):
        a=s.K(*k); s.w(a,[(s.m(a,1)[0]&~0x10)|0x81]); s.w(a+9,[est]); s.w(a+0x1a,struct.pack('<H',340)); s.volta(True)
    def aperta(s,k): s._muda(k,1); s.w(s.K(*k)+9,[2]); s.volta()
    def solta(s,k): s._muda(k,0xb); s.w(s.K(*k)+9,[0]); s.volta(); s.volta()
    def ms(s,n):
        for _ in range(n): s.tick+=1; s.volta()
    def toca(s,k): s.aperta(k); s.ms(30); s.solta(k); s.ms(30)
    def texto(s):
        ant=set(); o=''; mod=0
        for _,q,b in s.saida:
            if q!=s.e['fila_tecl']: continue
            n={x for x in b[2:8] if x}; mod=b[0]
            for x in sorted(n-ant): o+=chr(61+x+(0 if mod&0x22 else 32)) if 4<=x<30 else '?'
            ant=n
        return o,mod
    def codigos(s):
        """lista de (Shift, codigo HID) na ordem em que o computador ve; confere que nada ficou preso"""
        ant=set(); o=[]; mod=0
        for _,q,b in s.saida:
            if q!=s.e['fila_tecl']: continue
            o+=[(bool(b[0]&0x22),x) for x in b[2:8] if x and x not in ant]; ant={x for x in b[2:8] if x}; mod=b[0]
        assert not mod and not ant,('ficou preso',mod,ant); return o
    def mouse(s):
        i=lambda x:x-256 if x>127 else x; r=[b for _,q,b in s.saida if q==s.e['fila_mouse'] and b[0]==4]
        return tuple(sum(i(b[j]) for b in r) for j in(2,3,4))
