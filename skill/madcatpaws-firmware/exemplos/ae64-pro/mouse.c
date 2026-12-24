/* Teclas de mouse em velocidade constante. Indice 44: cursor em contagens por segundo ("DPI": um mouse desse DPI a 1 polegada/s) e roda em passos por segundo.
   So muda o que o teclado envia. Cada movimento sai uma vez so; soltar uma tecla nao solta os outros botoes; duas teclas juntas nao dobram a velocidade. */
#include "alvo.h"
typedef struct { u32 ultimo,resto; } Direcao; /* 4600 esq, 4700 dir, 4800 cima, 4900 baixo, 4A01 roda+, 4B01 roda- */
#define DIR ((volatile Direcao*)MOUSE_RAM)
#ifndef MREL /* onde fica o relatorio do mouse, a partir das bandeiras: id, botoes, x, y, roda */
#define MREL 0x1f
#endif
#define ORIGINAL ((void(*)(u32))F_MOUSE)
static const u8 BOTAO[5]={1,2,4,16,8}; /* 4100 a 4500; neste firmware, 4400 = 16 e 4500 = 8 */
void mouse_aperta(u32 c){ u32 d=(c>>8&15)-6; if(d<6){ DIR[d].ultimo=TICK(); DIR[d].resto=0; } ORIGINAL(c); } /* o original da o primeiro passo ou aperta o botao */
void mouse_segura(u32 c){
  W32(BANDEIRAS)|=0x100;
  u32 n=c>>8&15,d=n-6;
  if(d>=6){ if(n-1<5&&!(B8(REL,MREL+1)&BOTAO[n-1])) ORIGINAL(c); return; }
  u32 t=TICK(),dt=t-DIR[d].ultimo; if(dt<4) return; if(dt>50) dt=4;
  DIR[d].ultimo=t;
  u32 a=dt*(d<4?W[44]&0xffff:W[44]>>16&255)+DIR[d].resto,q=a/1000; DIR[d].resto=a%1000; if(!q) return;
  int p=(signed char)B8(REL,MREL+2+(d>>1))+(0x25>>d&1?-(int)q:(int)q); if(p>127) p=127; if(p<-127) p=-127;
  B8(REL,MREL+2+(d>>1))=p; B8(REL,MREL)=4; B8(REL,0)|=0x10;
}
void mouse_solta(u32 c,u8*k){
  H16(k,0)&=~2; u32 n=(c>>8&15)-1; if(n>=5) return;
  u32 b=BOTAO[n]; if(!(B8(REL,MREL+1)&b)) return;
  B8(REL,MREL+1)&=~b; B8(REL,MREL)=4; B8(REL,0)|=0x10;
}
/* enviou: zera x, y e roda */
void mouse_envia(void*f,void*r){ ((void(*)(void*,void*))F_FILA_USB)(f,r); B8(REL,MREL+2)=B8(REL,MREL+3)=B8(REL,MREL+4)=0; }
