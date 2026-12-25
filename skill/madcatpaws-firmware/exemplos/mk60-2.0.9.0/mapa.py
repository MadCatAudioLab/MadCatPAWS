"""MK60 2.0.9.0: enderecos, ganchos e espaco reaproveitado. Lido por ../arm/montar_c.py. Tudo lido na desmontagem e conferido pelo montador (bytes antigos) e no simulador."""
SHA='ff0b90621f6d8146be51150eb01f91369decd8eced9b61eb74306374a8de42b2'
NOME='MK60 2.0.9.0'; SAIDA='mk60_2.0.9.0_madcatpaws_v10.bin'
RAM=0x2000cac0; RAM_TAM=1760
PILHA=(0x08009000,0x08009228)      # onde esta o topo da pilha
# nomes usados em ganchos.S
SIM=dict(volta_aperta=0x8017908,volta_solta=0x8015a00,varredura=0x801989c,aceita=0x80137f4,volta_valida=0x8013736,volta_modo=0x8019f22,solta_fn=0x801a1f2)
# (endereco, instrucoes que estao la, o que entra). "bl x"/"b.w x": x = funcao nossa ou endereco
GANCHOS=[
 # tap/hold e sticky keys
 (0x8017904,'push.w {r4, r5, r6, r7, r8, sb, sl, fp, lr}',['b.w aperta']),
 (0x80159fc,'push.w {r4, r5, r6, r7, r8, sb, sl, fp, lr}',['b.w solta']),
 (0x801ccf0,'movw r4, #0x671',['bl g_drena']),
 (0x801cccc,'bl #0x801989c',['bl g_pre']),
 (0x8019fe0,'bl #0x80132d0',['bl g_mt']),
 (0x8019f1e,'it ne; mov r3, r5',['b.w g_modo']),
 (0x8013730,'sub.w r6, ip, #1; cmp r6, #8',['b.w g_valida','nop']),
 (0x801a1c4,'bl #0x8017904',['bl tecla_aperta']),
 (0x801a0be,'bl #0x80159fc',['bl tecla_solta']),
 (0x801a0c8,'bl #0x80159fc',['bl tecla_solta']),
 # comando 05 06 e memoria
 (0x8018480,'movw r0, #0x96f0',['b.w cmd0506']),
 (0x800e83c,'bl #0x8027344',['bl carrega_perfil']),(0x800e992,'bl #0x8027344',['bl carrega_perfil']),(0x800effc,'b.w #0x8027468',['b.w salva_perfil']),
 (0x800e01a,'b.w #0x8027344',['b.w carrega_global']),(0x800e954,'bl #0x8027344',['bl carrega_global']),
 (0x800eea6,'b.w #0x8027468',['b.w salva_global']),(0x800e9e8,'b.w #0x8027468',['b.w salva_global']),
 # teclas de mouse
 (0x801a13c,'bl #0x802a08c',['bl mouse_aperta']),
 (0x801a166,'movw r1, #0x47a8; movt r1, #0x2000; movs r2, #0xd2',['mov r0,r7','bl mouse_segura','b.w 0x801a1c8']),
 (0x801a068,'movw r2, #0x96ec; ldrb r0, [r6]; movt r2, #0x2000',['mov r1,r6','bl mouse_solta','b.w 0x801a09c']),
 (0x801a0e8,'movw r2, #0x96ec; ldrb r0, [r6]; movt r2, #0x2000',['mov r1,r6','bl mouse_solta','b.w 0x801a0cc']),
 (0x8019826,'bl #0x801ac70',['bl mouse_envia']),
 # luz: Caps, camada Fn, troca de perfil, LEDs com o RGB desligado, quadro
 (0x801404e,'movw r0, #0xdc44; movt r0, #0x802',['bl luz_caps','b.w 0x8014062']),
 (0x801409c,'movw r4, #0x7004; movw r8, #0x46e0',['bl luz_fn','b.w 0x80141a4']),
 (0x8014300,'lsls r1, r0, #0x1c; bpl #0x8014314; bic r0, r0, #8; add.w r1, r4, #0x1f4',['mov r0,r4','bl luz_perfil','b.w 0x80143ec','nop']),
 (0x801440a,'lsls r1, r0, #0x1c; bmi.w #0x8014304',['b.w 0x8014300','nop']),
 (0x801450c,'ldrb.w r0, [sl, #5]',['bl luz_zona']),
 (0x802730a,'bl #0x8025d88',['bl luz_roda']),
 # Combine
 (0x8019846,'bl #0x801ac70',['bl combine_envia']),
]
# codigo de fabrica que os ganchos deixam sem uso: vira lugar para as funcoes. O montador confere que nada mais salta para ca
LIVRE=[(0x80140a4,0x80141a4),(0x801430c,0x80143ec),(0x8014410,0x8014448),(0x8018484,0x80184b4),(0x801a170,0x801a1ac),(0x801a074,0x801a09c),(0x801a0f4,0x801a118)]
# para o simulador e os testes (testar_arm.py)
E=dict(partida=0x8009218,main=0x8009c0c,laco=0x801cc8c,carrega_tudo=0x802762c,prepara_teclas=0x801cd10,tarefa_salva=0x80274d4,tarefa_luz=0x8027288,prepara_luz=0x8027320,cria_filas=0x80195b8,
 flash_apaga=0x800c1d8,flash_grava=0x800c210,espera=0x800c260,atraso=0x800c12c,printf=0x8027650,puts=0x8027a64,leds=0x800c294,sorteio=0x80093e8,
 F_RELOGIO=0x80164c4,F_MOTOR=0x8024434,F_FILA_USB=0x801ac70,monta=0x8017dcc,envia=0x8019778,aperta=0x8017904,solta=0x80159fc,
 BANDEIRAS=0x200096ec,PRONTO=0x200096ed,SALVAR=0x2000a1a0,EVENTOS=0x2000a198,PENDENTE=0x20000671,QUANTAS=0x20000678,CAMADAS=0x200046ee,PERFIL=0x200046e0,ESTADO=0x20004c94,PASSO_ESTADO=0x48,LINHA_ESTADO=0x5e8,MAPA=0x20007004,
 RX=0x200096f0,TX=0x20000808,REL=0x200046f8,AJUSTES_LUZ=0x20009acc,ESTADO_LUZ=0x20009b30,QUADRO=0x2000993c,PINTURA=0x2000a7cc,MOSTRADO=0x2000a5b8,LED_CAPS=0x2000a4ec,VAR_EFEITOS=0x20009f84,ACORDADO=0x2000a788,BRUTO=0x200012d0,SENSORES=0x802d194,SENSOR_12=1,ANIMACAO=600,
 cmds={'0601':0x8013670,'0602':0x80136ec,'0506':0x8018480,'0702':0x8029f44,'0704':0x8029e84},ordem_efeitos=[0,*range(20)],
 FILAS=dict(teclado=0x20000690,comum=0x20000680,midia=0x20000698,consumo=0x200006a0,mouse=0x200006a8),RAM_NOVA=RAM,RAM_TAM=RAM_TAM)
