"""python3 -B testar_c.py   Compila combine.c para RISC-V e ARM e executa no simulador, com uma fila de mentira. Precisa de clang, ld.lld, llvm-objcopy e unicorn.
Prova a logica do C, nao o encaixe: num teclado, teste tambem no .bin montado (references/combine.md, "Como confirmar")."""
import os,sys,random,subprocess,tempfile
from unicorn import *; from unicorn.arm_const import *; from unicorn.riscv_const import *
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','scripts')); sys.dont_write_bytecode=True
from combine import le
D=os.path.dirname(os.path.abspath(__file__)); T=tempfile.mkdtemp(); ANT,ATU,FILA,F=0x20002000,0x20001000,0x20003000,0x09000000
open(T+'/alvo.h','w').write(f'typedef unsigned char u8; typedef unsigned int u32;\n#define F_FILA_USB {F}+IMPAR\n#define COMBINE_ANTERIOR {ANT}\n#define COMBINE_GUARDA\n')
open(T+'/l.ld','w').write('ENTRY(combine_envia) SECTIONS{ . = 0x08000000; .text : { *(.text*) } }')
for nome,op in(('RISC-V','--target=riscv32 -march=rv32imac -mabi=ilp32 -mno-relax -DIMPAR=0'),('ARM','--target=thumbv7em-none-eabi -DIMPAR=1')):
    subprocess.check_call(f'clang {op} -Os -ffreestanding -fno-builtin -Wall -I{T} -iquote {T} -c {D}/combine.c -o {T}/c.o && ld.lld -T {T}/l.ld {T}/c.o -o {T}/c.elf && llvm-objcopy -O binary -j .text {T}/c.elf {T}/c.bin',shell=True); cod=open(T+'/c.bin','rb').read(); arm=nome=='ARM'
    u=Uc(UC_ARCH_ARM,UC_MODE_THUMB|UC_MODE_MCLASS) if arm else Uc(UC_ARCH_RISCV,UC_MODE_RISCV32); u.mem_map(0x08000000,0x10000); u.mem_write(0x08000000,cod); u.mem_map(F,0x1000); u.mem_write(F,bytes.fromhex('7047' if arm else '8280')); # so 'volta'
    u.mem_map(0x20000000,0x10000)
    a0,a1,ra,sp=(UC_ARM_REG_R0,UC_ARM_REG_R1,UC_ARM_REG_LR,UC_ARM_REG_SP) if arm else (UC_RISCV_REG_A0,UC_RISCV_REG_A1,UC_RISCV_REG_RA,UC_RISCV_REG_SP); sai=[]
    def hk(u,a,z,_): assert u.reg_read(a0)==FILA; sai.append(bytes(u.mem_read(u.reg_read(a1),17)))
    u.hook_add(UC_HOOK_CODE,hk,None,F,F)
    def envia(r):
        sai.clear(); u.mem_write(ATU,r); u.reg_write(a0,FILA); u.reg_write(a1,ATU); u.reg_write(sp,0x2000f000); u.reg_write(ra,0x08008000|arm); u.emu_start(0x08000000|arm,0x08008000,count=5000); assert u.reg_read(sp)==0x2000f000; return list(sai)
    rel=lambda m,*k:bytes([1])+sum(1<<i for i in k).to_bytes(15,'little')+bytes([m]); random.seed(2); ant=bytes(17); n=0
    assert le(envia(rel(1,2)))==[(1,2)]; envia(rel(0)); ant=rel(0)
    for _ in range(1500):
        r=rel(random.choice([0,0,1,2,8,random.randrange(256)]),*random.sample(range(120),random.randrange(6))); s=envia(r); nm=r[16]&~ant[16]; nt=any(r[i]&~ant[i] for i in range(1,16))
        assert s==([rel(0)[:1]+ant[1:16]+bytes([ant[16]|nm]),r] if nm and nt else [r]); n+=len(s)-1; ant=r
    print(nome,'OK:',len(cod),'bytes de codigo, 1500 relatorios,',n,'envios extras')
