"""Simulador (unicorn) dos firmwares ARM desta familia. Roda a partida e o laco reais, com o valor bruto dos sensores; os enderecos vem do mapa feito por portar_arm.py.
Imitados: flash, relogio, fila USB, espera dos sensores, envio aos LEDs, sorteio e printf."""
import struct,sys,json,random
sys.dont_write_bytecode=True
from unicorn import *; from unicorn.arm_const import *
RET=0x08001000; R=[UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_R2,UC_ARM_REG_R3]
u32=lambda v:struct.pack('<I',v&0xffffffff)
AREA=0x08050000; TAM_AREA=0x40000   # onde ficam os ajustes e perfis
class Fw:
    def __init__(s,arq,e,flash=None):
        s.e=e; d=open(arq,'rb').read(); u=s.u=Uc(UC_ARCH_ARM,UC_MODE_THUMB|UC_MODE_MCLASS); u.ctl_set_cpu_model(UC_CPU_ARM_CORTEX_M4)
        u.mem_map(0x08000000,0x100000); u.mem_write(0x08000000,b'\xff'*0x100000); u.mem_write(0x08008000,d)
        if flash: u.mem_write(AREA,flash)
        u.mem_map(0,0x10000,UC_PROT_READ); s.zero=b'\x08\xcb\x00\x20'*0x4000; u.mem_write(0,s.zero)  # num Cortex-M o endereco 0 e legivel; o arco-iris oficial de L4 a L6 le dali
        u.mem_map(0x20000000,0x20000); u.mem_map(0x40000000,0x8000000); u.mem_map(0xe0000000,0x100000)
        u.mem_write(0x20000000,b'\xa5'*0x20000)  # RAM suja ao ligar
        u.mem_write(0xe000ed88,u32(0xf00000)); u.reg_write(UC_ARM_REG_FPEXC,0x40000000)
        s.topo=struct.unpack_from('<I',d,4096)[0]; s.sp=s.topo-0x100; s.t=1000; s.saida=[]; s.cru=[]; s.acesos=[]; s.nkro=e.get('FILAS',{}).get('teclado'); s.pc=(0,()); s.mot=0; s.rnd=[random.Random(i) for i in(1,2,3)]
        s.r=lambda i:u.reg_read(R[i])
        def volta(v=None):
            if v is not None: u.reg_write(R[0],v&0xffffffff)
            u.reg_write(UC_ARM_REG_PC,u.reg_read(UC_ARM_REG_LR))
        s.volta=volta
        def apaga(): u.mem_write(s.r(0),b'\xff'*s.r(1)); volta(0)
        def grava():
            a,n,o=s.r(0),(s.r(1)+7)//8*8,s.r(2); v,w=u.mem_read(a,n),u.mem_read(o,n); u.mem_write(a,bytes(x&y for x,y in zip(v,w))); volta(0)
        def fila():
            q=s.r(0); n=u.mem_read(q+3,1)[0]; b=bytes(u.mem_read(s.r(1),n)); s.cru.append((s.t,q,b)); volta()
            if q==s.nkro: s.saida+=[(s.t,q,x) for x in s.le_nkro(b)]
            else: s.saida.append((s.t,q,b))
        s.prende(e['flash_apaga'],apaga); s.prende(e['flash_grava'],grava); s.prende(e['F_FILA_USB'],fila); s.prende(e['F_RELOGIO'],lambda:volta(s.t))
        for n in('espera','printf','puts','leds','atraso'):
            if n in e: s.prende(e[n],(lambda:(s.acesos.append(s.r(0)),volta(0))) if n=='leds' else (lambda:volta(0)))
        s.prende(e['F_MOTOR'],lambda:setattr(s,'mot',s.qual(s.r(1))))
        s.prende(e['sorteio'],lambda:volta(s.rnd[s.mot].getrandbits(15)))
        u.reg_write(UC_ARM_REG_SP,s.topo); u.reg_write(UC_ARM_REG_LR,RET|1); u.emu_start(e['partida']|1,e['main']&~1,count=5_000_000)
        assert u.reg_read(UC_ARM_REG_PC)==e['main']&~1,'a partida nao chegou ao main'
        if 'cria_filas' in e: s.call(e['cria_filas'])
        s.w(e['PRONTO'],[2|s.m(e['PRONTO'],1)[0]])
    def le_nkro(s,b):
        """o computador lendo um relatorio NKRO (id, teclas, modificadores no fim): primeiro o que soltou, depois o que apertou, na ordem dos bytes.
        Devolve relatorios no formato comum (modificadores, 0, ate 6 teclas), para os mesmos testes servirem aos dois formatos. Combine com defeito aparece como a tecla sem o modificador."""
        assert len(b)==17 and b[0]==1,b.hex(); m0,k0=s.pc; m1=b[16]; k1=[(i-1)*8+j+4 for i in range(1,16) for j in range(8) if b[i]>>j&1]; r=[]
        fica=[k for k in k0 if k in k1]; novas=[k for k in k1 if k not in k0]; passos=[(m0&m1,fica),(m0&m1,fica+novas),(m1,fica+novas)] if novas else [(m1,fica)]
        ant=(m0,list(k0))
        for p in passos:
            if p!=ant: r.append(bytes([p[0],0]+(p[1]+[0]*6)[:6])); ant=p
        s.pc=(m1,tuple(fica+novas)); return r
    qual=lambda s,a:0
    def prende(s,a,f): a&=~1; s.u.hook_add(UC_HOOK_CODE,lambda *_:f(),None,a,a)
    def call(s,a,*ar):
        u=s.u; u.reg_write(UC_ARM_REG_SP,s.sp); u.reg_write(UC_ARM_REG_LR,RET|1)
        for i,v in enumerate(ar): u.reg_write(R[i],v)
        sal={x:0x1111*x+7 for x in(UC_ARM_REG_R4,UC_ARM_REG_R5,UC_ARM_REG_R6,UC_ARM_REG_R7,UC_ARM_REG_R8,UC_ARM_REG_R9,UC_ARM_REG_R10,UC_ARM_REG_R11)}
        for x,y in sal.items(): u.reg_write(x,y)
        try: u.emu_start(a|1,RET,count=30_000_000)
        except UcError as x: raise RuntimeError(f'{x} em {u.reg_read(UC_ARM_REG_PC):#x}')
        assert u.reg_read(UC_ARM_REG_PC)==RET,('nao voltou',hex(u.reg_read(UC_ARM_REG_PC))); assert u.reg_read(UC_ARM_REG_SP)==s.sp and all(u.reg_read(x)==y for x,y in sal.items()),'pilha ou registradores estragados'
        return u.reg_read(R[0])
    def w(s,a,b): s.u.mem_write(a,bytes(b))
    def m(s,a,n): return bytes(s.u.mem_read(a,n))
    def v(s,a): return struct.unpack('<I',s.m(a,4))[0]
    def or_(s,a,v): s.w(a,u32(s.v(a)|v))
    def cmd(s,*b):
        """comando HID, pela tabela do firmware; devolve a resposta de 64 bytes"""
        s.w(s.e['RX'],bytes(b)+bytes(64-len(b))); s.w(s.e['TX'],bytes(b[:2])+bytes(62)); s.call(s.e['cmds'][f'{b[0]:02x}{b[1]:02x}']); return list(s.m(s.e['TX'],64))
    def flash(s): return s.m(AREA,TAM_AREA)
class Teclado(Fw):
    """teclas: {(linha,coluna): codigo}. Aperta e solta pelo valor do sensor; o firmware calcula curso, acionamento e relatorio."""
    ALTO,BAIXO=20000,9700
    def __init__(s,arq,e,teclas=None,flash=None,voltas=2):
        super().__init__(arq,e,flash); s.voltas=voltas; s.idx={}
        for r in range(6):
            for c,v in enumerate(struct.unpack('<21H',s.m(e['SENSORES']+42*r,42))):
                if v!=0xffff: s.idx[r,c]=(v>>12)*9+(v>>8&15)*9+(v&255) if e.get('SENSOR_12') else ((v>>8&15)*9+(v>>4&15)*9+(v&15))  # SENSOR_12: linha do sensor nos bits 12 a 15 (MK60 2.0.9.0)
        s.call(e['carrega_tudo'])
        for i in s.idx.values(): s.w(e['BRUTO']+2*i,struct.pack('<H',s.ALTO))
        s.call(e['prepara_teclas']); s.or_(e['ACORDADO'],1); s.or_(e['BANDEIRAS'],0x200)
        for k,c in (teclas or {}).items():
            for l in(0,4): s.poe(k,l,c)
        s.ms(80); s.saida=[]
    M=lambda s,k:s.e['MAPA']+k[0]*0x3c6+k[1]*0x2e
    K=lambda s,k:s.e['ESTADO']+k[0]*s.e['LINHA_ESTADO']+k[1]*s.e['PASSO_ESTADO']
    def poe(s,k,camada,cod): s.w(s.M(k)+camada*2,struct.pack('<H',cod))
    def ms(s,n):
        for _ in range(n):
            s.t+=1
            for _ in range(s.voltas): s.call(s.e['laco'])
    def sensor(s,k,v): s.w(s.e['BRUTO']+2*s.idx[k],struct.pack('<H',v))
    def ap(s,*ks): [s.sensor(k,s.BAIXO) for k in ks]
    def so(s,*ks): [s.sensor(k,s.ALTO) for k in ks]
    def toca(s,*ks): s.ap(*ks); s.ms(30); s.so(*ks); s.ms(30)
