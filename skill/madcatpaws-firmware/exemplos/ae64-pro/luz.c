/* Cores do Caps e da Fn, e luz do perfil: piscar ou um efeito L1 a L20 SO nas teclas escolhidas. O efeito roda numa segunda copia do motor do firmware,
   com ajustes, quadro e estado proprios: o RGB normal nao e tocado. */
#include "alvo.h"
typedef struct { u32 inicio,ativo,rodando,proxima; } Luz;
#define L ((volatile Luz*)LUZ_RAM)
#define Q1 ((volatile u32*)QUADRO)
#define Q2 ((volatile u32*)QUADRO2)
#ifndef RESTO /* codigo sem tipo conhecido: o AE64 nao pinta; outros firmwares pintam como as demais */
#define RESTO continue
#define MACRO_LARANJA 1
#endif
#ifndef NUM_EFEITOS
#define NUM_EFEITOS 0x14
#endif
#ifndef EFEITO /* numero do efeito no app -> posicao na tabela do firmware */
#define EFEITO(n) ((n)-1)
#endif
#define COR_MIN 0x1000000 /* A = 0: nao pinta */
#ifndef PRETO /* 90 zeros; onde falta espaco, uma area da RAM que nunca e escrita */
static const u32 PRETO[90];
#endif
/* copia da descricao da zona das teclas, com o quadro do segundo motor (15 x 6 LEDs) */
static const u32 ZONA2[13]={0x60f,QUADRO2,(u32)PRETO,(u32)PRETO,QUADRO2,LEDS,0,0,EFEITOS,NUM_EFEITOS,0xaaaaaaaa,0,0};
static u32 max3(u32 v){ u32 a=v>>16&255,b=v>>8&255,c=v&255; if(b>a) a=b; return c>a?c:a; }

static void poe(u32 l,u32 c,u32 i){ u32 v=W[i]; if(v>=COR_MIN&&c<COL_LED) Q1[l*COL_LED+c]=v; }
void luz_caps(void){ poe(3,0,0); }
/* segurando a Fn: cada tecla com a cor do tipo de funcao dela */
void luz_fn(void){
  u32 cam=B8(PERFIL,1)*4+B8(CAMADAS,1);
  for(u32 l=0;l<LINHAS;l++) for(u32 c=0;c<COL_LED;c++){
    u32 k=H16(MAPA,l*0x3c6+c*0x2e +cam*2),h=k>>12,s=k>>8&15,i;
    if(k==1) i=7; else if(!h) i=1; else if(h<5) i=2; else if(h!=15) RESTO;
    else if(s==1||s==5) i=3; else if(s==3) i=6; else if(s==2) i=k==0xf205u+B8(PERFIL,0)?5:4; else RESTO;
    poe(l,c,i); if(MACRO_LARANJA&&s==5&&h==15&&W[3]==0xff0000ff&&c<COL_LED) Q1[l*COL_LED+c]=0xffff7f00; /* macro: laranja de fabrica, enquanto a cor 3 for a de fabrica */
  }
}
/* RGB desligado: quais LEDs acendem (1 sul, 2 norte, 3 ambos) */
u32 luz_zona(void){ u32 op=B8(AJUSTES_LUZ,5); return op?op:W[8]&3; }

static u32 vivo(void){ u32 e=W[31]; return e&255?(e>>8&255?L->ativo:1):0; }

static void led(u32 i,u32 c,const volatile u32*fundo,int k){
  u32 e=W[31],r=0xff,f=fundo[i];
  if(e&255){ u32 q=Q2[i];
    if(e>>24&1&&c==W[9+(B8(PERFIL,0)&3)]) c=q; /* arco-iris: so a primeira cor */
    else { u32 m=max3(q); m+=m>>7; c=((c>>16&255)*m>>8)<<16|((c>>8&255)*m>>8)<<8|(c&255)*m>>8; } }
  for(int s=16;s>=0;s-=8){ int b=f>>s&255; b+=((int)(c>>s&255)-b)*k>>8; r=r<<8|b; }
  Q1[i]=r;
}
static void grupo(u32 c,const volatile u32*m,const volatile u32*fundo,int k){ for(u32 i=0;i<90;i++) if(m[i>>5]>>(i&31)&1) led(i,c,fundo,k); }
/* a tecla que tem a funcao deste perfil; a camada mais alta vence */
static void propria(u32 c,const volatile u32*fundo,int k){
  u32 cod=0xf205+B8(PERFIL,0),achou=0;
  for(int cam=3;cam>=0&&!achou;cam--) for(u32 i=0;i<90;i++) if(H16(MAPA,i/COL_LED*0x3c6+i%COL_LED*0x2e +(B8(PERFIL,1)*4+cam)*2)==cod){ led(i,c,fundo,k); achou=1; }
}
void luz_perfil(u32 t){
  if(W32(EVENTOS)&0x78){ W32(EVENTOS)&=~0x78; L->inicio=t; L->ativo=1; }
  u32 p=B8(PERFIL,0); if(p>=4) return;
  u32 cor=W[9+p],j=W[13+p],e=W[31]; if(cor<COR_MIN){ L->ativo=0; return; }
  const volatile u32*g=&W[17+3*p],*fundo=(u32*)MOSTRADO;
  u32 sobe=j>>24,some=g[2]>>26&31,k=256; sobe=sobe==0?150:sobe==255?0:sobe*10; some=some==0?400:some==31?0:some*100;
  t-=L->inicio;
  if(e&255){
    u32 d=(e>>8&255)*100; if(d&&!L->ativo) return; if(d&&t>=d){ L->ativo=0; return; }
    if(t<sobe) k=t*256/sobe; else if(d){ if(some>d/2) some=d/2; if(d-t<some) k=(d-t)*256/some; }
  } else {
    u32 n=j&127,fica=j>>7&1,on=(j>>8&255)*10,off=(j>>16&255)*10,per=on+off; if(sobe>on) sobe=on;
    if(n!=127&&!L->ativo) goto fim;
    if(!per||!n){ acabou: L->ativo=0; fim: if(!fica) return; goto acende; }
    if(n!=127&&t>=n*per-off){ u32 r=t-(n*per-off); if(fica||r>=some) goto acabou; k=(some-r)*256/some; goto acende; }
    u32 i=t/per,x=t%per;
    if(x<on){ if(x<sobe){ if(i) fundo=PRETO; k=x*256/sobe; } }
    else { fundo=PRETO; x-=on; if(some>off) some=off; k=x<some?(some-x)*256/some:0; }
  }
acende:
  k=k*k>>8; /* ao quadrado: o olho ve a subida por igual */
  { u32 m[3]={g[0],g[1],g[2]&~0x7c000000u}; if(m[0]|m[1]|m[2]){ u32 tb=m[2]>>31; m[2]&=0x7fffffff; grupo(cor,m,fundo,k); if(tb) propria(cor,fundo,k); } else propria(cor,fundo,k); }
  for(u32 i=32;i<44;i+=4) if(W[i]>=COR_MIN) grupo(W[i],&W[i+1],fundo,k);
}
static void troca(void){ for(u32 i=0;i<16;i+=4){ u32 v=W32(VAR_EFEITOS+i); W32(VAR_EFEITOS+i)=W32(TROCA+i); W32(TROCA+i)=v; } }
/* no lugar da chamada do quadro de luz */
void luz_roda(void){
  W32(PINTURA+45*4)=0; /* a tecla Caps nunca usa cor pintada: desligado, o Caps segue o RGB */
  if(!vivo()) L->rodando=0;
  else { u32 t=TICK(),e=W[31],ef=e&255;
    if(!L->rodando||(int)(t-L->proxima)>=0){
      if(!L->rodando){ L->rodando=1; for(u32 a=TROCA;a<FIM_RAM;a+=4) W32(a)=0; B8(COPIA,4)=0xff; }
      u8 ult=B8(COPIA,4); for(u32 i=0;i<48;i+=4) W32(COPIA+i)=W32(AJUSTES_LUZ+i);
      W32(COPIA)=(u32)ZONA2; B8(COPIA,4)=ult; B8(COPIA,5)=3; B8(COPIA,6)=EFEITO(ef); B8(COPIA,7)=80; B8(COPIA,8)=e>>16; B8(COPIA,9)=e>>25&1;
      B8(COPIA,10)=!(e>>24&1)||ef-5<=2; W32(COPIA+16)=0xffffffff;
      troca(); L->proxima=t+((u32(*)(u32,u32))F_MOTOR)(COPIA,ESTADO2); troca();
    } }
  ((void(*)(void))F_QUADRO)();
}
