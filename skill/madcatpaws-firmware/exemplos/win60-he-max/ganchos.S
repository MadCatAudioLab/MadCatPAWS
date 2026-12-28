#define MEIA 2    /* andando: um quarto da faixa */
#define SP 4      /* peso perto do centro da faixa: 1/16 */
#define SG 3      /* e longe: 1/8 */
#define CEDO 2   /* menos que isso so se a tecla vem descendo: a partir da leitura CEDO+1 */
#define REPC 4   /* leituras seguidas para uma tecla solta comecar a andar */
.globl g_calma,g_fil,g_int,g_cur,g_linha,g_antes,g_tecla,g_fim,g_cmd,g_mouse,g_pixel,g_quadro,g_acesa,g_rtn,g_rep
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
1: addi t1,a1,-61 /* 61 e 62 */
  sltiu t1,t1,2
  beqz t1,2f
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
/* 0x1490c, no lugar de "lw a5,0x18(sp); lw a4,0x18(sp)": comeco de cada fileira da varredura. Fileira sem nada em uso e sem nada pendente no firmware: pula as 21 teclas */
.section .text.g_linha,"ax",@progbits
g_linha: lw a5,0x18(sp)
  li a3,0x20007640+446
  lbu a3,0(a3)
  srl a3,a3,a5
  andi a3,a3,1
  bnez a3,1f
  lbu a3,-0x6aa(gp)
  slli a4,a5,2
  li a2,0x20005160
  add a4,a4,a2
  lw a2,0(a4)
  or a3,a3,a2
  lw a2,0x174(a4)
  or a3,a3,a2
  bnez a3,1f
  li a3,1
  sb a3,-0x6ab(gp)
  tail of_15650
1: mv a4,a5
  tail of_14910
/* ==== sensor ====
   De fabrica: duas medias de 1/8 em serie e um salto quando a leitura foge 30 contagens. Atrasa e anda aos degraus.
   Aqui: a leitura filtrada fica a no maximo uma faixa da crua. A faixa e o ruido daquela tecla (4,5 vezes o desvio medio, medido com ela em repouso), com o salto de fabrica como teto; dentro dela, media.
   Sair da faixa exige confirmacao, para um pico do sensor nao virar toque: 4 leituras seguidas com a tecla solta, 2 com ela em uso, 3 num salto grande. Enquanto ela anda, toda leitura vale e a faixa cai a um quarto.
   0x137aa: a1 = leitura crua, a5 = 0x200037a6 + 2k (repouso), -0x7e2(a5) = filtrada x8, t4 + a5 = o ruido, na posicao que era da primeira media. Volta em 0x13802 com a3 = filtrada x8 */
.section .text.g_fil,"ax",@progbits
g_fil: lhu a3,-0x7e2(a5)
  add t5,a5,t4
  slli t6,a1,3
  lhu a4,0(t5)
  sub t6,t6,a3
  srai s1,t6,31
  xor t6,t6,s1
  lhu a6,0(a5)
  sub t6,t6,s1        /* quanto fugiu, x8 */
  addi a6,a6,-24
  bltu a1,a6,1f       /* fora do repouso: nao mede ruido */
  sltiu a6,t6,256
  beqz a6,1f
  srli a6,a4,6
  andi a6,a6,255       /* o ruido usa 14 bits; os 2 de cima sao a espera */
  sub a4,a4,a6
  add a4,a4,t6
  sh a4,0(t5)
1: slli a4,a4,18
  srli a4,a4,18
  srli a6,a4,4
  srli a4,a4,7
  add a4,a4,a6
  addi a4,a4,4
  li a6,240
  bltu a4,a6,2f
  mv a4,a6
2: lhu a6,0(t5)
  srli t4,a6,14
  beqz t4,1f
  slli t4,t4,1        /* 1 desce = 2, 2 sobe = 4 */
  add t4,t4,s1        /* s1: -1 desce, 0 sobe */
  addi t4,t4,-1
  beqz t4,0f          /* ja andava para baixo */
  addi t4,t4,-3
  bnez t4,1f
0: srli a4,a4,MEIA    /* tecla andando para esse lado: faixa menor, segue mais de perto */
1: bgeu a4,t6,3f
  /* fugiu da faixa. Uma leitura so nao basta. Solta: vale na REPC-esima seguida. Em uso: vale na segunda seguida para o mesmo lado; enquanto a tecla anda, todas valem, sem atraso */
  lhu t4,0(a5)
  slli t4,t4,3
  sub t4,t4,a3
  slti t4,t4,64       /* filtrada a menos de 8 contagens do repouso */
  srli s1,a6,14
  beqz t4,5f
  li t4,REPC-1
  bgeu s1,t4,6f
  /* toque de verdade segue descendo: na terceira leitura a fuga e ao menos o triplo da primeira. Um pico falso salta e fica ou volta: esse espera as REPC.
     O tamanho da primeira fuga mora em 4 bits livres de aux (0x200076be + tecla), em meias oitavas: o triplo da ao menos 3 degraus. 0 = nao vale */
  li s7,0
  slli t4,a1,3
  bgeu t4,a3,23f
  li s7,1
  mv t4,t6
21: sltiu s2,t4,64
  bnez s2,22f
  srli t4,t4,1
  addi s7,s7,2
  j 21b
22: sltiu t4,t4,46
  xori t4,t4,1
  add s7,s7,t4
  li t4,15
  bltu s7,t4,23f
  mv s7,t4
23: lui s8,%hi(0x200076be)
  add s8,s8,s4
  lbu s2,%lo(0x200076be)(s8)
  beqz s1,22f
  li t4,CEDO
  bltu s1,t4,24f
  srli s2,s2,4
  beqz s2,24f
  addi s2,s2,3
  bgeu s7,s2,6f
  j 24f
22: andi s2,s2,15
  slli s7,s7,4
  or s2,s2,s7
  sb s2,%lo(0x200076be)(s8)
24: li t4,0x4000
  add a6,a6,t4
  j 7f
5: slli t4,a1,3
  sltu t4,a3,t4
  addi t4,t4,1        /* 1 desce (leitura menor), 2 sobe */
  beq s1,t4,8f
  slli a4,a4,1        /* salto grande de uma vez, mais de 2 faixas: tecla nenhuma sai do lugar assim. Pede uma leitura a mais (3) */
  bgeu a4,t6,1f
  addi s1,s1,-3
  beqz s1,1f
  li t4,3
1: slli a6,a6,18
  srli a6,a6,18
  slli t4,t4,14
  or a6,a6,t4
7: sh a6,0(t5)        /* espera: a filtrada nao muda */
  sub t4,t5,a5
  j 9f
6: slli t4,a1,3
  sltu t4,a3,t4
  addi t4,t4,1
  slli a6,a6,18
  srli a6,a6,18
  slli t4,t4,14
  or a6,a6,t4
  sh a6,0(t5)
8: sub t4,t5,a5
  slli s1,a1,3
  sltu s1,s1,a3
  neg s1,s1
  sub a6,t6,a4        /* anda ate a borda da faixa e mais 1/8 */
  addi a4,a4,4
  srli a4,a4,3
  add t6,a4,a6
  xor t6,t6,s1
  sub t6,t6,s1
  add a3,a3,t6
4: tail of_13802
3: srli t4,a6,14
  beqz t4,1f
  slli a6,a6,18
  srli a6,a6,18
  sh a6,0(t5)
1: sub t4,t5,a5
  srli a4,a4,1        /* perto do centro da faixa so ha ruido: pesa pouco. Longe dele a tecla deve estar andando devagar: pesa mais */
  bltu a4,t6,1f
  addi t6,t6,1<<(SP-1)
  srli t6,t6,SP
  j 2f
1: addi t6,t6,1<<(SG-1)
  srli t6,t6,SG
2:
  xor t6,t6,s1
  sub t6,t6,s1
  add a3,a3,t6
9:
  /* tecla em repouso, que ja estava solta, e nada pendente (calibracao, ajuste do repouso): o resto da conta daria o mesmo */
  lhu a6,0(a5)
  srli t6,a3,3
  addi a6,a6,3        /* de 3 abaixo a 3 acima do repouso */
  sub a6,a6,t6
  sltiu a6,a6,7
  beqz a6,4b
  lhu t6,0x4f4(a5)    /* curso */
  lw a6,0x38(sp)
  add a6,a6,s4
  lbu a6,0(a6)        /* estado: os 2 bits de cima ficam ligados para sempre depois do primeiro toque e nao contam */
  andi a6,a6,0x3f
  or t6,t6,a6
  lbu a6,0x5e8(t2)
  andi a6,a6,0x40     /* no meio de um Rapid Trigger */
  or t6,t6,a6
  lbu a6,-0x748(gp)
  or t6,t6,a6
  lw a6,-0x6cc(gp)
  or t6,t6,a6
  bnez t6,4b
  sh a3,-0x7e2(a5)
  tail of_13720
/* 0x134c2, comeco de cada tecla na leitura dos sensores. Tecla parada (solta, sem nada pendente, dentro da faixa): a MESMA conta de g_fil e o mesmo resultado, por um caminho curto que ja segue para a tecla seguinte.
   Qualquer outra coisa nao muda nada aqui e vai pelo caminho de sempre. Livres neste ponto: a1 a3 a4 a6 t5 t6 s1 s2 s7 s8; t4 e s6 voltam ao que eram.
   s2 = leitura crua, s7 = fim da fileira, s8 = estado, t2 = modo, a5 = repouso - 0x300, a0 = 240 (o teto da faixa) enquanto anda; a5, s4 e a0 voltam certos no fim */
.section .text.g_calma,"ax",@progbits
g_calma: lbu a4,-0x6bc(gp)
  lhu a6,-0x6b4(gp)
  or a4,a4,a6
  or a4,a4,t3
  lbu a6,-0x748(gp)
  or a4,a4,a6
  lw a6,-0x6cc(gp)
  or a4,a4,a6
  bnez a4,9f          /* calibrando ou ajustando o repouso */
  lw s2,0x14(sp)
  addi s7,s2,42       /* fim da fileira */
  slli a4,a0,1
  add s2,s2,a4
  addi a5,a5,-0x300
  lw s8,0x38(sp)
  add s8,s8,s4
  li s6,0xffff
  li a0,240
  j 1f
8: addi t2,t2,1       /* tecla resolvida: a seguinte */
  addi s2,s2,2
  addi a5,a5,2
  addi s8,s8,1
  beq s2,s7,8f
1: lhu a1,0(s2)
  beq a1,s6,8b        /* nao ha tecla aqui */
  lhu a3,-0x4e2(a5)   /* filtrada x8 */
  lhu t5,-0x5de(a5)   /* ruido; os 2 bits de cima = espera */
  lhu a6,0x300(a5)    /* repouso */
  slli t6,a1,3
  sub t6,t6,a3
  srai s1,t6,31
  srli a4,t5,14
  xor t6,t6,s1
  sub t6,t6,s1
  bnez a4,8f
  addi a4,a6,-24
  bltu a1,a4,2f
  srli a4,t5,6
  add t5,t5,t6
  sub t5,t5,a4
2: srli a4,t5,4
  srli t4,t5,7
  add a4,a4,t4
  addi a4,a4,4
  bltu a4,a0,3f
  mv a4,a0
3: bltu a4,t6,8f      /* saiu da faixa: caminho de sempre, nesta mesma leitura */
  srli a4,a4,1
  bltu a4,t6,4f
  addi t6,t6,1<<(SP-1)
  srli t6,t6,SP
  j 5f
4: addi t6,t6,1<<(SG-1)
  srli t6,t6,SG
5: xor t6,t6,s1
  sub t6,t6,s1
  add a3,a3,t6
  srli t6,a3,3
  addi a6,a6,3        /* de 3 abaixo a 3 acima do repouso */
  sub a6,a6,t6
  sltiu a6,a6,7
  beqz a6,8f
  lhu t6,0x7f4(a5)    /* curso */
  lbu a4,0(s8)        /* estado, sem os 2 bits que ficam do ultimo toque */
  lbu a6,0x5e8(t2)
  andi a4,a4,0x3f
  or t6,t6,a4
  andi a6,a6,0x40
  or t6,t6,a6
  bnez t6,8f
  sh t5,-0x5de(a5)
  sh a3,-0x4e2(a5)
  j 8b
8: lw a4,0x38(sp)
  sub s4,s8,a4
  sub a0,s4,t0
  addi a5,a5,0x300
  li t4,-0x8de
  li s6,1
  beq s2,s7,6f
9: lw a3,0x14(sp)
  slli a4,a0,1
  tail of_134c8
6: tail of_1372e
/* 0x13864: a3 = repouso, a1 = fundo, a4 = filtrada (menor que o repouso). A posicao na curva do switch ganha 3 bits, com reta entre os pontos. Volta em 0x135aa com a3 = curso em micrometros, a1 = curva, t6 = tabela */
.section .text.g_int,"ax",@progbits
g_int: bgeu a1,a4,9f
  sub s1,a3,a4
  sltiu s1,s1,7       /* a3 e o repouso mais 3. A menos de 4 contagens do repouso, esta solta de vez: de fabrica so acima dele, e o Rapid Trigger seguia valendo no toque seguinte */
  bnez s1,8f
  slli t6,a3,3
  lhu s1,-0x7e2(a5)
  sub s1,t6,s1
  slli s1,s1,10
  sub a3,a3,a1
  divu s1,s1,a3
  lui a4,1
  add a4,a4,a5
  lhu a1,-0x702(a4)
  li a4,3
  bne a1,a4,2f
  li t6,0x20007304    /* curva escolhida: 65 pontos */
  lhu a4,128(t6)
  beqz a4,2f
  srli a4,s1,7
  slli a4,a4,1
  add a4,a4,t6
  lhu a3,0(a4)
  lhu a4,2(a4)
  andi s1,s1,127
  sub a4,a4,a3
  mul a4,a4,s1
  addi a4,a4,64
  srli a4,a4,7
  add a3,a3,a4
  addi t6,t6,128-0x7fe
  j 1f
2:
  lw a4,0x2c(sp)
  slli t6,a1,11
  add t6,t6,a4
  srli a4,s1,3
  slli a4,a4,1
  add a4,a4,t6
  lhu a3,0(a4)
  lhu a4,2(a4)
  andi s1,s1,7
  sub a4,a4,a3
  bltz a4,1f          /* ultimo ponto: o seguinte ja e de outra tabela */
  mul a4,a4,s1
  srli a4,a4,3
  add a3,a3,a4
  lhu a4,0x7fe(t6)
  bgeu a4,a3,1f
  mv a3,a4
1: li a4,100
  tail of_135aa
8: tail of_1357a
9: tail of_1387a
/* 0x135a2, no lugar de "add a3,t6; lhu a3,(a3)": tecla solta (a3 = 0) ou no fundo (a3 = 1023 x 2), que nao passam por g_int */
.section .text.g_cur,"ax",@progbits
g_cur: li a4,3
  bne a1,a4,1f
  li a4,0x20007304
  lhu a4,128(a4)
  beqz a4,1f
  li t6,0x20007304+128-0x7fe
  beqz a3,2f
  mv a3,a4
  j 2f
1: add a3,a3,t6
  lhu a3,0(a3)
2: tail of_135a6
/* 0x138c8, no lugar de "addi s7,s7,-0x12b": tecla no meio de um Rapid Trigger. Modo 3 (que o firmware oficial trata como tecla comum) = Rapid Trigger normal: acima do ponto em que uma
   tecla comum soltaria (t5, com a folga de fabrica), a tecla solta e o RT termina; o toque seguinte so aciona no ponto de acionamento. Modo 2 = continuo, como de fabrica.
   a3 = curso, s1 = modo, a4 = estado novo (bit 0 = apertada, ainda 0) */
.section .text.g_rtn,"ax",@progbits
g_rtn: andi t6,s1,0x30
  addi t6,t6,-0x30
  bnez t6,1f
  bgeu a3,t5,1f
  andi s1,s1,-0x41
  sb s1,0x5e8(t2)
  j of_136c2
1: addi s7,s7,-0x12b
  j of_138cc
/* 0x8cfa: o descanso entre uma leitura das teclas e a outra. 8(sp) = a hora do comeco da volta */
.section .text.g_folga,"ax",@progbits
g_folga: lw a1,8(sp)
  tail folga
/* 0x1729e: o relogio do firmware. De fabrica ele le o contador antes do que estava guardado: se as teclas interrompem a luz entre as duas leituras, ele acha que o contador deu a volta e o relogio salta 4 s. Aqui, na ordem certa */
.section .text.g_hora,"ax",@progbits
g_hora: addi a4,gp,-0x694
  lw a2,0(a4)
  lui a5,0x40000
  lhu a3,0x24(a5)
  sub a3,a3,a2
  slli a3,a3,17
  srli a3,a3,17
  add a0,a2,a3
  sw a0,0(a4)
  ret
/* 0x13842: ajuste do repouso com o teclado parado. a3 = leitura filtrada, a5 = tecla. De fabrica, a cada 5 s (gp-0x6cc) o repouso perdia 1 sem olhar a leitura, e a subida (7 x repouso + leitura) / 8 cortava a sobra:
   em 10 s saia da janela de g_calma e todas as teclas voltavam ao caminho comprido. Aqui a subida arredonda e o ajuste de 5 s anda 1 na direcao da leitura */
.section .text.g_rep,"ax",@progbits
g_rep: lhu a1,0(a5)
  bgeu a1,a3,1f
  slli a6,a1,3
  sub a6,a6,a1
  add a1,a6,a3
  addi a1,a1,4
  srli a1,a1,3
1: lw a6,-0x6cc(gp)
  beqz a6,2f
  beq a1,a3,2f
  sltu a6,a1,a3
  slli a6,a6,1
  addi a6,a6,-1
  add a1,a1,a6
2: sh a1,0(a5)
  tail of_13514
