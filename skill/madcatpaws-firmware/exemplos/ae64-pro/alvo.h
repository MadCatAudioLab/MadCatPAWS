/* AE64 Pro, V0.0.5.0 (5 mar 2026). Tudo que muda de um teclado para outro esta aqui, em ganchos.S e em monta.py */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define B8(p,o) (((volatile u8*)(p))[o])
#define H16(p,o) (*(volatile u16*)((u8*)(p)+(o)))
#define W32(a) (*(volatile u32*)(a))
/* RAM propria: logo depois da que o firmware zera ao ligar (0x8d430). O USB usa de 0x8e000 em diante */
#define FILA 0x8d430            /* 96 */
#define PALAVRAS 0x8d490        /* 46 x 4: os ajustes do 05 06, pelo indice */
#define STICKY_RAM 0x8d548      /* 48 */
#define MOUSE_RAM 0x8d578       /* 72 */
#define LUZ_RAM 0x8d5c0         /* 24 */
#define COPIA 0x8d5d8           /* 48: ajustes do segundo motor */
#define TROCA 0x8d608           /* 16: variaveis fixas dele */
#define QUADRO2 0x8d618         /* 360 */
#define ESTADO2 0x8d780         /* 552 */
#define FIM_RAM 0x8d9a8
#define F_RELOGIO 0x80033330
#define F_FUNCAO 0x8002531a
#define F_MT 0x80025bc0
#define F_MOUSE 0x80025386
#define F_FILA_USB 0x80033100
#define F_CARREGA 0x8002b68a
#define F_SALVA 0x8002b6c0
#define F_MOTOR 0x8002ad92
#define F_QUADRO 0x8002afe2
#define BANDEIRAS 0x8d374
#define SALVAR 0x8d378          /* 1 = luz do perfil, 8 = global */
#define EVENTOS 0x8d36c         /* 0x78 = trocou de perfil */
#define PENDENTE 0x8d29d
#define QUANTAS 0x8d2a4
#define CAMADAS 0x82a50
#define PERFIL 0x82a5c          /* +1 = sistema */
#define ESTADO 0x82a68
#define PASSO_ESTADO 0x4c
#define MAPA 0x84fd0
#define LINHAS 6
#define COLUNAS 21
#define COL_LED 15
#define RX 0x81010
#define TX 0x80fd0
#define REL 0x807e0             /* bandeiras; +0x1f relatorio do mouse: 4, botoes, x, y, roda */
#define AJUSTES_LUZ 0x80f10
#define ZONA 0x8003b730
#define QUADRO 0x8d12c
#define LEDS 0x8c430            /* memoria enviada aos LEDs */
#define EFEITOS 0x8003b7c0      /* tabela de efeitos, 20 x 8 bytes */
#define PINTURA 0x8cfc4
#define MOSTRADO 0x8ccf4
#define VAR_EFEITOS 0x8d2f0     /* 16 bytes que L8 e L14 guardam fora do estado */
#define TAB_PERFIL_A 0x80039394
#define TAB_GLOBAL_A 0x8003a50c
#define VERSAO 10
#define FUNCOES 15              /* bit 0 tap/hold, 1 sticky, 2 mouse, 3 luz */
#define BIT_MOUSE 0x100
#define W ((volatile u32*)PALAVRAS)
#define TICK() ((u32(*)(void))F_RELOGIO)()
