# Patch MadCatPAWS v10 para o MK60 2.0.5.0. Uso: python3 patch205_v10.py v9.bin saida.bin   (parte do .bin da v9)
# v10 = v9 + tap/hold avancado no modo MT (3). So vale na tecla cujos dados trazem a marca 0xA5 no byte 11; sem ela, roda o MT original.
# Dados da tecla (16 bytes, 0x1e a 0x2d): toque(2) segurar(2) tempo(2) toque duplo(2) espera do duplo em ms(2) opcoes(1) 0xA5(1) 0(4)
#   opcoes bit 0: outra tecla apertada no meio conta como segurar. Segurar 0 = o proprio toque. Duplo 0 = sem toque duplo (sem espera).
# Codigos aceitos: comuns, Combine, midia, clique, Fn0-3 (F1xx, so em segurar/duplo), perfil/luz/macro (F2xx a F5xx).
# Estado da tecla (byte 0x3c, hora em 0x38): 0 parada, 1 apertada, 2 segurando, 3 esperando o segundo toque, 5 segundo toque apertado.
import re,struct,zlib,sys,hashlib,keystone
SRC,OUT=sys.argv[1:3]; B=0x08009000
img=bytearray(open(SRC,'rb').read()); orig=bytes(img)
assert hashlib.sha256(orig).hexdigest()=='901f9ce6d2737a0dc631f78b37754a0852338c94cdaed778cf3d1af48daedb47','nao e a v9'
ks=keystone.Ks(keystone.KS_ARCH_ARM,keystone.KS_MODE_THUMB); off=lambda a:a-B+0x1000
def asm(a,s,end):
    b=bytes(ks.asm(s,a)[0]); assert len(b)<=end-a,(hex(a),len(b),end-a); img[off(a):off(a)+len(b)]=b; return a+len(b)
def expect(a,h): assert img[off(a):off(a)+len(h)//2].hex()==h,(hex(a),img[off(a):off(a)+len(h)//2].hex())
# RAM: 80 bytes abaixo dos da v9: [marca, hora do ultimo, inicio(1) quantos(1) pendente(1) 0, 16 x (codigo 2, dono 1, 1=solta)]
Q=0x2000cce8-80
for a in(0x8009000,0x8009228): expect(a,'e8cc0020'); struct.pack_into('<I',img,off(a),Q)
expect(0x802e8d0,'0923'); asm(0x802e8d0,'movs r3,#10',0x802e8d2)
while len(img)%8: img.append(0)
COD=B+len(img)-0x1000; img+=bytes(0x600); LIM=COD+0x600; p=COD; L={}
# mouse "Pela forca" e "Acelerando" (v8) saem, a pedido do Victor (23/12): a rotina vai direto ao constante, o comando 44 recusa os
# outros modos e os 82 bytes deles recebem rotinas da v10. Quem tinha um dos dois salvo passa a andar constante.
expect(0x802efee,'022a'); asm(0x802efee,'cmp r2,#0',0x802eff0)
expect(0x802f0e4,'120e28d0012a12d1'); img[off(0x802f0e4):off(0x802f13a)]=bytes(0x802f13a-0x802f0e4); asm(0x802f0e4,'b.w #0x802f13a',0x802f0e8)
p1,LIM1=0x802f0e8,0x802f13a
def rot(nome,s,velho=False):
    global p,p1
    # o keystone trunca em silencio cbz/desvio curto fora do alcance: tudo vira desvio longo
    s=re.sub(r'\bcb(n?)z (r\d),(\w+)',lambda m:f"cmp {m[2]},#0\n{'bne' if m[1] else 'beq'}.w {m[3]}",s)
    s=re.sub(r'\b(b(?:eq|ne|lo|hs|hi|ls)?) (?=[a-z])',r'\1.w ',s)
    if velho: L[nome]=p1; p1=asm(p1,s,LIM1); return
    p=(p+3)&~3; L[nome]=p; p=asm(p,s,LIM)
RQ=lambda r:f'movw {r},#{Q&0xffff}\nmovt {r},#0x2000\n'
TICK='bl #0x8015f7c\n'
rot('QINI',RQ('r5')+'''ldr r0,[r5]
movw r1,#0x5041
movt r1,#0x5753
cmp r0,r1
beq ok
str r1,[r5]
movs r0,#0
str r0,[r5,#8]
ok: bx lr''',True)
# poe na fila: r0 codigo, r1 dono, r2 0 aperta / 1 solta. Cheia: aplica direto
rot('SRAW','push.w {r4,r5,r6,r7,r8,sb,sl,fp,lr}\nb.w #0x80154a0',True)
rot('ENFILA','push {r4,lr}\n'+RQ('r3')+f'''ldrb r4,[r3,#9]
cmp r4,#16
bhs cheia
orr.w r0,r0,r1,lsl #16
orr.w r0,r0,r2,lsl #24
adds r1,r4,#1
strb r1,[r3,#9]
ldrb r1,[r3,#8]
add r1,r4
and r1,r1,#15
add.w r1,r3,r1,lsl #2
str r0,[r1,#12]
pop {{r4,pc}}
cheia:
pop.w {{r4,lr}}
cbnz r2,solta
b.w #0x802f5e8
solta: b.w #{L['SRAW']}''')
# toda tecla passa por aqui: com fila em andamento, entra atras dela (mantem a ordem)
rot('APERTA',RQ('r3')+f'''ldrb r2,[r3,#9]
cbnz r2,fila
b.w #0x802f5e8
fila: movs r2,#0
b.w #{L['ENFILA']}''')
rot('SOLTA',RQ('r3')+f'''ldrb r2,[r3,#9]
cbnz r2,fila
b.w #{L['SRAW']}
fila: movs r2,#1
b.w #{L['ENFILA']}''')
expect(0x80170b8,'18f096ba'); asm(0x80170b8,f"b.w #{L['APERTA']}",0x80170bc)
expect(0x801549c,'2de9f04f'); asm(0x801549c,f"b.w #{L['SOLTA']}",0x80154a0)
# a cada volta, antes do relatorio: tira um da fila, com 4 ms entre um e outro
rot('DRENA',f'''push {{r4,r5,r6,lr}}
bl #{L['QINI']}
ldrb r0,[r5,#9]
cbz r0,sai
{TICK}ldr r1,[r5,#4]
subs r1,r0,r1
cmp r1,#4
blo sai
str r0,[r5,#4]
ldrb r2,[r5,#8]
add.w r3,r5,r2,lsl #2
ldr r6,[r3,#12]
adds r2,#1
and r2,r2,#15
strb r2,[r5,#8]
ldrb r2,[r5,#9]
subs r2,#1
strb r2,[r5,#9]
uxth r0,r6
ubfx r1,r6,#16,#8
lsrs r6,r6,#24
bne solta
bl #0x802f5e8
b sai
solta: bl #{L['SRAW']}
sai: pop.w {{r4,r5,r6,lr}}
b.w #0x802f6c0''')
expect(0x801be80,'13f01efc'); asm(0x801be80,f"bl #{L['DRENA']}",0x801be84)
# perfil, luz e macro: a rotina original olha o estado da tecla (1 apertou, 0xb soltou). r0 codigo, r2 tecla, r3 estado
rot('FUNCAO','''push {r3,r4,r5,lr}
mov r4,r2
ldrb r5,[r4,#9]
strb r3,[r4,#9]
mov r1,r4
bl #0x8019cc8
strb r5,[r4,#9]
movw r1,#0x996c
movt r1,#0x2000
ldr r0,[r1]
orr r0,r0,#1
str r0,[r1]
pop {r3,r4,r5,pc}''')
rot('ATIVA',f'''lsrs r3,r0,#12
cmp r3,#15
beq esp
b.w #0x80170b8
esp: ubfx r3,r0,#8,#4
cmp r3,#1
beq fn
movs r3,#1
b.w #{L['FUNCAO']}
fn: uxtb r0,r0
cmp r0,#3
bhi nada
movw r1,#0x45f8
movt r1,#0x2000
adds r2,r1,r0
movs r3,#1
strb r3,[r2,#2]
strb r0,[r1,#1]
movw r1,#0x996c
movt r1,#0x2000
ldr r0,[r1]
orr r0,r0,#0x20
str r0,[r1]
nada: bx lr''')
rot('TOQUE',f'''push {{r4,r5,r6,lr}}
mov r4,r0
mov r5,r1
mov r6,r2
lsrs r3,r0,#12
cmp r3,#15
beq esp
movs r2,#0
bl #{L['ENFILA']}
mov r0,r4
mov r1,r5
movs r2,#1
bl #{L['ENFILA']}
pop {{r4,r5,r6,pc}}
esp: ubfx r3,r0,#8,#4
cmp r3,#1
beq fim
movs r3,#1
bl #{L['FUNCAO']}
mov r0,r4
mov r2,r6
movs r3,#11
bl #{L['FUNCAO']}
fim: pop {{r4,r5,r6,pc}}''')
# o tratador do MT: r0 estado da tecla, r1 dados da tecla, r2 dono
rot('MTX',f'''ldrb.w r3,[r1,#0x29]
cmp r3,#0xa5
beq meu
b.w #0x8012f70
meu: push.w {{r3,r4,r5,r6,r7,r8,sb,lr}}
mov r4,r0
mov r5,r1
mov r6,r2
{TICK}mov r7,r0
ldrb.w r8,[r4,#9]
ldrb.w r0,[r4,#0x3c]
ldr r1,[r4,#0x38]
subs r1,r7,r1
cmp r0,#1
beq um
cmp r0,#3
beq tres
cbz r0,zero
cmp.w r8,#0
beq larga
cmp.w r8,#11
bne.w fim
larga: cmp r0,#2
ite eq
ldrheq r0,[r5,#0x20]
ldrhne r0,[r5,#0x24]
cbnz r0,tem
ldrh r0,[r5,#0x1e]
tem: movs r1,#0
strb.w r1,[r4,#0x3c]
lsrs r2,r0,#12
cmp r2,#15
beq esp
mov r1,r6
bl #0x801549c
b fim
esp: ubfx r2,r0,#8,#4
cmp r2,#1
beq fn
mov r2,r4
movs r3,#11
bl #{L['FUNCAO']}
b fim
fn: pop.w {{r3,r4,r5,r6,r7,r8,sb,lr}}
mov r7,r0
b.w #0x80191bc
zero: cmp.w r8,#1
bne fim
comeca: movs r0,#1
marca: strb.w r0,[r4,#0x3c]
str r7,[r4,#0x38]
{RQ('r1')}movs r0,#1
strb r0,[r1,#10]
b fim
um: cmp.w r8,#0
beq soltou
cmp.w r8,#11
beq soltou
ldrh r2,[r5,#0x22]
cmp r1,r2
blo fim
movs r0,#2
strb.w r0,[r4,#0x3c]
ldrh r0,[r5,#0x20]
cbnz r0,vai
ldrh r0,[r5,#0x1e]
vai: mov r1,r6
mov r2,r4
bl #{L['ATIVA']}
b fim
soltou: ldrh r0,[r5,#0x24]
cbz r0,simples
movs r0,#3
b marca
simples: movs r0,#0
strb.w r0,[r4,#0x3c]
ldrh r0,[r5,#0x1e]
mov r1,r6
mov r2,r4
bl #{L['TOQUE']}
b fim
tres: ldrh r2,[r5,#0x26]
cmp.w r8,#1
beq segundo
cmp r1,r2
bhs simples
b fim
segundo: cmp r1,r2
bhs atrasado
movs r0,#5
strb.w r0,[r4,#0x3c]
ldrh r0,[r5,#0x24]
b vai
atrasado: ldrh r0,[r5,#0x1e]
mov r1,r6
mov r2,r4
bl #{L['TOQUE']}
b comeca
fim: ldrb.w r0,[r4,#0x3c]
cbz r0,sai
ldrb r0,[r4]
orr r0,r0,#0x80
strb r0,[r4]
movw r1,#0x996c
movt r1,#0x2000
ldr r0,[r1]
orr r0,r0,#1
str r0,[r1]
sai: pop.w {{r3,r4,r5,r6,r7,r8,sb,pc}}''')
expect(0x8018f5e,'faf707f8'); asm(0x8018f5e,f"bl #{L['MTX']}",0x8018f62)
# com camada Fn ativa o original zera o modo de todas; a tecla que esta no meio do seu MT continua sendo atendida
rot('MODO','''beq fica
cmp r7,#3
bne zera
ldrb.w r7,[r1,#0x29]
cmp r7,#0xa5
bne zera
ldrb.w r7,[fp,#0x3c]
cbz r7,zera
movs r7,#3
b fica
zera: movs r7,#0
fica: uxtb r7,r7
b.w #0x8018eae''')
expect(0x8018ea8,'18bf1746ffb2'); asm(0x8018ea8,f"b.w #{L['MODO']}\nnop",0x8018eae)
# antes da varredura: outra tecla foi apertada com um MT pendente? resolve antes de ela sair
rot('PRE',f'''push.w {{r4,r5,r6,r7,r8,sb,sl,lr}}
bl #{L['QINI']}
ldrb r0,[r5,#10]
cbz r0,volta
movw r6,#0x4b24
movt r6,#0x2000
mov.w r8,#0
movs r4,#126
conta: bl nova
add r8,r0
adds r6,#0x50
subs r4,#1
bne conta
movs r0,#0
strb r0,[r5,#10]
movw r6,#0x4b24
movt r6,#0x2000
movw r7,#0x7284
movt r7,#0x2000
mov.w sb,#1
linha: movs r4,#1
tecla: ldrb r0,[r7,#0x11]
cmp r0,#3
bne prox
ldrb.w r0,[r7,#0x29]
cmp r0,#0xa5
bne prox
ldrb.w sl,[r6,#0x3c]
cmp.w sl,#1
beq pend
cmp.w sl,#3
bne prox
pend: movs r0,#1
strb r0,[r5,#10]
bl nova
cmp r8,r0
beq prox
cmp.w sl,#1
beq um
movs r0,#0
strb.w r0,[r6,#0x3c]
ldrh r0,[r7,#0x1e]
bl arg
bl #{L['TOQUE']}
b prox
um: ldrb.w r0,[r7,#0x28]
lsls r0,r0,#31
beq prox
movs r0,#2
strb.w r0,[r6,#0x3c]
ldrh r0,[r7,#0x20]
cbnz r0,vai
ldrh r0,[r7,#0x1e]
vai: bl arg
bl #{L['ATIVA']}
prox: adds r6,#0x50
adds r7,#0x2e
adds r4,#1
cmp r4,#22
bne tecla
add.w sb,sb,#1
cmp.w sb,#7
bne linha
volta: pop.w {{r4,r5,r6,r7,r8,sb,sl,lr}}
b.w #0x802f01c
arg: mul r1,r4,sb
uxtb r1,r1
mov r2,r6
bx lr
nova: movs r0,#0
ldrb r1,[r6]
tst.w r1,#0x82
beq nao
ldrb r1,[r6,#9]
cmp r1,#1
bne nao
ldrb.w r1,[r6,#0x3c]
cmp r1,#1
beq nao
movs r0,#1
nao: bx lr''')
expect(0x801be5c,'13f0def8'); asm(0x801be5c,f"bl #{L['PRE']}",0x801be60)
# comando que grava a funcao avancada: com a marca, o MT aceita qualquer codigo
rot('VALIDA','''cmp.w ip,#3
bne velho
ldrb r6,[r1,#16]
cmp r6,#0xa5
bne velho
b.w #0x8013490
velho: sub.w r6,ip,#1
cmp r6,#6
b.w #0x80133d6''',True)
expect(0x80133d0,'acf10106062e'); asm(0x80133d0,f"b.w #{L['VALIDA']}\nnop",0x80133d6)
del img[off((p+7)&~7):]; assert len(img)<=0x28000
struct.pack_into('<2I',img,12,len(img)-0x1000,zlib.crc32(bytes(img[0x1000:]))); open(OUT,'wb').write(img)
print({k:hex(v) for k,v in L.items()}); print(len(orig),'->',len(img),'sobram',0x28000-len(img),'sha',hashlib.sha256(img).hexdigest(),'crc',hex(zlib.crc32(bytes(img[0x1000:]))))
