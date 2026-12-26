"""python3 -B pares.py mk60_2.0.9.0_madcatpaws_v16.bin saida.bin   v16 -> v17 do MK60 2.0.9.0: (1) SOCD e RS novos (pares.c); (2) a leitura dos sensores deixa de parar na primeira tecla que muda:
registra todas as mudancas na mesma varredura; (3) soltar uma tecla de mover o cursor nao apaga mais os botoes do mouse. Grava tambem saida.bin.mapa.json, para o testar_arm.py. O arquivo nao cresce; as duas rotinas de fabrica (574 bytes em 0x080133A4) ficam livres.
Precisa de clang, ld.lld, llvm-objcopy, llvm-nm e keystone-engine."""
import sys,os,struct,zlib,hashlib,subprocess,tempfile
B=0x8008000; D=os.path.dirname(os.path.abspath(__file__)); T=tempfile.mkdtemp(); A,Z=0x800e16c,0x800e68e; VA,VZ=0x80133a4,0x80135e2
b=open(sys.argv[1],'rb').read(); assert hashlib.sha256(b).hexdigest()=='3e79a7a67e3bd6996d9ae033f3edefd533ba87b12cc9f5aefe7020e9db522f08','nao e a v16'
r=lambda *c:subprocess.check_call(c)
r('clang','--target=thumbv7em-none-eabi','-mcpu=cortex-m4','-mfloat-abi=soft','-O2','-Wall','-ffreestanding','-fno-builtin','-fno-unwind-tables','-fno-asynchronous-unwind-tables','-c',D+'/pares.c','-o',T+'/c.o')
open(T+'/l','w').write(f'SECTIONS{{ .t {A:#x} : {{ *(.text*) *(.rodata*) }} /DISCARD/ : {{ *(.ARM*) *(.comment) }} }} aperta = 0x8017905; solta = 0x80159fd; relogio = 0x80164c5;')
r('ld.lld','-e',hex(A),'-T',T+'/l',T+'/c.o','-o',T+'/p'); r('llvm-objcopy','-O','binary',T+'/p',T+'/b'); n=open(T+'/b','rb').read()
par=next(int(l.split()[0],16)&~1 for l in subprocess.check_output(['llvm-nm',T+'/p'],text=True).splitlines() if l.endswith(' par')); assert len(n)<=Z-A,(len(n),Z-A)
def bl(a,t):
    d=t-(a+4); s=d>>24&1; i,j=d>>23&1,d>>22&1; return struct.pack('<HH',0xf000|s<<10|d>>12&0x3ff,0xd000|(i^1^s)<<13|(j^1^s)<<11|d>>1&0x7ff)
s=bytearray(b); mudou=[(A-B,A-B+len(n)),(VA-B,VZ-B),(16,20)]; assert len(set(b[A-B:Z-B]))==1,'o espaco nao esta livre'; s[A-B:A-B+len(n)]=n; s[VA-B:VZ-B]=b'\xde'*(VZ-VA)
def poe(a,velho,novo): p=a-B; assert b[p:p+len(velho)]==velho,hex(a); s[p:p+len(novo)]=novo; mudou.append((p,p+len(novo)))
poe(0x8019f48,bl(0x8019f48,0x80133a4),bl(0x8019f48,par)); poe(0x801a01c,bl(0x801a01c,0x8013484),bl(0x801a01c,par)) # RS e SOCD, na varredura
poe(0x801532e,b'\x10\x21',b'\x11\x21'); poe(0x801533a,b'\x01\x21',b'\x03\x21') # indice 30: versao 17; segundo byte de funcoes, bit 1 = SOCD e RS novos
# fim da passagem por uma tecla que mudou: em vez de sair da rotina, segue para a proxima. ip e lr sao os que o laco espera (iguais aos de 0x0801B2A4)
from keystone import *
k=Ks(KS_ARCH_ARM,KS_MODE_THUMB); a=0x801c0c8; z=0x801c108
novo=b''
for i in ('movw r3,#0x96ec','movt r3,#0x2000','ldr r0,[r3]','orr r0,r0,#1','str r0,[r3]','ldr.w r2,[r3,#0xaac]','orr r2,r2,#0x200','str.w r2,[r3,#0xaac]','mov r0,r8','bl #0x801847c','ldr r1,[sp,#0x40]','strb.w r4,[r8,#9]','ldrb r0,[r1,r6]','orr r0,r0,#0x80','strb r0,[r1,r6]','ldr.w lr,[sp,#0x20]','movw ip,#0x6dc','movt ip,#0x2000','b.w #0x801bca2'): novo+=bytes(k.asm(i,a+len(novo))[0])
assert len(novo)==z-a,len(novo); assert b[a-B:a-B+4]==bytes(k.asm('movw r3,#0x96ec',0)[0]) and b[z-B-4:z-B]==bytes.fromhex('bde8f08f'); s[a-B:z-B]=novo; mudou.append((a-B,z-B))
# soltar uma tecla de mover o cursor (0x46xx a 0x4Bxx) zerava tambem os botoes do mouse, sem mandar relatorio: com um clique solto na mesma varredura, ele ficava preso. A saida passa para antes do zeramento
velho=k.asm('cmp r2,#5',0)[0]+k.asm('str.w r1,[r3,#0x61]',0)[0]; a=0x8015d38
assert b[a-B:a-B+6]==bytes(velho) and b[a-B+6:a-B+8]==bytes(k.asm('bhi #0x8015dc0',a+6)[0]); poe(a,b[a-B:a-B+8],bytes(k.asm('cmp r2,#5',a)[0]+k.asm('bhi #0x8015dc0',a+2)[0]+k.asm('str.w r1,[r3,#0x61]',a+4)[0]))
struct.pack_into('<I',s,16,zlib.crc32(bytes(s[4096:])))
for i in range(len(b)): assert s[i]==b[i] or any(x<=i<y for x,y in mudou),hex(i)
sys.dont_write_bytecode=True; sys.path.insert(0,D); import json,mapa
json.dump({'E':mapa.E,'R':{},'func':255,'func2':3,'versao':17,'placa':0x150004},open(sys.argv[2]+'.mapa.json','w'))
open(sys.argv[2],'wb').write(s); print(f'codigo {len(n)} de {Z-A} bytes; arquivo {len(b)} -> {len(s)}\nSHA-256 {hashlib.sha256(s).hexdigest()} | CRC {zlib.crc32(bytes(s[4096:])):08x}')
