"""EM TESTE, ainda nao aprovado num teclado: nao entregue sem a pessoa pedir. python3 -B efeito.py mk60_2.0.9.0_madcatpaws_v12.bin saida.bin   v12 (ou v14) -> v16 do MK60 2.0.9.0: toca padroes salvos no teclado, escolhe a ordem da luz de indicacao e o que o atalho OnOff faz (efeito.c e indica.c).
O resto fica igual a v12, byte a byte. Precisa de clang, ld.lld, llvm-objcopy, llvm-nm e keystone-engine."""
import sys,os,struct,zlib,hashlib,subprocess,tempfile
from keystone import *
B=0x8008000; D=os.path.dirname(os.path.abspath(__file__)); T=tempfile.mkdtemp(); ALVO,FIM=0x8014568,0x801563e
b=open(sys.argv[1],'rb').read()
if hashlib.sha256(b).hexdigest()=='59879e1a975f3af000a4eca60eefab4f817c32750029cce34a01ed5cd5de658d': # a v14 volta a ser a v12 antes
  x=bytearray(b); k=Ks(KS_ARCH_ARM,KS_MODE_THUMB); x[ALVO-B:FIM-B]=b'\xde'*(FIM-ALVO)
  for a,i in((0x802730a,'bl #0x80140a4'),(0x8018480,'b.w #0x802f56c')): x[a-B:a-B+4]=bytes(k.asm(i,a)[0])
  x[0x800eecc-B:0x800eed0-B]=bytes(k.asm('mov.w r1,#0x4000',0)[0]); struct.pack_into('<I',x,16,zlib.crc32(bytes(x[4096:]))); b=bytes(x)
assert hashlib.sha256(b).hexdigest()=='55f58ce17bf8abc97e8ddd6a0d9351bb05dab4408ec820bfd870b2d5378f9ec8','nao e a v12'
r=lambda *c:subprocess.check_call(c)
r('clang','--target=thumbv7em-none-eabi','-mcpu=cortex-m4','-mfloat-abi=soft','-O2','-DFN_MODOS','-ffreestanding','-fno-builtin','-fno-unroll-loops','-fno-asynchronous-unwind-tables','-fno-unwind-tables','-Wall','-Wno-incompatible-library-redeclaration','-c',D+'/efeito.c','-o',T+'/c.o')
open(T+'/l','w').write(f'SECTIONS{{ .t {ALVO:#x} : {{ *(.text*) *(.rodata*) }} /DISCARD/ : {{ *(.ARM*) *(.comment) }} }}'); r('ld.lld','-e',hex(ALVO),'-T',T+'/l',T+'/c.o','-o',T+'/p'); r('llvm-objcopy','-O','binary',T+'/p',T+'/b')
sy={l.split()[2]:int(l.split()[0],16)&~1 for l in subprocess.check_output(['llvm-nm',T+'/p'],text=True).splitlines() if len(l.split())==3}; n=open(T+'/b','rb').read(); assert len(n)<=FIM-ALVO
ks=Ks(KS_ARCH_ARM,KS_MODE_THUMB); asm=lambda t,a:bytes(ks.asm(t,a)[0]); s=bytearray(b); mudou=[]
def poe(a,novo,velho): p=a-B; assert len(novo)==len(velho) and b[p:p+len(velho)]==velho,(hex(a),b[p:p+len(velho)].hex(),velho.hex()); s[p:p+len(novo)]=novo; mudou.append((p,p+len(novo)))
poe(ALVO,n,b'\xde'*len(n))
for a,op,velho,novo in((0x802730a,'bl',0x80140a4,'efeito_roda'),(0x8018480,'b.w',0x802f56c,'efeito_cmd'),(0x8014302,'bl',0x802f248,'indica')): poe(a,asm(f'{op} #{sy[novo]:#x}',a),asm(f'{op} #{velho:#x}',a))
poe(0x8013f00,asm(f'b.w #{sy["atalho_luz"]:#x}',0x8013f00),asm('movw r0,#0x9acc',0)) # atalho OnOff do teclado
poe(0x800eecc,asm('mov.w r1,#0x2000',0),asm('mov.w r1,#0x4000',0))
struct.pack_into('<I',s,16,zlib.crc32(bytes(s[4096:]))); mudou.append((16,20))
for i in range(len(b)): assert s[i]==b[i] or any(x<=i<y for x,y in mudou),hex(i)
open(sys.argv[2],'wb').write(s); print(f'codigo novo {len(n)} bytes; livres 1314 + {FIM-ALVO-len(n)} + {0x28000-len(s)} = {1314+FIM-ALVO-len(n)+0x28000-len(s)}\nSHA-256 {hashlib.sha256(s).hexdigest()} | CRC {zlib.crc32(bytes(s[4096:])):08x} | {len(s)} bytes'); print({k:hex(v) for k,v in sy.items()})
