/* WIN 60 HE MAX 1.1.1 (WCH RISC-V, carga 0x4000): enderecos do firmware oficial */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef signed char i8;
#define B8(a) (*(volatile u8*)(a))
#define H16(a) (*(volatile u16*)(a))
#define W32(a) (*(volatile u32*)(a))
#define GP 0x20000948u
#define TECLAS 126                       /* 6 linhas x 21 colunas */
#define EST(k) B8(0x2000747eu+(k))       /* 0 solta, 11 acabou de soltar, 1 a 10 apertada */
#define MAPA 0x2000441cu
#define HORA(k) W32(MAPA+4*(k))
#define CAM(l,k) H16(MAPA+0x1f8+0xfc*(l)+2*(k))
#define MODO(k) (B8(MAPA+0x5e8+(k))&15)  /* 3 = MT */
#define CAMPO(n,k) H16(MAPA+0x860+0xfc*(n)+2*(k)) /* MT: 0 segurar, 1 tocar, 2 tempo, 3 livre */
#define PERFIL B8(GP-0x6d8)
#define POLLING B8(0x20002e92u)          /* 0 = 8 kHz ... 6 = 125 Hz */
#define PRESAS(l) W32(0x20005160u+4*(l)) /* tecla ja atendida ate soltar */
#define REL 0x20005120u                  /* +0 bandeiras, +0x24 mouse: id, botoes, x, y, roda */
#define MOUSE_ANDA B8(GP-0x6ad)
#define TICK ((u32(*)(void))0x17310)
#define DESPACHA ((void(*)(u32,u32,u32,u32,u32,u8*))0x143dc) /* linha, coluna, fn nova, codigo, estado, modificadores */
#define TROCA_PERFIL ((void(*)(u32))0x15d52)
#define PRAZO 0xd4u                        /* do quadro de 0x147e0 ate o prazo de salvar do laco principal (0x14(sp) em 0x8c4c) */
#define VARRE_ESTADOS ((u32(*)(void))0x146de)
#define PIXEL ((void(*)(u32,u32,u32))0xf4e8)
#define QUADRO 0x200020e8u
#define ENVIO 0x20002470u                 /* o que vai para os 61 LEDs: 24 bytes por LED */
#define LEDS 61
#define BRILHO ((u32(*)(void))0x12ca0)
#define MOSTRA ((void(*)(u32))0xf50a)    /* manda o quadro atual aos LEDs, sem andar o efeito */
#define APAGA256 ((void(*)(u32))0x11e76)
#define GRAVA256 ((void(*)(u32,const u32*))0x11e92)
#define FLASH 0x08039000u                /* setor livre: o padrao de fabrica tambem apaga */
#define RAM 0x20007640u                  /* 448 bytes tirados do fim da area de alocacao, que so usa uns 40 */
#define SEM 255                           /* nenhuma tecla */
/* motor de luz: bloco de estado do efeito, 28 efeitos com {comeco, passo} */
#define EFEITO 0x20001cb0u               /* +0 cabecalho, +0x20 paleta, +0x40 rascunho, +0x238 imagem dos efeitos 1 a 6 (os outros nao usam) */
#define IMAGEM ((volatile u32*)(EFEITO+0x238))
#define CORES_B (EFEITO+0x190)           /* 168 bytes que nenhum dos 21 efeitos usa */
#define TABELA 0x1baf4u
#define PASSO ((u32(*)(u32,u32,u32,u32))0xf5ea) /* efeito, velocidade, sentido, brilho */
#define LUZ_LIGADA (B8(0x20002e88u)&1)
#define OCUP 446
#define CURVA_X ((volatile u16*)0x20007304u) /* 252 bytes que so o SOCD e o RS de fabrica usavam */
typedef struct {
  u8 est[TECLAS];   /* bits 0-2 fase (1 a 5 do MT, 6 = ja usada, espera soltar), 3-5 camada da tecla + 1, 6 esperou um toque sair */
  u8 aux[TECLAS];   /* bit 0: ja avisou o aperto (codigos F), bit 1: ja soltou */
  u8 fnc,fnk,osl,trv,trk,perf,troca,quer; u32 oslt; /* Fn segura: camada e tecla; one-shot; toggle: camada e tecla */
  u16 fila[4],pcod; u8 nfila,pfase; u32 pt;
  u8 armados,virt,fase,ultp; u32 sth,stv;
  i8 dir[3],d[3]; u8 mbot,mb,sai[4]; u16 resto[3]; u8 pend,luzon; u32 mt,luzt,luzq;
  u8 ultef,cb[42]; u32 ef[18];
  u32 pct; u8 pcv,pcn,ocup,crv;
} Estado;
#define P ((volatile Estado*)RAM)
_Static_assert(sizeof(Estado)<=448,"RAM");
_Static_assert(__builtin_offsetof(Estado,ocup)==OCUP,"ocup: lido em ganchos.S");
