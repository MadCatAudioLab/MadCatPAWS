"""python3 monta.py oficial.bin saida.bin   Compila o tap/hold e aplica os ganchos no AE64 Pro V0.0.5.0. Precisa de clang, ld.lld, llvm-objcopy e llvm-nm.
   Outra versao do clang pode gerar outro SHA-256: vale o que passar em testar.py."""
import sys,struct,zlib,hashlib,subprocess,re,os
S,O=sys.argv[1:3]; B=0x80020000; d=bytearray(open(S,'rb').read()); orig=bytes(d)
assert hashlib.sha256(orig).hexdigest()=='c7b14473c088edd1eb48fcf8099a3ac3c3a58b381f6793c8b3b8ba3a85d10785','nao e o oficial V0.0.5.0 do AE64 Pro'
D=os.path.dirname(os.path.abspath(__file__)); T='/tmp/porte'; os.makedirs(T,exist_ok=True)
while len(d)%16: d.append(0)
COD=B+len(d)
SIM=dict(volta_aperta=0x80025738,volta_solta=0x8002583a,solta_fn=0x80026454,volta_modo=0x800261be,caso_mt=0x800264e6,caso_normal=0x800261cc,varredura=0x80026108,volta_valida=0x8002d318,aceita=0x8002d398,volta_cmd=0x8002cea4)
cc=f'clang --target=riscv32 -march=rv32imac -mabi=ilp32 -Os -ffreestanding -fno-builtin -mno-relax -msmall-data-limit=0 -fno-asynchronous-unwind-tables -c'
for f in('taphold.c','ganchos.S'): subprocess.check_call(f'{cc} {D}/{f} -o {T}/{f}.o',shell=True)
open(T+'/l.ld','w').write('SECTIONS{ . = %#x; .text : { *(.text*) *(.rodata*) } /DISCARD/ : { *(.comment*) *(.riscv*) *(.note*) } }'%COD)
subprocess.check_call(f'ld.lld --no-relax -T {T}/l.ld '+' '.join(f'--defsym={k}={v:#x}' for k,v in SIM.items())+f' {T}/taphold.c.o {T}/ganchos.S.o -o {T}/p.elf',shell=True)
subprocess.check_call(f'llvm-objcopy -O binary -j .text {T}/p.elf {T}/p.bin',shell=True); cod=open(T+'/p.bin','rb').read()
sy={l.split()[2]:int(l.split()[0],16) for l in subprocess.check_output(f'llvm-nm {T}/p.elf',shell=True,text=True).split('\n') if len(l.split())==3}
assert not subprocess.check_output(f'llvm-objdump -h {T}/p.elf',shell=True,text=True).count('.bss'),'sobrou variavel em .bss'
d+=cod
while len(d)%8: d.append(0)
def jal(a,alvo,rd):
    x=alvo-a; assert -(1<<20)<=x<1<<20 and x%2==0; x&=0x1fffff
    return struct.pack('<I',(x>>20&1)<<31|(x>>1&0x3ff)<<21|(x>>11&1)<<20|(x>>12&0xff)<<12|rd<<7|0x6f)
NOP=bytes.fromhex('0100'); usados=[]
def troca(a,velho,novo):
    o=a-B; velho=bytes.fromhex(velho); assert d[o:o+len(velho)]==velho,(hex(a),d[o:o+len(velho)].hex()); assert len(novo)==len(velho); d[o:o+len(velho)]=novo; usados.append((o,o+len(novo)))
g=lambda n:sy['g_'+n]
VELHOS=dict(l.split() for l in open(D+'/velhos.txt'))
for a,n,rd,nop in((0x80025732,'aperta',0,1),(0x80025836,'solta',0,0),(0x800279a2,'drena',1,0),(0x800264ec,'mt',1,0),(0x800261ba,'modo',0,0),(0x80027970,'pre',1,0),(0x8002d312,'valida',0,1),(0x8002cea0,'cmd',0,0)):
    troca(a,VELHOS[n],jal(a,g(n),rd)+NOP*nop)
# RAM da fila: 96 bytes logo depois da RAM zerada ao ligar; o laco que zera passa a incluir estes 96
troca(0x80034b78,VELHOS['bss'],struct.pack('<I',(0x490<<20)|(15<<15)|(15<<7)|0x13))
struct.pack_into('<2I',d,12,len(d)-0x1000,zlib.crc32(bytes(d[0x1000:])))
for i in range(0x1000,len(orig)):
    if d[i]!=orig[i]: assert any(a<=i<b for a,b in usados),hex(i)
open(O,'wb').write(d); print('codigo',len(cod),'arquivo',len(orig),'->',len(d),'sha',hashlib.sha256(d).hexdigest(),'crc',hex(zlib.crc32(bytes(d[0x1000:]))),{k:hex(v) for k,v in sy.items() if k.startswith('g_')})
