"""python3 monta.py oficial.bin saida.bin   Compila todas as funcoes e aplica os ganchos no AE64 Pro V0.0.5.0. Precisa de clang, ld.lld, llvm-objcopy e llvm-nm.
   Outra versao do clang pode gerar outro SHA-256: vale o que passar em testar.py e testar_luz.py."""
import sys,struct,zlib,hashlib,subprocess,os
S,O=sys.argv[1:3]; B=0x80020000; d=bytearray(open(S,'rb').read()); orig=bytes(d)
assert hashlib.sha256(orig).hexdigest()=='c7b14473c088edd1eb48fcf8099a3ac3c3a58b381f6793c8b3b8ba3a85d10785','nao e o oficial V0.0.5.0 do AE64 Pro'
D=os.path.dirname(os.path.abspath(__file__)); T='/tmp/porte'; os.makedirs(T,exist_ok=True)
while len(d)%16: d.append(0)
COD=B+len(d)
SIM=dict(volta_aperta=0x80025738,volta_solta=0x8002583a,solta_fn=0x80026454,volta_modo=0x800261be,caso_mt=0x800264e6,caso_normal=0x800261cc,varredura=0x80026108,volta_valida=0x8002d318,aceita=0x8002d398)
FONTES=('taphold.c','ajustes.c','sticky.c','mouse.c','luz.c','ganchos.S')
cc='clang --target=riscv32 -march=rv32imac -mabi=ilp32 -Os -ffreestanding -fno-builtin -mno-relax -msmall-data-limit=0 -fno-asynchronous-unwind-tables -Wall -Wno-incompatible-library-redeclaration -c'
for f in FONTES: subprocess.check_call(f'{cc} {D}/{f} -o {T}/{f}.o',shell=True)
open(T+'/l.ld','w').write('SECTIONS{ . = %#x; .text : { *(.text*) *(.rodata*) *(.srodata*) } /DISCARD/ : { *(.comment*) *(.riscv*) *(.note*) } }'%COD)
subprocess.check_call(f'ld.lld --no-relax -e {COD} -T {T}/l.ld '+' '.join(f'--defsym={k}={v:#x}' for k,v in SIM.items())+' '+' '.join(f'{T}/{f}.o' for f in FONTES)+f' -o {T}/p.elf',shell=True)
subprocess.check_call(f'llvm-objcopy -O binary -j .text {T}/p.elf {T}/p.bin',shell=True); cod=open(T+'/p.bin','rb').read()
sy={l.split()[2]:int(l.split()[0],16) for l in subprocess.check_output(f'llvm-nm {T}/p.elf',shell=True,text=True).split('\n') if len(l.split())==3}
h=subprocess.check_output(f'llvm-objdump -h {T}/p.elf',shell=True,text=True); assert not any(x in h for x in('.bss','.data','.sbss','.sdata')),'sobrou variavel fora de alvo.h'
d+=cod
while len(d)%8: d.append(0)
assert len(d)<=0x40000
def jal(a,alvo,rd=1):
    x=alvo-a; assert -(1<<20)<=x<1<<20 and x%2==0; x&=0x1fffff
    return struct.pack('<I',(x>>20&1)<<31|(x>>1&0x3ff)<<21|(x>>11&1)<<20|(x>>12&0xff)<<12|rd<<7|0x6f)
u16=lambda v:struct.pack('<H',v); mv=lambda rd,rs:u16(0x8002|rd<<7|rs<<2); NOP=u16(1); usados=[]
A0,A1,S0,S4=10,11,8,20
VELHOS=dict(l.split() for l in open(D+'/velhos.txt'))
def troca(a,nome,novo):
    o=a-B; velho=bytes.fromhex(VELHOS[nome]) if nome in VELHOS else None
    if velho is None: print('FALTA em velhos.txt:',nome,d[o:o+len(novo)].hex()); velho=bytes(d[o:o+len(novo)])
    assert d[o:o+len(velho)]==velho,(nome,hex(a),d[o:o+len(velho)].hex()); assert len(novo)==len(velho),(nome,len(novo),len(velho)); d[o:o+len(velho)]=novo; usados.append((o,o+len(novo)))
s=lambda n:sy[n]
# tap/hold
troca(0x80025732,'aperta',jal(0x80025732,s('aperta'),0)+NOP); troca(0x80025836,'solta',jal(0x80025836,s('solta'),0))
troca(0x800279a2,'drena',jal(0x800279a2,s('g_drena'))); troca(0x800264ec,'mt',jal(0x800264ec,s('g_mt'))); troca(0x800261ba,'modo',jal(0x800261ba,s('g_modo'),0))
troca(0x80027970,'pre',jal(0x80027970,s('g_pre'))); troca(0x8002d312,'valida',jal(0x8002d312,s('g_valida'),0)+NOP)
# comando 05 06 e memoria
troca(0x8002cea0,'cmd',jal(0x8002cea0,s('cmd0506'),0))
troca(0x8002b778,'le_perfil',jal(0x8002b778,s('carrega_perfil'))); troca(0x8002bac2,'le_global',jal(0x8002bac2,s('carrega_global')))
troca(0x8002b7be,'grava_perfil',jal(0x8002b7be,s('salva_perfil'))); troca(0x8002baee,'grava_global',jal(0x8002baee,s('salva_global')))
# sticky: so as chamadas da varredura
troca(0x800262d2,'tecla_aperta',jal(0x800262d2,s('tecla_aperta'))); troca(0x8002644a,'tecla_solta',jal(0x8002644a,s('tecla_solta')))
# mouse: apertar; segurar (s4 = codigo; segue em 0x8002639a); soltar (a0 = codigo da camada, estado em 0x2c(sp)); enviar
troca(0x80026238,'mouse_aperta',jal(0x80026238,s('mouse_aperta')))
troca(0x8002635c,'mouse_segura',mv(A0,S4)+jal(0x8002635e,s('mouse_segura'))+jal(0x80026362,0x8002639a,0))
troca(0x80026424,'mouse_solta',bytes.fromhex('b255')+jal(0x80026426,s('mouse_solta'))+jal(0x8002642a,0x80026442,0))  # lw a1,0x2c(sp)
troca(0x800267c4,'mouse_envia',jal(0x800267c4,s('mouse_envia')))
# luz: camada Fn, Caps, troca de perfil (s0 = agora), LEDs com o RGB desligado, quadro
troca(0x80034d20,'luz_fn',jal(0x80034d20,s('luz_fn'))+jal(0x80034d24,0x80034db0,0))
troca(0x80034dbc,'luz_caps',jal(0x80034dbc,s('luz_caps'))+jal(0x80034dc0,0x80034dce,0))
troca(0x80034e9e,'luz_perfil',mv(A0,S0)+jal(0x80034ea0,s('luz_perfil'))+jal(0x80034ea4,0x80034f92,0))
troca(0x80034faa,'luz_zona',jal(0x80034faa,s('luz_zona')))
troca(0x8002b4c6,'luz_roda',jal(0x8002b4c6,s('luz_roda')))
# RAM propria: o laco que zera a RAM ao ligar vai ate FIM_RAM (lui a5 + addi a5)
FIM=0x8d9a8; hi=(FIM+0x800)>>12; lo=FIM-(hi<<12)&0xfff
troca(0x80034b74,'bss',struct.pack('<2I',hi<<12|15<<7|0x37,lo<<20|15<<15|15<<7|0x13))
struct.pack_into('<2I',d,12,len(d)-0x1000,zlib.crc32(bytes(d[0x1000:])))
for i in range(0x1000,len(orig)):
    if d[i]!=orig[i]: assert any(a<=i<b for a,b in usados),hex(i)
open(O,'wb').write(d); print('codigo',len(cod),'arquivo',len(orig),'->',len(d),'sha',hashlib.sha256(d).hexdigest(),'crc',hex(zlib.crc32(bytes(d[0x1000:]))))
if '-v' in sys.argv: print({k:hex(v) for k,v in sy.items()})
