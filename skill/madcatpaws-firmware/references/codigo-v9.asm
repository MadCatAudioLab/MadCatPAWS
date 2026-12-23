; Codigo do patch MadCatPAWS v9 (MK60 2.0.5.0), desmontado. So o codigo acrescentado; enderecos com ";original" sao do firmware oficial.
; Blocos de RAM: 0x2000cd68 luz (1152 bytes), 0x2000cd18 mouse (80), 0x2000cce8 sticky (48).

;===== LACO_FN (0x8013da4): substitui o laco da camada Fn
  movw r4, #0x7284
  movt r4, #0x2000
  movw r8, #0x45ec
  movt r8, #0x2000
  movs r5, #0
L_8013db6:
  movs r6, #0
  mov sl, r4
L_8013dba:
  ldrb.w r0, [r8, #1]
  ldrb.w r1, [r8, #0xd]
  lsls r0, r0, #3
  add.w r0, r0, r1, lsl #1
  ldrh.w r0, [sl, r0]
  movs r3, #7
  cmp r0, #1
L_8013dd0:
  beq L_8013e0c
  movs r3, #1
  lsrs r1, r0, #0xc
  beq L_8013e0c
  movs r3, #2
  cmp r1, #5
  blo L_8013e0c
  cmp r1, #0xf
  bne L_8013e14
  ubfx r1, r0, #8, #4
  movs r3, #3
  cmp r1, #1
  beq L_8013e0c
  cmp r1, #5
  beq L_8013e0c
  movs r3, #6
  cmp r1, #3
  beq L_8013e0c
  cmp r1, #2
  bne L_8013e14
  ldrb.w r1, [r8]
  movw r2, #0xf205
  add r1, r2
  movs r3, #4
  cmp r1, r0
  it eq
  moveq r3, #5
L_8013e0c:
  mov r1, r6
  mov r2, r5
  bl PINTA
L_8013e14:
  adds r6, #1
  add.w sl, sl, #0x2e
  cmp r6, #0x15
  bne L_8013dba
  adds r5, #1
  addw r4, r4, #0x3c6
  cmp r5, #6
  bne L_8013db6
  b.w 0x8013d7c ;original
  uxtb r1, r6
  uxtb.w r2, fp
  mov r0, r7
  mvn r3, #0xff
L_8013e38:
  bl 0x801c0e4 ;original
L_8013e3c:
  adds r6, #1
  cmp r6, #0x15
  add.w r8, r8, #0x2e
  bne L_8013de4
  b L_8013dd0
  and r1, r0, #0xf00
  sub.w r1, r1, #0x100
  lsrs r1, r1, #8
  cmp r1, #4
  bhi L_8013e3c
  tbb [pc, r1]
  lsrs r5, r0, #0x14
  lsls r5, r3, #0xc
  movs r5, r4
  b L_8013e3c
  nop 
  movs r3, #0xff
  uxtb r1, r6
  uxtb.w r2, fp
  mov r0, r7
  movt r3, #0xff00
  b L_8013e38
  ldrb.w r1, [sb]
  movw r2, #0xf205
  add r1, r2
  cmp r1, r0

;===== PINTA (0x8013e80): pinta uma tecla com a cor do indice; alfa 0 nao pinta
  movw r0, #0xcd68
  movt r0, #0x2000
  ldr.w r3, [r0, r3, lsl #2]
  movw r0, #0xcd28
  movt r0, #0x802
  cmp.w r3, #0x1000000
  it lo
  bxlo lr
  b.w 0x801c0e4 ;original
  b 0x8013e38 ;original
  nop 
  movs r0, #0
  movt r0, #0xffff
  add.w r3, r0, #0x7f00
  uxtb r1, r6
  uxtb.w r2, fp
  mov r0, r7
  b 0x8013e38 ;original

;===== CMD (0x8017b00): entrada do comando 05 06
  movw r0, #0x9970
  movt r0, #0x2000
  ldrb r1, [r0, #6]
  ldrb r2, [r0, #7]
  cmp r1, #0x2d
  it hi
  bxhi lr
  b.w CMD_STICKY
  lsls r0, r0, #4

;===== ZONA (0x8017b18): LED sul, norte ou ambos com o RGB desligado
  cbnz r0, L_8017b28
  movw r0, #0xcd68
  movt r0, #0x2000
  ldrb.w r0, [r0, #0x20]
  bx lr
L_8017b28:
  cmp r0, #3
  it hi
  movhi r0, #3
  bx lr
  str r0, [r2]
  bx lr

;===== ATIVO (0x802e848): ha efeito do perfil rodando?
  movw r1, #0xcd68
  movt r1, #0x2000
  ldr.w r1, [r1, #0x7c]
  ands r0, r1, #0xff
  it eq
  bxeq lr
  ands r0, r1, #0xff00
  it eq
  moveq r0, #1
  beq L_802e870
  movw r0, #0x838
  movt r0, #0x2000
  ldr r0, [r0]
L_802e870:
  cmp r0, #0
  bx lr

;===== CMD_LUZ (0x802e874): comando, indices 0 a 43
  movw r3, #0xcd68
  movt r3, #0x2000
  add.w ip, r3, r1, lsl #2
  cmp r2, #0
  bne L_802e8c8
  cmp r1, #0x1e
  it eq
  bxeq lr
  ldr.w r3, [r0, #2]
  cmp r1, #8
  bne L_802e89a
  uxtb r2, r3
  subs r2, #1
  cmp r2, #2
  bhi L_802e8c8
L_802e89a:
  str.w r3, [ip]
  cmp r1, #0x1d
  beq L_802e8bc
  ldr.w r2, [r0, #0x93c]
  sub.w r3, r1, #9
  cmp r3, #0x16
  ite lo
  orrlo r2, r2, #8
  orrhs r2, r2, #1
  str.w r2, [r0, #0x93c]
  b L_802e8c8
L_802e8bc:
  ldr.w r2, [r0, #0x934]
  orr r2, r2, #8
  str.w r2, [r0, #0x934]
L_802e8c8:
  ldr.w r3, [ip]
  cmp r1, #0x1e
  it eq
  moveq r3, #9
  movw r2, #0x71c
  movt r2, #0x2000
  str.w r3, [r2, #0x12]
  movs r0, #0x4d
  strb r1, [r2, #0x16]
  strb r0, [r2, #0x17]
  bx lr
  movs r0, r0

;===== LIMPA (0x802e8e8): Caps ignora a cor pintada
  movw r1, #0xcd68
  movt r1, #0x2000
  ldrb.w r1, [r1, #0x21]
  cmp r1, #0
  it ne
  bxne lr
  movw r1, #0xa8c8
  movt r1, #0x2000
  mov.w ip, #0
  str.w ip, [r1]
  bx lr

;===== AVISO (0x802e90c): luz do perfil: piscar, ritmo, fade, teclas e 4 cores
  ldr.w r0, [sb]
  tst.w r0, #0x78
  beq L_802e92e
  bic r0, r0, #0x78
  str.w r0, [sb]
  str.w sl, [fp, #0xc]
  movs r1, #1
  str.w r1, [fp, #0x10]
  movs r1, #0
  str.w r1, [fp, #0x14]
L_802e92e:
  push.w {r4, sb, sl, fp}
  movw r5, #0x45ec
  movt r5, #0x2000
  movw r6, #0xcd68
  movt r6, #0x2000
  ldrb r0, [r5]
  cmp r0, #4
  bhs.w L_802eb7c
  add.w r2, r6, r0, lsl #2
  ldr r3, [r2, #0x24]
  ldr.w r8, [r2, #0x34]
  cmp.w r3, #0x1000000
  blo.w L_802e9f0
  movw r1, #0xcd68
  movt r1, #0x2000
  ldr.w r1, [r1, #0x7c]
  tst.w r1, #0xff
  beq L_802e9fa
  ubfx r7, r1, #8, #8
  movs r2, #0x64
  mul r7, r7, r2
  ldr.w r2, [fp, #0xc]
  sub.w r2, sl, r2
  cmp r7, #0
  beq L_802e992
  ldr.w r1, [fp, #0x10]
  cmp r1, #0
  beq.w L_802eb7c
  cmp r2, r7
  bhs L_802e9f0
L_802e992:
  add.w r0, r0, r0, lsl #1
  add.w r6, r6, r0, lsl #2
  adds r6, #0x44
  ldr.w sb, [r4, #0x10]
  lsrs.w lr, r8, #0x18
  it eq
  moveq.w lr, #0xf
  cmp.w lr, #0xff
  it eq
  moveq.w lr, #0
  mov.w ip, #0xa
  mul lr, lr, ip
  cmp r2, lr
  bhs L_802e9ca
  lsls r1, r2, #8
  udiv r8, r1, lr
  b.w L_802eae6
L_802e9ca:
  cmp r7, #0
  beq.w L_802eae2
  subs r1, r7, r2
  bl L_802eb84
  cmp.w r0, r7, lsr #1
  it hi
  lsrhi.w r0, r7, #1
  cmp r1, r0
  bhs.w L_802eae2
  lsls r1, r1, #8
  udiv r8, r1, r0
  b.w L_802eae6
L_802e9f0:
  movs r1, #0
  str.w r1, [fp, #0x10]
  b.w L_802eb7c
L_802e9fa:
  add.w r0, r0, r0, lsl #1
  add.w r6, r6, r0, lsl #2
  adds r6, #0x44
  ldr.w sb, [r4, #0x10]
  and r1, r8, #0x7f
  cmp r1, #0x7f
  beq L_802ea18
  ldr.w r1, [fp, #0x10]
  cmp r1, #0
  beq L_802eada
L_802ea18:
  ldr.w r1, [fp, #0xc]
  sub.w sl, sl, r1
  mov.w ip, #0xa
  ubfx r2, r8, #8, #8
  mul r2, r2, ip
  ubfx r7, r8, #0x10, #8
  mul r7, r7, ip
  add r7, r2
  cmp r7, #0
  beq L_802ead4
  lsrs.w lr, r8, #0x18
  it eq
  moveq.w lr, #0xf
  cmp.w lr, #0xff
  it eq
  moveq.w lr, #0
  mul lr, lr, ip
  cmp lr, r2
  it hi
  movhi lr, r2
  ands ip, r8, #0x7f
  beq L_802ead4
  cmp.w ip, #0x7f
  beq L_802ea80
  mul r0, ip, r7
  add r0, r2
  subs r0, r0, r7
  cmp sl, r0
  blo L_802ea80
  tst.w r8, #0x80
  bne L_802ead4
  sub.w r1, sl, r0
  bl L_802eb84
  b L_802eac6
L_802ea80:
  udiv r0, sl, r7
  mls r1, r0, r7, sl
  cmp r1, r2
  bhs L_802eaa6
  cmp r1, lr
  bhs.w L_802eae2
  cmp r0, #0
  beq L_802ea9e
  movw sb, #0xe6a8
  movt sb, #0x802
L_802ea9e:
  lsls r1, r1, #8
  udiv r8, r1, lr
  b L_802eae6
L_802eaa6:
  movw sb, #0xe6a8
  movt sb, #0x802
  subs r1, r1, r2
  subs r7, r7, r2
  bl L_802eb84
  cmp r0, r7
  it hi
  movhi r0, r7
  cmp r1, r0
  blo L_802eac6
  mov.w r8, #0
  b L_802eaee
L_802eac6:
  cmp r1, r0
  bhs L_802ead4
  subs r1, r0, r1
  lsls r1, r1, #8
  udiv r8, r1, r0
  b L_802eae6
L_802ead4:
  movs r1, #0
  str.w r1, [fp, #0x10]
L_802eada:
  tst.w r8, #0x80
  beq.w L_802eb7c
L_802eae2:
  mov.w r8, #0x100
L_802eae6:
  mul r8, r8, r8
  lsr.w r8, r8, #8
L_802eaee:
  ldr.w fp, [r4, #4]
  ldrd r0, r1, [r6]
  ldr.w sl, [r6, #8]
  bic sl, sl, #0x7c000000
  orrs r0, r1
  orrs.w r0, r0, sl
  beq L_802eb10
  bl L_802eb9e
  cmp.w sl, #0
  bge L_802eb5e
L_802eb10:
  ldrb r0, [r5]
  movw sl, #0xf205
  add sl, r0
  ldrb r6, [r5, #1]
  lsls r6, r6, #3
  adds r6, #6
  movs r4, #4
L_802eb20:
  movw r5, #0x7284
  movt r5, #0x2000
  add r5, r6
  movs r7, #0
L_802eb2c:
  ldrh r0, [r5]
  cmp r0, sl
  bne L_802eb3a
  bl L_802ebbe
  orr r4, r4, #0x100
L_802eb3a:
  adds r5, #0x2e
  adds r7, #1
  movs r1, #0xf
  udiv r0, r7, r1
  mls r0, r0, r1, r7
  cbnz r0, L_802eb4e
  add.w r5, r5, #0x114
L_802eb4e:
  cmp r7, #0x5a
  bne L_802eb2c
  tst.w r4, #0x100
  bne L_802eb5e
  subs r6, #2
  subs r4, #1
  bne L_802eb20
L_802eb5e:
  movw r5, #0xcde8
  movt r5, #0x2000
  movs r4, #3
L_802eb68:
  ldr r3, [r5]
  adds r6, r5, #4
  cmp.w r3, #0x1000000
  blo L_802eb76
  bl L_802eb9e
L_802eb76:
  adds r5, #0x10
  subs r4, #1
  bne L_802eb68
L_802eb7c:
  pop.w {r4, sb, sl, fp}
  b.w 0x8014040 ;original
L_802eb84:
  ldr r0, [r6, #8]
  ubfx r0, r0, #0x1a, #5
  cbnz r0, L_802eb8e
  movs r0, #4
L_802eb8e:
  cmp r0, #0x1f
  it eq
  moveq r0, #0
  mov.w ip, #0x64
  mul r0, r0, ip
  bx lr
L_802eb9e:
  push {r0, lr}
  movs r7, #0
L_802eba2:
  lsrs r1, r7, #5
  ldr.w r1, [r6, r1, lsl #2]
  and r0, r7, #0x1f
  lsrs r1, r0
  lsls r1, r1, #0x1f
  beq L_802ebb6
  bl L_802ebbe
L_802ebb6:
  adds r7, #1
  cmp r7, #0x5a
  bne L_802eba2
  pop {r0, pc}
L_802ebbe:
  push {r3, lr}
  movw r1, #0xcd68
  movt r1, #0x2000
  ldr.w r0, [r1, #0x7c]
  tst.w r0, #0xff
  beq L_802ec3a
  movw r2, #0xce58
  movt r2, #0x2000
  ldr.w r2, [r2, r7, lsl #2]
  tst.w r0, #0x1000000
  beq L_802ebfc
  movw r0, #0x45ec
  movt r0, #0x2000
  ldrb r0, [r0]
  add.w r1, r1, r0, lsl #2
  ldr r1, [r1, #0x24]
  cmp r1, r3
  bne L_802ebfc
  mov r3, r2
  b L_802ec3a
L_802ebfc:
  ubfx r0, r2, #0x10, #8
  ubfx r1, r2, #8, #8
  cmp r1, r0
  it hi
  movhi r0, r1
  uxtb r1, r2
  cmp r1, r0
  it hi
  movhi r0, r1
  add.w r0, r0, r0, lsr #7
  uxtb r1, r3
  mul r1, r1, r0
  lsrs r2, r1, #8
  ubfx r1, r3, #8, #8
  mul r1, r1, r0
  lsrs r1, r1, #8
  orr.w r2, r2, r1, lsl #8
  ubfx r1, r3, #0x10, #8
  mul r1, r1, r0
  lsrs r1, r1, #8
  orr.w r3, r2, r1, lsl #16
L_802ec3a:
  ldr.w r0, [sb, r7, lsl #2]
  ubfx r1, r0, #0x10, #8
  ubfx r2, r3, #0x10, #8
  subs r2, r2, r1
  mul r2, r2, r8
  add.w r1, r1, r2, asr #8
  mov.w ip, #0xff00
  orr.w ip, ip, r1
  ubfx r1, r0, #8, #8
  ubfx r2, r3, #8, #8
  subs r2, r2, r1
  mul r2, r2, r8
  add.w r1, r1, r2, asr #8
  orr.w ip, r1, ip, lsl #8
  uxtb r1, r0
  uxtb r2, r3
  subs r2, r2, r1
  mul r2, r2, r8
  add.w r1, r1, r2, asr #8
  orr.w r1, r1, ip, lsl #8
  str.w r1, [fp, r7, lsl #2]
  pop {r3, pc}
  movs r0, r0

;===== RODA (0x802ec88): segunda copia do motor de efeitos, com estado proprio
  push {r4, r5, r6, lr}
  movw r5, #0x83c
  movt r5, #0x2000
  bl ATIVO
  bne L_802eca0
  movs r0, #0
  str r0, [r5]
  b.w L_802ed4a
L_802eca0:
  bl 0x8015f7c ;original
  mov r6, r0
  movw r4, #0xce18
  movt r4, #0x2000
  ldr r0, [r5]
  cbz r0, L_802ecbc
  ldr r0, [r5, #4]
  cmp r6, r0
  blo.w L_802ed4a
  b L_802ecd6
L_802ecbc:
  movs r0, #1
  str r0, [r5]
  add.w r1, r4, #0x30
  mov.w r2, #0xe8
  movs r0, #0
L_802ecca:
  str r0, [r1], #4
  subs r2, #1
  bne L_802ecca
  movs r0, #0xff
  strb r0, [r4, #4]
L_802ecd6:
  movw r3, #0x9c44
  movt r3, #0x2000
  ldrb r2, [r4, #4]
  movs r0, #0
L_802ece2:
  ldr r1, [r3, r0]
  str r1, [r4, r0]
  adds r0, #4
  cmp r0, #0x30
  bne L_802ece2
  strb r2, [r4, #4]
  movw r0, #0xe810
  movt r0, #0x802
  str r0, [r4]
  sub.w r3, r4, #0xb0
  ldr.w r0, [r3, #0x7c]
  movs r1, #3
  strb r1, [r4, #5]
  uxtb r1, r0
  subs r1, #1
  strb r1, [r4, #6]
  movs r1, #0x50
  strb r1, [r4, #7]
  ubfx r1, r0, #0x10, #8
  strb r1, [r4, #8]
  ubfx r1, r0, #0x19, #1
  strb r1, [r4, #9]
  ubfx r1, r0, #0x18, #1
  eor r1, r1, #1
  uxtb r0, r0
  subs r0, #5
  cmp r0, #2
  it ls
  movls r1, #1
  strb r1, [r4, #0xa]
  mov.w r1, #-1
  str r1, [r4, #0x10]
  bl L_802ed52
  mov r0, r4
  add.w r1, r4, #0x1a8
  bl 0x80233bc ;original
  add r0, r6
  str r0, [r5, #4]
  bl L_802ed52
L_802ed4a:
  pop.w {r4, r5, r6, lr}
  b.w 0x8024cfc ;original
L_802ed52:
  movw r0, #0xa100
  movt r0, #0x2000
  add.w r1, r4, #0x30
  movs r2, #4
L_802ed60:
  ldr r3, [r0]
  ldr.w ip, [r1]
  str ip, [r0], #4
  str r3, [r1], #4
  subs r2, #1
  bne L_802ed60
  bx lr

;===== TINTA (0x802ed74): efeito sobre as cores pintadas
  ldrd r0, fp, [r1, #4]
  ldr.w r8, [r1, #0x10]
  movw ip, #0xcd68
  movt ip, #0x2000
  ldrb.w ip, [ip, #0x21]
  cmp.w ip, #0
  beq L_802ee1c
  push.w {r1, r2, r3, r4, r5, r6, r7, lr}
  movw r1, #0xa2a4
  movt r1, #0x2000
  ldrb r1, [r1, #1]
  lsls r1, r1, #0x1d
  bpl L_802ee18
  movs r7, #0
L_802eda2:
  ldr.w r1, [fp, r7, lsl #2]
  cmp.w r1, #0x1000000
  blo L_802ee0a
  str.w r1, [r8, r7, lsl #2]
  ubfx r4, r1, #0x10, #8
  ubfx r5, r1, #8, #8
  uxtb r6, r1
  mov r3, r4
  cmp r5, r3
  it hi
  movhi r3, r5
  cmp r6, r3
  it hi
  movhi r3, r6
  ldr.w r1, [r0, r7, lsl #2]
  ubfx ip, r1, #0x10, #8
  ubfx r2, r1, #8, #8
  cmp r2, ip
  it hi
  movhi ip, r2
  uxtb r2, r1
  cmp r2, ip
  it hi
  movhi ip, r2
  movs r1, #0
  cbz r3, L_802ee06
  mul r4, r4, ip
  udiv r4, r4, r3
  mul r5, r5, ip
  udiv r5, r5, r3
  mul r6, r6, ip
  udiv r6, r6, r3
  orr.w r1, r6, r5, lsl #8
  orr.w r1, r1, r4, lsl #16
L_802ee06:
  str.w r1, [r0, r7, lsl #2]
L_802ee0a:
  adds r7, #1
  cmp r7, #0x5a
  bne L_802eda2
  movw fp, #0xe6a8
  movt fp, #0x802
L_802ee18:
  pop.w {r1, r2, r3, r4, r5, r6, r7, lr}
L_802ee1c:
  b.w 0x8024d4a ;original

;===== CMD_MOUSE (0x802efc0): comando, indice 44; o resto segue para CMD_LUZ
  cmp r1, #0x2c
  beq L_802efc8
  b.w CMD_LUZ
L_802efc8:
  movw ip, #0xcd18
  movt ip, #0x2000
  cbnz r2, L_802f002
  ldr.w r3, [r0, #2]
  uxth r2, r3
  subs r2, #0xa
  movw r1, #0x2706
  cmp r2, r1
  bhi L_802f002
  ubfx r2, r3, #0x10, #8
  subs r2, #1
  cmp r2, #0x63
  bhi L_802f002
  lsrs r2, r3, #0x18
  cmp r2, #2
  bhi L_802f002
  str.w r3, [ip]
  ldr.w r2, [r0, #0x93c]
  orr r2, r2, #8
  str.w r2, [r0, #0x93c]
L_802f002:
  ldr.w r3, [ip]
  movw r2, #0x71c
  movt r2, #0x2000
  str.w r3, [r2, #0x12]
  movs r1, #0x2c
  movs r0, #0x4d
  strb r1, [r2, #0x16]
  strb r0, [r2, #0x17]
  bx lr

;===== VARRE (0x802f01c): refaz o sinal de tecla de mouse segura
  movw r1, #0x996c
  movt r1, #0x2000
  ldr r0, [r1]
  bic r0, r0, #0x100
  str r0, [r1]
  b.w 0x8018dfc ;original

;===== APERTA_MOUSE (0x802f030): inicio do movimento
  push {r0, r4, r5, lr}
  ubfx r4, r0, #8, #4
  subs r4, #6
  cmp r4, #6
  bhs L_802f058
  bl 0x8015f7c ;original
  movw r5, #0xcd1c
  movt r5, #0x2000
  add.w r4, r4, r4, lsl #1
  add.w r5, r5, r4, lsl #2
  movs r4, #0
  str r0, [r5]
  str r4, [r5, #4]
  str r0, [r5, #8]
L_802f058:
  pop.w {r0, r4, r5, lr}
  b.w 0x8028fdc ;original

;===== SEGURA_MOUSE (0x802f060): passo por tempo, com sobra guardada
  push.w {r4, r5, r6, r7, r8, lr}
  mov r7, r4
  movw r1, #0x996c
  movt r1, #0x2000
  ldr r2, [r1]
  orr r2, r2, #0x100
  str r2, [r1]
  movw r6, #0x848
  movt r6, #0x2000
  ubfx r4, r0, #8, #4
  subs r4, #6
  cmp r4, #6
  blo L_802f0a4
  adds r4, #5
  cmp r4, #5
  bhs.w L_802f190
  movs r1, #1
  lsls r1, r4
  ldrb.w r2, [r6, #0x48]
  tst r2, r1
  bne.w L_802f190
  bl 0x8028fdc ;original
  b L_802f190
L_802f0a4:
  bl 0x8015f7c ;original
  movw r5, #0xcd1c
  movt r5, #0x2000
  add.w r1, r4, r4, lsl #1
  add.w r5, r5, r1, lsl #2
  ldr r1, [r5]
  subs r1, r0, r1
  cmp r1, #4
  blo L_802f190
  cmp r1, #0x32
  it hi
  movhi r1, #4
  str r0, [r5]
  movw r2, #0xcd18
  movt r2, #0x2000
  ldr r2, [r2]
  uxth r3, r2
  cmp r4, #4
  it hs
  ubfxhs r3, r2, #0x10, #8
  mul r1, r1, r3
  mov.w r3, #0x100
  lsrs r2, r2, #0x18
  beq L_802f13a
  cmp r2, #1
  bne L_802f112
  movw r0, #0x4638
  movt r0, #0x2000
  movs r2, #0xd2
  mla r0, sl, r2, r0
  add.w r2, r7, r7, lsl #2
  add.w r0, r0, r2, lsl #1
  ldrh r0, [r0, #2]
  cbz r0, L_802f13a
  ldrh.w r2, [fp, #0x1a]
  lsls r2, r2, #8
  udiv r3, r2, r0
  b L_802f12a
L_802f112:
  ldr r2, [r5, #8]
  subs r0, r0, r2
  movw r2, #0x2bc
  cmp r0, r2
  bhs L_802f13a
  movs r3, #0xd8
  mul r0, r0, r3
  udiv r3, r0, r2
  adds r3, #0x28
L_802f12a:
  cmp r3, #0x1a
  it lo
  movlo r3, #0x1a
  cmp.w r3, #0x100
  it hi
  movhi.w r3, #0x100
L_802f13a:
  mul r1, r1, r3
  ldr r2, [r5, #4]
  add r1, r2
  movw r3, #0xe800
  movt r3, #3
  udiv r0, r1, r3
  mls r1, r0, r3, r1
  str r1, [r5, #4]
  cbz r0, L_802f190
  movs r1, #0x25
  lsrs r1, r4
  lsls r1, r1, #0x1f
  it ne
  rsbne r0, r0, #0
  lsrs r4, r4, #1
  add r4, r6
  ldrsb.w r1, [r4, #0x49]
  add r0, r1
  cmp r0, #0x7f
  it gt
  movgt r0, #0x7f
  cmn.w r0, #0x7f
  it lt
  mvnlt r0, #0x7e
  strb.w r0, [r4, #0x49]
  movs r0, #4
  strb.w r0, [r6, #0x47]
  ldrb.w r0, [r6, #0x28]
  orr r0, r0, #0x10
  strb.w r0, [r6, #0x28]
L_802f190:
  pop.w {r4, r5, r6, r7, r8, pc}

;===== SOLTA_MOUSE (0x802f194): solta so o botao desta tecla
  ldrb.w r1, [fp]
  and r1, r1, #0xfd
  strb.w r1, [fp]
  ubfx r1, r0, #8, #4
  subs r1, #1
  cmp r1, #5
  it hs
  bxhs lr
  movs r3, #1
  lsls r3, r1
  movw r2, #0x848
  movt r2, #0x2000
  ldrb.w r1, [r2, #0x48]
  tst r1, r3
  it eq
  bxeq lr
  bics r1, r3
  strb.w r1, [r2, #0x48]
  movs r1, #4
  strb.w r1, [r2, #0x47]
  ldrb.w r1, [r2, #0x28]
  orr r1, r1, #0x10
  strb.w r1, [r2, #0x28]
  bx lr

;===== ENVIA (0x802f1dc): zera X, Y e roda depois de enviar
  push {r4, lr}
  bl 0x80198dc ;original
  movs r0, #0
  strb.w r0, [r4, #0x49]
  strb.w r0, [r4, #0x4a]
  strb.w r0, [r4, #0x4b]
  pop {r4, pc}
  movs r0, r0
  movs r0, r0
  movs r0, r0

;===== CMD_STICKY (0x802f598): comando, indice 45; o resto segue para CMD_MOUSE
  cmp r1, #0x2d
  beq L_802f5a0
  b.w CMD_MOUSE
L_802f5a0:
  movw ip, #0xcce8
  movt ip, #0x2000
  cbnz r2, L_802f5ce
  ldr.w r3, [r0, #2]
  uxth r2, r3
  subs r2, #0x64
  movw r1, #0x1324
  cmp r2, r1
  bhi L_802f5ce
  lsrs r2, r3, #0x18
  bne L_802f5ce
  str.w r3, [ip]
  ldr.w r2, [r0, #0x93c]
  orr r2, r2, #1
  str.w r2, [r0, #0x93c]
L_802f5ce:
  ldr.w r3, [ip]
  movw r2, #0x71c
  movt r2, #0x2000
  str.w r3, [r2, #0x12]
  movs r1, #0x2d
  movs r0, #0x4d
  strb r1, [r2, #0x16]
  strb r0, [r2, #0x17]
  bx lr

;===== OUTRA (0x802f5e8): qualquer aperto encerra o sticky
  push.w {r4, r5, r6, r7, r8, sb, sl, lr}
  cmp r0, #4
  blo L_802f614
  lsrs r2, r0, #0xc
  bne L_802f5fc
  uxtb r2, r0
  lsrs r2, r2, #3
  cmp r2, #0x1c
  beq L_802f614
L_802f5fc:
  movw r3, #0xcce8
  movt r3, #0x2000
  movs r2, #0
  strb r2, [r3, #4]
  ldrb r2, [r3, #5]
  cbz r2, L_802f614
  ldrb r2, [r3, #6]
  cbnz r2, L_802f614
  movs r2, #1
  strb r2, [r3, #6]
L_802f614:
  b.w 0x80170bc ;original

;===== ARMA (0x802f618): modificador apertado: arma
  lsrs r2, r0, #0xc
  bne L_802f65a
  uxtb r2, r0
  subs r2, #0xe0
  cmp r2, #8
  bhs L_802f65a
  push {r0, r1, r4, r5, r6, lr}
  movw r4, #0xcce8
  movt r4, #0x2000
  movs r5, #1
  lsls r5, r2
  mov r6, r2
  ldrb r3, [r4, #2]
  ldrb r2, [r4, #5]
  bics r3, r2
  tst r3, r5
  beq L_802f656
  add.w r3, r4, r6
  strb.w r1, [r3, #0x28]
  bl 0x8015f7c ;original
  add.w r3, r4, r6, lsl #2
  str r0, [r3, #8]
  ldrb r3, [r4, #4]
  orrs r3, r5
  strb r3, [r4, #4]
L_802f656:
  pop.w {r0, r1, r4, r5, r6, lr}
L_802f65a:
  b.w 0x80170b8 ;original
  movs r0, r0

;===== SOLTA (0x802f660): toque curto: poe copia do modificador, dono 0xFD
  lsrs r2, r0, #0xc
  bne L_802f6bc
  uxtb r2, r0
  subs r2, #0xe0
  cmp r2, #8
  bhs L_802f6bc
  push {r0, r1, r4, r5, r6, lr}
  movw r4, #0xcce8
  movt r4, #0x2000
  movs r5, #1
  lsls r5, r2
  mov r6, r2
  ldrb r3, [r4, #4]
  tst r3, r5
  beq L_802f6b8
  add.w r2, r4, r6
  ldrb.w r2, [r2, #0x28]
  cmp r2, r1
  bne L_802f6b8
  bics r3, r5
  strb r3, [r4, #4]
  bl 0x8015f7c ;original
  add.w r3, r4, r6, lsl #2
  ldr r3, [r3, #8]
  subs r0, r0, r3
  ldrh r3, [r4]
  cmp r0, r3
  bhs L_802f6b8
  ldrb r3, [r4, #5]
  orrs r3, r5
  strb r3, [r4, #5]
  movs r3, #0
  strb r3, [r4, #6]
  add.w r0, r6, #0xe0
  movs r1, #0xfd
  bl 0x80170b8 ;original
L_802f6b8:
  pop.w {r0, r1, r4, r5, r6, lr}
L_802f6bc:
  b.w 0x801549c ;original

;===== VOLTA (0x802f6c0): a cada volta: tempo esgotado ou tecla ja enviada
  push {r5, r6, r7, lr}
  movw r5, #0xcce8
  movt r5, #0x2000
  movw r4, #0x5f8
  movt r4, #0x2000
  ldrh r0, [r5, #4]
  cbz r0, L_802f730
  ldr r0, [r4, #8]
  cbnz r0, L_802f6e0
  strh r0, [r5, #4]
  strb r0, [r5, #6]
  b L_802f730
L_802f6e0:
  ldrb r0, [r5, #5]
  cbz r0, L_802f730
  ldrb r0, [r5, #6]
  cmp r0, #1
  bne L_802f6f0
  movs r0, #2
  strb r0, [r5, #6]
  b L_802f730
L_802f6f0:
  bl 0x8015f7c ;original
  mov r7, r0
  movs r6, #0
L_802f6f8:
  ldrb r0, [r5, #5]
  movs r1, #1
  lsls r1, r6
  tst r0, r1
  beq L_802f724
  ldrb r2, [r5, #6]
  cmp r2, #2
  beq L_802f716
  add.w r2, r5, r6, lsl #2
  ldr r2, [r2, #8]
  subs r2, r7, r2
  ldrh r3, [r5]
  cmp r2, r3
  blo L_802f724
L_802f716:
  bics r0, r1
  strb r0, [r5, #5]
  add.w r0, r6, #0xe0
  movs r1, #0xfd
  bl 0x801549c ;original
L_802f724:
  adds r6, #1
  cmp r6, #8
  bne L_802f6f8
  ldrb r0, [r5, #5]
  cbnz r0, L_802f730
  strb r0, [r5, #6]
L_802f730:
  pop {r5, r6, r7, pc}
  movs r0, r0
  movs r0, r0
  movs r0, r0
