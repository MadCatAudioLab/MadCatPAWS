"""python3 -B encurtar.py montado.bin saida.bin   (montado.bin = saida de ../arm/montar_c.py com --fn.) Troca so as duas rotinas do padrao de fabrica do MK60 2.0.9.0 por fabrica.c (244 bytes no lugar de 5868).
Todo o resto fica igual, byte a byte, menos o CRC. Precisa de clang, ld.lld, llvm-objcopy e capstone."""
import sys,os,struct,zlib,hashlib,subprocess,tempfile
from capstone import *
B=0x8008000; D=os.path.dirname(os.path.abspath(__file__)); T=tempfile.mkdtemp(); o=lambda a:a-B
A,FA=0x800e078,0x800e68e; C,FC=0x8014568,0x801563e
V12='6c637ee6ed22dcd85817fcae4dcecf4445f83236d57d4a272c76939398f4bec4'
b=open(sys.argv[1],'rb').read(); assert hashlib.sha256(b).hexdigest()==V12,'nao e a saida esperada do montador'
r=lambda *c:subprocess.check_call(c)
open(T+'/e.S','w').write('.syntax unified\n.thumb\n.section .ent,"ax"\nmov r0,r8\nbl fab\npop.w {r4,r5,r6,r7,r8,r9,r10,pc}\n')
al=['--target=thumbv7em-none-eabi','-mcpu=cortex-m4']
r('clang',*al,'-mfloat-abi=soft','-Oz','-ffreestanding','-fno-builtin','-fno-asynchronous-unwind-tables','-fno-unwind-tables','-c',D+'/fabrica.c','-o',T+'/c.o'); r('clang',*al,'-c',T+'/e.S','-o',T+'/e.o')
open(T+'/l','w').write(f'SECTIONS{{ .t {A:#x} : {{ *(.ent) *(.text*) *(.rodata*) }} /DISCARD/ : {{ *(.ARM*) *(.comment) }} }}'); r('ld.lld','-e',hex(A),'-T',T+'/l',T+'/e.o',T+'/c.o','-o',T+'/p'); r('llvm-objcopy','-O','binary',T+'/p',T+'/b')
n=open(T+'/b','rb').read(); assert len(n)<FA-A
md=Cs(CS_ARCH_ARM,CS_MODE_THUMB|CS_MODE_MCLASS); p=0x1000; fora=set()
while p<len(b)-1:
    i=next(md.disasm(b[p:p+4],B+p),None)
    if not i: p+=2; continue
    if '#' in i.op_str and (i.mnemonic[0]=='b' or i.mnemonic in('cbz','cbnz')):
        x=int(i.op_str.split('#')[-1],0)
        if any(z<=x<y for z,y in((A,FA),(C,FC))) and not any(z<=i.address<y for z,y in((A,FA),(C,FC))): fora.add((i.address,x))
    p+=i.size
assert fora=={(0x800e04e,A),(0x800e05c,A)},[(hex(x),hex(y)) for x,y in fora]   # so a propria rotina entra aqui
assert not any(v&1 and (A<=v<FA or C<=v<FC) for q in range(0x1000,len(b)-3) for v in struct.unpack_from('<I',b,q)) ,'ponteiro para dentro do trecho'
s=bytearray(b); s[o(A):o(FA)]=n+b'\xde'*(FA-A-len(n)); s[o(C):o(FC)]=b'\xde'*(FC-C)   # DEDE = instrucao invalida
struct.pack_into('<I',s,16,zlib.crc32(bytes(s[4096:]))); assert len(s)==len(b)
for i in range(len(b)): assert s[i]==b[i] or 16<=i<20 or o(A)<=i<o(FA) or o(C)<=i<o(FC),hex(i)
open(sys.argv[2],'wb').write(s); l=A+len(n)
print(f'codigo novo {len(n)} bytes | livre {l:#x} a {FA:#x} ({FA-l}) e {C:#x} a {FC:#x} ({FC-C}) = {FA-l+FC-C} bytes, mais {0x28000-len(s)} no fim\nSHA-256 {hashlib.sha256(s).hexdigest()} | CRC {zlib.crc32(bytes(s[4096:])):08x} | {len(s)} bytes')
