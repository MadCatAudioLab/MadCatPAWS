/* EM TESTE: passou no simulador, ainda nao aprovado num teclado. v16 do MK60 2.0.9.0. Padrao capturado do computador (ex.: EchoRGB) e salvo no teclado, dois por perfil:
   A = a luz que fica rodando; obedece ao brilho (100 = como foi capturado) e a velocidade (50 = como foi capturado) do RGB.
   B = a luz de indicacao, ao entrar no perfil; toca uma volta so. E a B, capturada ou nao, pode tocar junto da A (misturar) ou antes dela.
   Moram em 8 KB por perfil que o firmware apaga junto com o mapa de teclas e nunca usa (a segunda metade do bloco dele; o patch muda o apagar do mapa para 8 KB).
   A comeca no byte 0. B: os 8 ultimos bytes sao "PEF2", u16 posicao (multiplo de 8), FFFF. Nao usar a flash depois de 0x08030000: e a copia de reserva da gravacao.
   As cores da A vao para a area que o firmware ja reserva para o computador (05 05). Se um programa mandar cores, ele vence.
   Formato: 0 "PEF1", 4 u16 quadros, 6 u8 leds, 7 u8 bits (4 ou 8), 8 u16 ms por quadro, 10 u16 cores, 12 u32 mascara[3] (90 posicoes), 24 livre, 32 paleta BGR0, quadros.
   Palavra 8 (por perfil): bits 0-1 LEDs, 2 = B antes da A, 8-15 = x100 ms ate a A entrar quando a B fica acesa, 16 = padrao A ligado, 17 = obedece a brilho e velocidade, 18-23 = velocidade da B capturada / 2 (0 = 50), 24-31 = L de quando foi ligado.
   Palavra 31, bit 26 = a B e a capturada; o resto dela guarda a B configurada a mao, para voltar.
   Palavra 44 (global, teclas de mouse), bits 24-26: o que o atalho OnOff (F307) PULA: 24 so sul, 25 so norte, 26 ambos. 0 = ciclo de fabrica. As teclas de mouse so usam os bits 0-23. */
#include "alvo.h"
#define AREA(p) (0x08066000+(p)*0x8000)
#define TAM 0x2000
#define MAGICO 0x31464550
#define MAGICO2 0x32464550
#define DD ((volatile u32*)0x20001f5c)  /* 90 cores mandadas pelo computador */
#define DD_HORA W32(0x20000758)         /* quando chegou a ultima; 0 = ninguem. 3 s sem nada: o firmware limpa */
typedef struct { u32 meu,fase; } X_;  /* hora do ultimo quadro (0 = parado) e posicao no padrao, em ms x 50 */
#define X ((X_*)(RAM+416))              /* 8 bytes que sobravam na RAM do patch */
#define V_CMD ((void(*)(void))0x0802f56d)
#define V_RODA ((void(*)(void))0x080140a5)
#define F_AVISA ((void(*)(u32))0x0802b6a9)  /* conta ao aplicativo que a luz mudou */
#define F_APAGA ((void(*)(u32,u32))0x0800c1d9)
#define F_GRAVA ((void(*)(u32,u32,const void*))0x0800c211)

/* ligado (bit 16 da palavra 8) e com o mesmo modo de luz de quando foi ligado: mudar o L pela Fn tambem o tira da frente */
static u32 escolhido(void){
  u32 modo=B8(AJUSTES_LUZ,6),w=W[8],p=B8(PERFIL,0);
  if(!(w>>16&1)||w>>24!=modo||p>3||W32(AREA(p))!=MAGICO) return 0;
  return AREA(p);
}
static u32 toca(void){ return B8(AJUSTES_LUZ,5)?escolhido():0; } /* RGB desligado, pelo app ou pelo atalho, apaga o padrao tambem (na v13 nao apagava) */
static u32 cor(const u32*pal,const u8*l,u32 i,u32 oito){ return pal[oito?l[i]:l[i>>1]>>(i&1)*4&15]; }
static u32 peso(u32 x,u32 y,u32 f){ return (((x&0xff00ff)*(256-f)+(y&0xff00ff)*f)>>8&0xff00ff)|(((x&0xff00)*(256-f)+(y&0xff00)*f)>>8&0xff00); } /* f = 0 a 256 */
typedef struct { const u8*masc,*p,*q; const u32*pal; u32 f,oito; } Quadro;
/* duracao de uma volta, em ms; 0 = arquivo quebrado: nao le fora do bloco */
static u32 volta(u32 a,u32 fim){
  u32 n=H16(a,4),leds=B8(a,6),ms=H16(a,8),linha=B8(a,7)==8?leds:(leds+1)>>1,tot=n*ms;
  return !n||!ms||tot>80000000||32+H16(a,10)*4u+n*linha>fim-a?0:tot;
}
static void acha(u32 a,u32 t,Quadro*o){
  u32 n=H16(a,4),leds=B8(a,6),ms=H16(a,8),i=t/ms; o->oito=B8(a,7)==8; u32 linha=o->oito?leds:(leds+1)>>1;
  o->pal=(u32*)(a+32); const u8*d=(u8*)(o->pal+H16(a,10)); o->masc=(u8*)(a+12); o->p=d+i*linha; o->q=i+1<n?o->p+linha:d; o->f=(t-i*ms)*256/ms;
}
#define TEM(o,k) ((o)->masc[(k)>>3]>>((k)&7)&1)
static u32 mistura(const Quadro*o,u32 j){ return peso(cor(o->pal,o->p,j,o->oito),cor(o->pal,o->q,j,o->oito),o->f); }
static u32 vel50(u32 v){ return v<5?5:v; } /* 50 = como foi capturado */
static void desenha(u32 a,u32 t){
  u32 tot=volta(a,a+TAM),seg=W[8]>>17&1,br=seg?B8(AJUSTES_LUZ,7):100,ve=seg?vel50(B8(AJUSTES_LUZ,8)):50; if(!tot) return;
  if(br>100) br=100;
  br=br*256/100; Quadro o; /* soma o tempo que passou: mudar a velocidade no meio nao da salto */
  u32 fase=X->meu?X->fase+(t-X->meu)*ve:0; if(fase>=tot*50) fase%=tot*50;
  X->fase=fase; acha(a,fase/50,&o);
  for(u32 k=0,j=0;k<90;k++) DD[k]=0xff000000|(TEM(&o,k)?peso(0,mistura(&o,j++),br):0);
  X->meu=t?t:1; DD_HORA=X->meu;
}
static u32 padrao_b(u32 p){ u32 a=AREA(p),d=a+TAM-8,o=H16(d,4); return W32(d)==MAGICO2&&!(o&7)&&o<=TAM-48&&W32(a+o)==MAGICO?a+o:0; }

#include "indica.c"

/* no lugar da chamada de luz_roda */
void efeito_roda(void){
  u32 a=toca(),h=DD_HORA;
  if(a){ if(!h||h==X->meu) desenha(a,TICK()); }
  else if(X->meu){ if(h==X->meu){ for(u32 k=0;k<90;k++) DD[k]=0; DD_HORA=0; } X->meu=0; }
  V_RODA();
}
/* atalho OnOff, no lugar da conta de fabrica (0x8013f00): 0 -> 1 sul -> 2 norte -> 3 ambos -> 0, pulando o que a pessoa tirou */
void atalho_luz(void){
  u32 o=B8(AJUSTES_LUZ,5);
  do o++; while(o<4&&W[44]>>(23+o)&1);
  B8(AJUSTES_LUZ,5)=o<4?o:0; W32(SALVAR)|=1; F_AVISA(0);
}
/* 05 06, indice 46. Le (modo 1): B = 1 ha padrao A, 2 ligado, 4 tocando, 8 escolhido (toca quando o RGB acender), 16 ha padrao B, 32 obedece a brilho e velocidade. Grava (modo 0): B = acao, G = bytes, R A = posicao, dados desde o byte 8:
   0 desliga e apaga, 1 grava, 2 liga (G = 1: obedece a brilho e velocidade), 3 desliga, 4 le. Apagar leva A e B: quem grava le os dois antes. Resposta com 4D; em 1 e 4 traz o que esta na memoria.
   Indice 47: B = 1 a luz de indicacao toca antes da A, 0 junto; G = x100 ms ate a A entrar quando a B fica acesa; R = velocidade da B capturada / 2, ate 50.
   Indice 48 (v16, global): B = o que entra no atalho OnOff: 1 so sul, 2 so norte, 4 ambos; pelo menos um. Desligar entra sempre. */
void efeito_cmd(void){
  u32 i=B8(RX,6),m=B8(RX,7),velho=W[8];
  if(i==47){
    if(m>1) goto nao;
    if(!m){ if(B8(RX,2)>1||B8(RX,4)>50) goto nao; W[8]=(velho&0xff0300fb)|B8(RX,2)<<2|B8(RX,3)<<8|B8(RX,4)<<18; W32(SALVAR)|=1; }
    H16(TX,2)=(W[8]>>2&1)|(W[8]&0xff00); H16(TX,4)=W[8]>>18&63; H16(TX,6)=0x4d00|47; return;
  }
  if(i==48){
    if(m>1) goto nao;
    if(!m){ u32 q=B8(RX,2); if(q-1>6) goto nao; W[44]=(W[44]&0xffffff)|(q^7)<<24; W32(SALVAR)|=8; }
    H16(TX,2)=(W[44]>>24&7)^7; H16(TX,4)=0; H16(TX,6)=0x4d00|48; return;
  }
  if(i!=46){
    u32 mouse=W[44]&0xff000000;
    V_CMD();
    if(i==44&&B8(TX,7)==0x4d){ W[44]=(W[44]&0xffffff)|mouse; B8(TX,5)=0; } /* o app grava e le so o mouse */
    if(i==30&&m==1){ B8(TX,2)=16; B8(TX,3)|=32|64|128; B8(TX,4)=1; /* 64 = obedece ao RGB desligado, 128 = v15; segundo byte: 1 = atalho OnOff escolhido (v16) */ }
    if(i==8){ if(!m&&B8(TX,7)==0x4d) W[8]=(W[8]&3)|(velho&~3u); H16(TX,2)=W[8]&3; H16(TX,4)=0; } /* o app grava e le so os LEDs */
    return;
  }
  u32 p=B8(PERFIL,0),op=B8(RX,2),n=B8(RX,3),o=H16(RX,4),a=AREA(p),r=op|n<<8|o<<16,tem;
  if(p>3||m>1) goto nao;
  tem=W32(a)==MAGICO;
  if(m) r=tem|(velho>>16&1)<<1|(toca()?4:0)|(escolhido()?8:0)|(padrao_b(p)?16:0)|(velho>>17&1)<<5;
  else if(op==0||op==3){ W[8]=velho&0xfcffff; W32(SALVAR)|=1; if(!op) F_APAGA(a,TAM); }
  else if(op==2){ if(!tem) goto nao; W[8]=(velho&0xfcffff)|0x10000|(n&1)<<17|B8(AJUSTES_LUZ,6)<<24; W32(SALVAR)|=1; }
  else if(op==1||op==4){
    if(!n||n>56||(n|o)&7||o+n>TAM) goto nao;
    if(op==1){ if(velho>>16&1) goto nao; F_GRAVA(a+o,n,(void*)(RX+8)); }
    for(u32 k=0;k<n;k+=4) W32(TX+8+k)=W32(a+o+k);
  } else goto nao;
  H16(TX,2)=r; H16(TX,4)=r>>16; H16(TX,6)=0x4d00|46; return;
nao: B8(TX,2)=0xff;
}
