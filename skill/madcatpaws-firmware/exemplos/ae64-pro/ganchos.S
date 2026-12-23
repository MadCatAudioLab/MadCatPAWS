/* Entradas a partir do firmware oficial. .option norvc so onde o tamanho importa */
.option norelax
.globl cru_aperta, cru_solta, g_aperta, g_solta, g_drena, g_mt, g_modo, g_pre, g_valida, g_cmd
/* 0x80025732: li a4,3; bgeu a4,a0,ret; (segue em 0x80025738) */
cru_aperta: li a4,3
  bgeu a4,a0,1f
  tail volta_aperta
1: ret
cru_solta: lui a5,0xfffff
  and a5,a5,a0
  tail volta_solta
g_aperta: tail aperta
g_solta: tail solta
/* no lugar de "lbu a5,0x29d(s0)" */
g_drena: addi sp,sp,-16
  sw ra,12(sp)
  call drena
  mv a5,a0
  lw ra,12(sp)
  addi sp,sp,16
  ret
/* no lugar da chamada do MT dentro da varredura */
g_mt: addi sp,sp,-16
  sw ra,12(sp)
  call mt
  lw ra,12(sp)
  addi sp,sp,16
  bltz a0,1f
  mv a5,a0
  tail solta_fn
1: ret
/* no lugar de "bnez a4,normal; li a3,7": a4 camada ativa, a5 modo, s0 estado, s10 dados */
g_modo: bnez a4,1f
  li a3,7
  j_modo: tail volta_modo
1: li t1,3
  bne a5,t1,2f
  lbu t1,0x29(s10)
  li t2,0xa5
  bne t1,t2,2f
  lbu t1,0x3c(s0)
  beqz t1,2f
  tail caso_mt
2: tail caso_normal
g_pre: addi sp,sp,-16
  sw ra,12(sp)
  call pre
  lw ra,12(sp)
  addi sp,sp,16
  tail varredura
/* no lugar de "li a5,6; bltu a5,a2,grava": a3 modo, a1 pacote */
g_valida: li a5,3
  bne a3,a5,1f
  lbu a5,16(a1)
  xori a5,a5,0xa5
  beqz a5,2f
1: li a5,6
  bltu a5,a2,2f
  tail volta_valida
2: tail aceita
g_cmd: addi sp,sp,-16
  sw ra,12(sp)
  call cmd0506
  lw ra,12(sp)
  addi sp,sp,16
  bnez a0,1f
  addi a5,gp,0x510
  tail volta_cmd
1: ret
