/* Entradas a partir do firmware oficial, ARM Thumb. Registradores fixos: portar_arm.py confere as instrucoes em volta antes de usar cada uma. As que mudam de registrador sao montadas por ele. */
.syntax unified
.thumb
.section .text.g,"ax",%progbits
.macro F n
.globl \n
.thumb_func
\n:
.endm
F cru_aperta
  push.w {r4,r5,r6,r7,r8,r9,r10,lr}
  b.w s_volta_aperta
F cru_solta
  push.w {r4,r5,r6,r7,r8,r9,r10,r11,lr}
  b.w s_volta_solta
/* no lugar de "movw r4,#PENDENTE": o movt vem logo depois */
F g_drena
  push {r3,lr}
  bl drena
  movw r4,#:lower16:s_PENDENTE
  pop {r3,pc}
F g_pre
  push {r3,lr}
  bl pre
  pop.w {r3,lr}
  b.w s_varredura
/* no lugar de "sub.w r6,ip,#1; cmp r6,#6": ip modo, r1 pacote, r0 resposta */
F g_valida
  cmp.w r12,#3
  bne 1f
  ldrb r6,[r1,#16]
  cmp r6,#0xa5
  bne 1f
  strb.w r12,[r0,#0x14]
  b.w s_aceita
1: sub.w r6,r12,#1
  cmp r6,#6
  b.w s_volta_valida
/* soltar tecla de mouse: r0 codigo, r1 estado; a varredura ainda usa r3 */
F g_mouse_solta
  push {r3,lr}
  bl mouse_solta
  pop {r3,pc}
/* fim da pintura; r7 = agora */
F g_perfil
  push {r3,lr}
  mov r0,r7
  bl luz_perfil
  pop.w {r3,lr}
  b.w s_fim_pintura
