.globl g_antes,g_tecla,g_fim,g_cmd,g_mouse,g_pixel,g_quadro,g_acesa
/* 0x14892, no lugar de "lui s8,0x20005" */
.section .text.g_antes,"ax",@progbits
g_antes: addi sp,sp,-16
  sw ra,12(sp)
  addi a0,sp,16
  call antes
  lw ra,12(sp)
  addi sp,sp,16
  li s2,0
  lw a4,0x10(sp)
  lui s8,0x20005
  ret
/* 0x14962, no lugar de "beqz s1,0x154f0" */
.section .text.g_tecla,"ax",@progbits
g_tecla: li t1,0x3224 /* s7 = 0x2000441c + tecla: tecla solta e sem nada pendente segue direto */
  add t1,t1,s7
  lbu t1,0(t1)
  or t1,t1,s1
  beqz t1,2f
  mv a0,s4
  mv a1,s3
  mv a2,s1
  mv a3,sp
  call tecla
  bltz a0,1f
  mv s1,a0
  lhu a4,0x1f8(s0)
  beqz s1,2f
  tail of_14966
1: tail of_15638
2: tail of_154f0
/* 0x156a4, no lugar de "lbu a4,0x6f(sp)" */
.section .text.g_fim,"ax",@progbits
g_fim: addi sp,sp,-16
  sw ra,12(sp)
  addi a0,sp,16
  call fim
  mv a4,a0
  lw ra,12(sp)
  addi sp,sp,16
  ret
/* 0xa90e, no lugar de "j 0xce50" */
.section .text.g_cmd,"ax",@progbits
g_cmd: li t1,60
  bne a1,t1,1f
  addi a0,sp,0xc0
  call comando
  tail of_ac34
1: li t1,61
  bne a1,t1,2f
  addi a0,sp,0xc0
  call aovivo
  tail of_ac34
2: tail of_ce50
/* 0x8e48, no lugar de "andi a4,a5,0x20" */
.section .text.g_mouse,"ax",@progbits
g_mouse: call mouse
  lhu a5,4(s3)
  beqz a0,1f
  tail of_8e56
1: tail of_8e8c
/* 0x115d0, no lugar de "add a5,s3; andi a2,a2,0xff; lw a5,0(a5)" : guarda a2, a3 e a4 */
.section .text.g_pixel,"ax",@progbits
g_pixel: addi sp,sp,-16
  sw ra,12(sp)
  sw a4,8(sp)
  sw a3,0(sp)
  andi a2,a2,0xff
  sw a2,4(sp)
  add a0,a5,s3
  call pixel
  mv a5,a0
  lw a2,4(sp)
  lw a4,8(sp)
  lw a3,0(sp)
  lw ra,12(sp)
  addi sp,sp,16
  ret
/* 0x9452, no lugar de "bltu a0,a5,0x915a": a0 = agora (tambem em s1), a5 = hora do proximo quadro */
.section .text.g_quadro,"ax",@progbits
g_quadro: bgeu a0,a5,1f
  call entre_quadros
  tail of_915a
1: tail of_9456
/* 0x9412, no lugar de "andi a4,a5,1": a5 = bandeiras da luz, continua valendo depois */
.section .text.g_acesa,"ax",@progbits
g_acesa: addi sp,sp,-16
  sw ra,12(sp)
  sw a5,8(sp)
  mv a0,a5
  call acesa
  mv a4,a0
  lw a5,8(sp)
  lw ra,12(sp)
  addi sp,sp,16
  ret
