/* EM TESTE: passou no simulador, ainda nao aprovado num teclado. v14 do MK60 2.0.9.0: toca um padrao capturado do computador (ex.: EchoRGB) e salvo no teclado, um por perfil.
   Mora em 8 KB por perfil que o firmware apaga junto com o mapa de teclas e nunca usa (a segunda metade do bloco dele; o patch muda o apagar do mapa para 8 KB).
   As cores vao para a area que o firmware ja reserva para o computador (05 05). Se um programa mandar cores, ele vence.
   Formato: 0 "PEF1", 4 u16 quadros, 6 u8 leds, 7 u8 bits (4 ou 8), 8 u16 ms por quadro, 10 u16 cores, 12 u32 mascara[3] (90 posicoes), 24 livre, 32 paleta BGR0, quadros. */
#include "alvo.h"
#define AREA(p) (0x08066000+(p)*0x8000)
#define TAM 0x2000
#define MAGICO 0x31464550
#define DD ((volatile u32*)0x20001f5c)  /* 90 cores mandadas pelo computador */
#define DD_HORA W32(0x20000758)         /* quando chegou a ultima; 0 = ninguem. 3 s sem nada: o firmware limpa */
typedef struct { u32 meu,ini; } X_;
#define X ((X_*)(RAM+416))              /* 8 bytes que sobravam na RAM do patch */
#define V_CMD ((void(*)(void))0x0802f56d)
#define V_RODA ((void(*)(void))0x080140a5)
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
static void desenha(u32 a,u32 t){
  const u32*pal=(u32*)(a+32); u32 n=H16(a,4),leds=B8(a,6),oito=B8(a,7)==8,ms=H16(a,8),linha=oito?leds:(leds+1)>>1,tot=n*ms;
  const u8*d=(u8*)(pal+H16(a,10)); if(!tot||(u32)d-a+n*linha>TAM) return; /* arquivo quebrado: nao le fora do bloco */
  if(!X->meu) X->ini=t;
  u32 dt=t-X->ini; if(dt>=tot){ u32 r=dt%tot; X->ini=t-r; dt=r; }
  u32 i=dt/ms,f=(dt-i*ms)*256/ms; const u8*p=d+i*linha,*q=i+1<n?p+linha:d;
  for(u32 k=0,j=0;k<90;k++){
    u32 v=0; if(W32(a+12+(k>>5)*4)>>(k&31)&1){
      u32 x=cor(pal,p,j,oito),y=cor(pal,q,j,oito),g=256-f; j++;
      v=((x&0xff00ff)*g+(y&0xff00ff)*f)>>8&0xff00ff; v|=((x&0xff00)*g+(y&0xff00)*f)>>8&0xff00; }
    DD[k]=v|0xff000000;
  }
  X->meu=t?t:1; DD_HORA=X->meu;
}
/* no lugar da chamada de luz_roda */
void efeito_roda(void){
  u32 a=toca(),h=DD_HORA;
  if(a){ if(!h||h==X->meu) desenha(a,TICK()); }
  else if(X->meu){ if(h==X->meu){ for(u32 k=0;k<90;k++) DD[k]=0; DD_HORA=0; } X->meu=0; }
  V_RODA();
}
/* 05 06, indice 46. Le (modo 1): B = 1 ha padrao, 2 ligado, 4 tocando, 8 escolhido (toca quando o RGB acender). Grava (modo 0): B = acao, G = bytes, R A = posicao, dados desde o byte 8:
   0 desliga e apaga, 1 grava, 2 liga, 3 desliga, 4 le. Resposta com 4D; em 1 e 4 traz o que esta na memoria. */
void efeito_cmd(void){
  u32 i=B8(RX,6),m=B8(RX,7),velho=W[8];
  if(i!=46){
    V_CMD();
    if(i==30&&m==1){ B8(TX,2)=14; B8(TX,3)|=32|64; /* 64 = obedece ao RGB desligado */ }
    if(i==8&&!m) W[8]|=velho&0xffff0000; /* o app grava os LEDs sem saber do padrao */
    return;
  }
  u32 p=B8(PERFIL,0),op=B8(RX,2),n=B8(RX,3),o=H16(RX,4),a=AREA(p),r=op|n<<8|o<<16,tem;
  if(p>3||m>1) goto nao;
  tem=W32(a)==MAGICO;
  if(m) r=tem|(velho>>16&1)<<1|(toca()?4:0)|(escolhido()?8:0);
  else if(op==0||op==3){ W[8]=velho&0xffff; W32(SALVAR)|=1; if(!op) F_APAGA(a,TAM); }
  else if(op==2){ if(!tem) goto nao; W[8]=(velho&0xffff)|0x10000|B8(AJUSTES_LUZ,6)<<24; W32(SALVAR)|=1; }
  else if(op==1||op==4){
    if(!n||n>56||(n|o)&7||o+n>TAM) goto nao;
    if(op==1){ if(velho>>16&1) goto nao; F_GRAVA(a+o,n,(void*)(RX+8)); }
    for(u32 k=0;k<n;k+=4) W32(TX+8+k)=W32(a+o+k);
  } else goto nao;
  H16(TX,2)=r; H16(TX,4)=r>>16; H16(TX,6)=0x4d00|46; return;
nao: B8(TX,2)=0xff;
}
