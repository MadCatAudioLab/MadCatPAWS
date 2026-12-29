"""Aprovado num MK60 de verdade em 29/12/2026. python3 -B reset.py mk60_2.0.9.0_madcatpaws_v17.bin saida.bin   v17 -> v18 do MK60 2.0.9.0: o padrao de fabrica (comando 02 01 e tecla F200) solta tudo no fim.
De fabrica ele troca o mapa e esquece as camadas e as teclas ativas: com a Fn fora do lugar de fabrica, a camada ficava presa ate trocar de perfil ou religar.
Usa as tres rotinas que o fabricante ja chama na troca de perfil (0x080275F0). Sem compilador. Grava tambem saida.bin.mapa.json, para o testar_arm.py."""
import sys,os,struct,zlib,hashlib
B=0x8008000; D=os.path.dirname(os.path.abspath(__file__)); H=lambda *x:struct.pack('<%dH'%len(x),*x)
b=open(sys.argv[1],'rb').read(); assert hashlib.sha256(b).hexdigest()=='c43b371078c77b9a87a2ee6723b5de3620b0ac5f59fa95aaa4695082bd624a7f','nao e a v17'
def salto(a,t,liga):
    d=t-(a+4); s=d>>24&1; i,j=d>>23&1,d>>22&1; return H(0xf000|s<<10|d>>12&0x3ff,(0xd000 if liga else 0x9000)|(i^1^s)<<13|(j^1^s)<<11|d>>1&0x7ff)
def alvo(a): # destino do b.w em a
    h,l=struct.unpack_from('<2H',b,a-B); assert h>>11==0x1e and l&0xd000==0x9000,hex(a); s=h>>10&1; i,j=l>>13&1^1^s,l>>11&1^1^s; d=s<<24|i<<23|j<<22|(h&0x3ff)<<12|(l&0x7ff)<<1; return a+4+(d-(1<<25) if s else d)
A=0x800e470; G=0x800e9e8; salva=alvo(G); c=b''
def p(x): global c; c+=x
def bl(t): p(salto(A+len(c),t,1))
p(H(0xb510)); bl(salva)                     # push {r4,lr}; salva_global, como antes (r0 a r2 intactos)
p(H(0xf244,0x60ee,0xf2c2,0x0000))           # movw/movt r0,#0x200046ee  camadas
p(H(0x2100,0x7141,0xf8a0,0x1003,0x7041))    # movs r1,#0; strb [r0,#5]; strh.w [r0,#3]; strb [r0,#1]
bl(0x80156f8); p(H(0x2001)); bl(0x801572c); bl(0x8015798)  # relatorios na fila; teclas do relatorio (o computador recebe tudo solto); teclas ativas
p(H(0xf249,0x60ec,0xf2c2,0x0000,0x6801,0xf021,0x0120,0x6001,0xbd10))  # 0x200096ec &= ~0x20; pop {r4,pc}
s=bytearray(b); assert len(set(b[A-B:A-B+len(c)]))==1,'o espaco nao esta livre'; s[A-B:A-B+len(c)]=c; s[G-B:G-B+4]=salto(G,A,0)
q=0x801532e-B; assert b[q:q+2]==b'\x11\x21'; s[q]=18   # indice 30: versao 18
struct.pack_into('<I',s,16,zlib.crc32(bytes(s[4096:])))
sys.dont_write_bytecode=True; sys.path.insert(0,D); import json,mapa
json.dump({'E':mapa.E,'R':{},'func':255,'func2':3,'versao':18,'placa':0x150004},open(sys.argv[2]+'.mapa.json','w'))
open(sys.argv[2],'wb').write(s); print(f'salva_global {salva:#x}; codigo {len(c)} bytes em {A:#x}; arquivo {len(b)} -> {len(s)}\nSHA-256 {hashlib.sha256(s).hexdigest()} | CRC {zlib.crc32(bytes(s[4096:])):08x}')
