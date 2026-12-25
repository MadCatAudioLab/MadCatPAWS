/* MK60 2.0.9.0: entradas a partir do firmware oficial. Cada uma refaz a instrucao que saiu. Os enderecos dos ganchos estao em mapa.py */
.syntax unified
.thumb
.macro F n
.section .text.\n,"ax",%progbits
.globl \n
.thumb_func
\n:
.endm
F cru_aperta
  push.w {r4,r5,r6,r7,r8,r9,r10,r11,lr}
  b.w volta_aperta
F cru_solta
  push.w {r4,r5,r6,r7,r8,r9,r10,r11,lr}
  b.w volta_solta
/* no lugar de "movw r4,#0x671" (PENDENTE); o movt vem logo depois */
F g_drena
  push {r3,lr}
  bl drena
  movw r4,#0x671
  pop {r3,pc}
F g_pre
  push {r3,lr}
  bl pre
  pop.w {r3,lr}
  b.w varredura
/* no lugar de "sub.w r6,ip,#1; cmp r6,#8": ip modo, r1 pacote, r0 resposta */
F g_valida
  cmp.w r12,#3
  bne 1f
  ldrb r6,[r1,#16]
  cmp r6,#0xa5
  bne 1f
  strb.w r12,[r0,#0x14]
  b.w aceita
1: sub.w r6,r12,#1
  cmp r6,#8
  b.w volta_valida
/* no lugar de "it ne; mov r3,r5": Z aceso = camada 0. Fora dela o modo (r3) vira 0, menos na tecla (dados r1, estado r6) que esta no meio do seu tap/hold avancado */
F g_modo
  beq 2f
  cmp r3,#3
  bne 1f
  ldrb.w r12,[r1,#0x29]
  cmp.w r12,#0xa5
  bne 1f
  ldrb.w r12,[r6,#0x3c]
  cmp.w r12,#0
  bne 2f
1: movs r3,#0
2: b.w volta_modo
/* no lugar da chamada do MT. mt() devolve 0, ou 1 + a camada Fn que a varredura tem de soltar (codigo em r7) */
F g_mt
  push {r3,lr}
  bl mt
  subs r0,#1
  pop.w {r3,lr}
  bpl 1f
  bx lr
1: mov r7,r0
  b.w solta_fn
