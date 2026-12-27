typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define B(a) (*(volatile u8*)(a))
#define H(a) (*(volatile u16*)(a))
#define W(a) (*(volatile u32*)(a))
#define F(a,t) ((t)((a)|1))
#include ALVO
#define PROPRIA 0x08038000u          /* setores de 2 KB que o fabricante nao usa: 0 a 3 = Fn1 e Fn2 do perfil, 4 a 7 = opcoes do perfil, 8 = luz, 9 a 12 = Fn3 do perfil, 15 = lacre da primeira partida */
#define MARCA  0x4d504631u
#define VERSAO 5
#define RECURSOS2 (RADIO?0x3f:0x7f)               /* 1 luz por perfil, 2 indicacao, 4 cores ao vivo, 8 primeira partida em teste, 16 cor do Caps, 32 mouse, 64 troca Windows/Mac pelo app (so o Pro: no Ultra, e uma chave) */
#define LUZ 8
#define FN3 9
#define RECURSOS 0xff                /* bits 0 a 4 = v1; 5 SOCD, 6 tap/hold, 7 sticky */
#define N 126
#define NMT 12
#define NQ 32
typedef struct { u8 r,c,l,p; } Ev;   /* l = 0xff: soltar os modificadores presos em r */
typedef struct { u8 k,e; u16 t; } Mt;
/* registro de 8 bytes por tecla. tipo 1 = par: [1] parceira, [2] modo, [3] bit 0 fundo, [4-5] margem. tipo 2 = tap/hold: [1] opcoes, [2-3] segurar ms, [4-5] espera ms. Registro 126 = sticky: [0] modificadores, [2-3] ms */
typedef struct { u8 b[8]; } Reg;
typedef struct {
  u8 porta;                          /* 0 = evento segue direto. bit 0 mudo, 1 fila andando, 2 tap/hold por decidir */
  u8 repete, nosso, qi, qn, qe, nmt, virt, armado, pv, dep; u16 t; u16 hora[8];
  u32 pres[N];                       /* funcao que a tecla disparou ao apertar: e a que vai soltar */
  u8 tem[21], fnp[21], fis[21];      /* por coluna, bit = fileira: tem pres; veio de uma camada Fn; apertada de verdade */
  u8 vez[21], fundo[21];             /* na tecla menor do par: ela manda; as duas valem no fundo */
  u8 held, pos[4], lay[4], top, lock, shot, cancela, home, home0; /* camadas: 1 Fn1, 2 Fn2, 3 Fn3 */
  u8 ev, evl, ult, refaz; u32 homec; u16 conta, idade;
  u8 p, carr, pend, fase;            /* gravacao: setor, buffer carregado, 1 gravar / 2 apagar, fase */
  u8 slot, pp, pm, iq, prova, usou; u16 it, pt; /* luz: bloco em uso, perfil e conexao de antes, indicacao tocando */
  u8 anda; u16 dir[6], resto[3];     /* mouse: tecla que segura cada direcao (+1, +128 por mapa) e a fracao que sobrou */
  Ev q[NQ]; Mt mt[NMT];
  u32 buf[512];
} Est;
#define S ((Est*)0x20014000)
#define desbloq F(f_desbloq,void(*)(void))
#define apaga   F(f_apaga,void(*)(u32))
#define escreve F(f_escreve,void(*)(u32,const void*,u32))
#define bloq    F(f_bloq,void(*)(void))
#define avisa   F(f_avisa,void(*)(u32,u32,u32))
#define espera  F(f_espera,void(*)(u32))
#define solta1  F(f_solta1,void(*)(void))
#define solta2  F(f_solta2,void(*)(void))
#define executa F(f_executa,void(*)(u32,u32))
#define evento_ F(f_evento,void(*)(u32,u32,u32,u32))
static u32 setor(u32 p){ return PROPRIA+p*0x800; }
static int tem_setor(u32 p){ return W(setor(p)+0x7fc)==MARCA; }
/* opcoes desta tecla no perfil em uso, ou 0 */
static const u8* opcoes(u32 k){ u32 a=setor(4+(B(PERFIL)&3)); return W(a+0x7fc)==MARCA?(const u8*)(a+k*8):0; }
static u32 bit(const u8*v,u32 c,u32 r){ return v[c]>>r&1; }
static void poe(u8*v,u32 c,u32 r,u32 x){ if(x) v[c]|=1<<r; else v[c]&=~(1<<r); }
static int simples_fn(u32 c,u32 r){ return W(FN+8+r*4)>>c&1; } /* a camada Fn faz desta tecla uma tecla simples */
