/* MK60 2.0.9.0 (22 out 2026), ARM. Tudo que muda de um teclado para outro esta aqui, em ganchos.S e em mapa.py. O C das funcoes e o de ../ae64-pro. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define B8(p,o) (((volatile u8*)(p))[o])
#define H16(p,o) (*(volatile u16*)((u8*)(p)+(o)))
#define W32(a) (*(volatile u32*)(a))
/* RAM propria, 1760 bytes do topo da pilha (RAM em mapa.py): a partida do firmware zera essa area */
#define RAM 0x2000cac0
#define FILA (RAM+0)
#define PALAVRAS (RAM+96)
#define STICKY_RAM (RAM+280)
#define MOUSE_RAM (RAM+328)
#define LUZ_RAM (RAM+400)
#define COPIA (RAM+424)
#define TROCA (RAM+472)
#define QUADRO2 (RAM+488)
#define ESTADO2 (RAM+848)
#define FIM_RAM (RAM+1400)
#define PRETO ((const u32*)(RAM+1400)) /* 90 zeros, nunca escritos */
#define F_RELOGIO 0x080164c5
#define F_FUNCAO 0x0801af7d
#define F_MT 0x080132d1
#define F_MOUSE 0x0802a08d
#define F_FILA_USB 0x0801ac71
#define F_CARREGA 0x08027345
#define F_SALVA 0x08027469
#define F_MOTOR 0x08024435
#define F_QUADRO 0x08025d89
#define BANDEIRAS 0x200096ec
#define SALVAR 0x2000a1a0       /* 1 = luz do perfil, 8 = global */
#define EVENTOS 0x2000a198      /* 0x78 = trocou de perfil */
#define PENDENTE 0x20000671
#define QUANTAS 0x20000678
#define CAMADAS 0x200046ee
#define PERFIL 0x200046e0       /* +1 = sistema */
#define ESTADO 0x20004c94
#define PASSO_ESTADO 0x48
#define MAPA 0x20007004
#define LINHAS 6
#define COLUNAS 21
#define COL_LED 15
#define RX 0x200096f0
#define TX 0x20000808
#define REL 0x200046f8
#define MREL 0x60
#define AJUSTES_LUZ 0x20009acc
#define QUADRO 0x2000993c
#define PINTURA 0x2000a7cc
#define MOSTRADO 0x2000a5b8
#define LEDS 0x20001560
#define EFEITOS 0x0802d0ec
#define VAR_EFEITOS 0x20009f84
#define TAB_PERFIL_A 0x0802e0c0
#define TAB_GLOBAL_A 0x0802ce24
#define MACROS_RAM 0x200095e8   /* 16 macros de 16 bytes; +0xc bit 0 = tocando */
#ifdef FN_MODOS
#define VERSAO 12
#define FUNCOES 31              /* 16 = modos da Fn */
#else
#define VERSAO 10
#define FUNCOES 15
#endif
#define BIT_MOUSE 0x100
#define MT_HORA_ZERO            /* a passada previa do MT desta versao */
#define MT_NADA 0               /* mt() devolve 0, ou a camada + 1 */
#define TABELA_COMPACTA
#define COMBINE_ANTERIOR 0x200006c8 /* o ultimo NKRO enviado, guardado pelo firmware */
#define W ((volatile u32*)PALAVRAS)
#define TICK() ((u32(*)(void))F_RELOGIO)()
