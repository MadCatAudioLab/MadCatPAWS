/* MadCat para o MonsGeek FUN60 (qmk.top, AT32F405). O mesmo codigo serve a todos os modelos; os enderecos ficam em alvo-MODELO.h.
   So roda em: evento de tecla, tecla com par ou tap/hold, comando do app e o tempo de 5 e 10 ms. Nada na leitura dos sensores, nas interrupcoes nem no radio. */
#include "comum.h"
#include "camadas.c"
#include "avancadas.c"
static void grava_setor(u32 a,const void*d){ desbloq(); apaga(a); if(d) escreve(a,d,0x800); bloq(); }
static void despeja(void){ grava_setor(setor(S->p),S->pend==1?S->buf:0); S->pend=S->fase=0; if(!S->carr) S->p=0; }
static void carrega(u32 p){
  if(S->carr&&S->p==p) return;
  if(S->pend) despeja();
  u32 t=tem_setor(p); for(u32 i=0;i<512;i++) S->buf[i]=t?((u32*)setor(p))[i]:0;
  if(!t&&p<4) for(u32 i=0;i<0x800;i+=0x400) copia((u8*)S->buf+i,(void*)(FABRICA+i),0x200);
  S->buf[511]=MARCA; S->p=p; S->carr=1;
}
#include "luz.c"
#include "rato.c"
static void zera(void){ u32*p=(u32*)S; for(u32 i=0;i<sizeof(Est)/4;i++) p[i]=0; S->pos[1]=S->pos[2]=S->pos[3]=S->home=S->ult=S->slot=S->pp=S->pm=0xff; }
/* uma vez a cada 10 ms, no laco principal */
void passo(void){
  F(f_passo,void(*)(void))();
  if(++S->conta==0) S->conta=0x8000;
  luz_passo(); if(S->prova) prova_passo();
  if(S->shot&&++S->idade>=300){ S->shot=0; marcas(); }
  if(S->held|S->shot|S->lock){
    if(!(S->conta&7)) marcas();
    else if(S->refaz&&S->refaz<=N){ u32 k=S->refaz-1; remarca(k/6,k%6); }
  }
  S->refaz=0;
  if(S->pend&&!(B(FILA)&0x10)){ /* mesma ordem do fabricante: avisa o radio, espera, grava, avisa de novo */
    if(!S->fase){ S->fase=1; espera(2); avisa(0xf,1,0); }
    else { solta1(); despeja(); S->carr=0; avisa(0xf,0,0); solta1(); solta2(); if(ativa()) marcas(); }
  }
}
/* uma camada de um perfil. sf = sistema + camada: 0 Fn1 e 1 Fn2 do Windows, 2 e 3 do Mac, 4 e 5 a Fn3 do Windows e do Mac */
static u32 dono(u32 p,u32 sf){ return sf>3?FN3+p:p; }
static u32 onde(u32 sf){ return sf>3?(sf&1)*0x400:sf*0x200; }
static const u8* gravado(u32 q){ return S->carr&&S->p==q?(const u8*)S->buf:tem_setor(q)&&!(S->pend==2&&S->p==q)?(const u8*)setor(q):0; }
static void le_fn(volatile u8*b,u32 p,u32 sf,u32 i,u32 n){
  const u8*o=gravado(dono(p,sf)); o=o?o+onde(sf):sf==0||sf==2?(const u8*)(FABRICA+sf*0x200):0;
  for(;n--;i++) *b++=o&&i<N*4?o[i]:0;
}
/* 10 e 90 do fabricante (o site oficial): Fn1 e Fn2 do perfil em uso */
static void fn_oficial(volatile u8*b){
  u32 p=B(PERFIL)&3,s=b[1],f=b[2],t=b[3],n=b[4],i; if(s>1||f>1) return; s=s*2+f;
  if(b[0]==0x90){ if(t==0xff&&n<8) le_fn(b,p,s,n*64,64); return; }
  u32 tam=4,fim=1; if(t==0xff){ t=n*56; tam=b[5]; fim=b[6]; } else t*=4;
  if(tam>56||t+tam>N*4) tam=t<N*4&&tam<=56?N*4-t:0;
  if(!tam) return;
  carrega(p); u8*m=(u8*)S->buf+onde(s)+t; for(i=0;i<tam;i++) m[i]=b[8+i];
  if(fim) S->pend=1;
}
static u32 mascara(u32 d){ u32 m=0; for(u32 i=0;i<4;i++) m|=tem_setor(d+i)<<i; return m; }
/* D7 sub perfil sf pagina/tecla confirma; sf como em dono(); dados a partir de [8]. 3 perfil 0/1 = volta ao padrao a Fn1 com a Fn2 / a Fn3.
   5 e 6 = ler e gravar as opcoes: D7 5 perfil tecla (8 bytes), D7 5 perfil 255 pagina (7 registros), D7 6 perfil tecla 0 confirma. "tecla" 126 = sticky, 255 no gravar = apaga tudo do perfil */
static void app(volatile u8*b){
  u32 sub=b[1],p=b[2],sf=b[3],n=b[4],i; u8*m; const u8*o;
  if(sub==0){
    b[2]='M'; b[3]='P'; b[4]=VERSAO; b[5]=RECURSOS; b[6]=mascara(0)|mascara(FN3)<<4;
    b[8]=ativa(); b[9]=S->lock; b[10]=S->shot; b[11]=S->held; b[12]=S->pend; b[13]=B(PERFIL); b[14]=mascara(4); b[15]=RECURSOS2; o=luz_f(); b[16]=o?o[MASC]:0; b[17]=S->prova; b[18]=S->slot; return;
  }
  if(sub==7){ if(p>3) goto erro; ao_vivo(b,p); return; }
  if(sub>=9&&sub<=11){ /* indicacao p: 9 ler, 10 gravar, 11 tocar agora */
    if(p>8) goto erro;
    if(sub==11){ indica(p); return; }
    if(sub==9){ o=luz_f(); for(i=0;i<32;i++) b[8+i]=o?o[INDICA+p*32+i]:0; return; }
    luz_abre(); m=(u8*)S->buf+INDICA+p*32; for(i=0;i<32;i++) m[i]=b[8+i]; if(b[5]) S->pend=1; return;
  }
  if(p>3){ erro: b[1]=0xee; return; }
  if(sub==8){ luz_propria(p,b[3]); return; }
  if(sub==12){ o=luz_f(); for(i=0;i<4;i++) b[8+i]=o?o[CORCAPS+p*4+i]:0; return; } /* cor do Caps: [ligada, R, G, B] */
  if(sub==14||sub==15){ /* mouse: 14 ler, 15 gravar [dpi (2), roda] */
    if(p) goto erro; u32 d,r; if(sub==14){ ajuste_rato(&d,&r); b[8]=d; b[9]=d>>8; b[10]=r; return; }
    d=b[8]|b[9]<<8; r=b[10]; if(d<10||d>10000||!r||r>100) goto erro;
    luz_abre(); m=(u8*)S->buf+RATOCFG; m[0]=1; m[1]=d; m[2]=d>>8; m[3]=r; S->pend=1; return;
  }
#if !RADIO
  if(sub==16){ /* Windows (0) ou Mac (1), com os mesmos passos de segurar Fn + O */
    if(p>1) goto erro; if((B(PERFIL+4)>>1&3)==p) return;
    B(PERFIL+4)=(B(PERFIL+4)&~7)|p<<1; B(PENDE)|=4; B(FN)|=1; avisa(3,B(PERFIL+4),2); marcas(); return;
  }
#endif
  if(sub==13){ luz_abre(); m=(u8*)S->buf+CORCAPS+p*4; for(i=0;i<4;i++) m[i]=b[8+i]; S->pend=1; return; }
  if(sub==3){
    if(b[3]>1) goto erro; if(b[3]) p+=FN3;
    limpa: if(S->pend&&S->p!=p) despeja(); S->carr=0; S->p=p; S->pend=2;
    return;
  }
  if(sub==5){
    p+=4; i=8; if(sf==0xff){ if(n>18) goto erro; sf=n*7; i=56; if(n==18) i=8; } else if(sf>N) goto erro;
    o=gravado(p);
    for(u32 j=0;j<56;j++) b[8+j]=j<i&&o?o[sf*8+j]:0;
    return;
  }
  if(sub==6){
    p+=4; if(sf==0xff) goto limpa; if(sf>N) goto erro;
    carrega(p); m=(u8*)S->buf+sf*8; i=8;
  } else {
    if(sf>5) goto erro;
    if(sub==1&&n<9){ carrega(dono(p,sf)); m=(u8*)S->buf+onde(sf)+n*56; i=56; }
    else if(sub==2&&n<N){ carrega(dono(p,sf)); m=(u8*)S->buf+onde(sf)+n*4; i=4; }
    else if(sub==4&&n<9){ le_fn(b+8,p,sf,n*56,56); return; }
    else goto erro;
  }
  while(i--) m[i]=b[8+i];
  if(b[5]) S->pend=1;
}
/* na frente do tratador, pelo cabo e pelo radio */
#ifdef OCUPADO
#define LIVRE !B(OCUPADO)
#else
#define LIVRE 1
#endif
void comando(void){
  volatile u8*b=(volatile u8*)(PAC+2);
  if(B(PAC)) S->usou=1;
  if(B(PAC)&&(b[0]==0xd7||(b[0]&0x7f)==0x10)&&LIVRE){
    u32 s=0; for(u32 i=0;i<8;i++) s+=b[i];
    if((s&0xff)==0xff){
      B(PAC+1)=0; if(b[0]==0xd7) app(b); else fn_oficial(b); B(PAC)=0; return;
    }
  }
  F(f_comando,void(*)(void))();
}
void liga(void){ zera(); prova_liga(); F(f_liga,void(*)(void))(); }
static void apaga_proprias(void){ for(u32 p=0;p<FN3+4;p++) if(tem_setor(p)) apaga(setor(p)); }
/* padrao de fabrica: ao ligar sem ajustes, e pelo comando */
void padrao_ligar(void){ desbloq(); apaga_proprias(); }
void padrao_comando(u32 x){ { u32 v=S->prova,t=S->pt; zera(); S->prova=v; S->pt=t; } for(u32 r=0;r<6;r++) W(FN+8+r*4)=0; desbloq(); apaga_proprias(); bloq(); F(f_padrao,void(*)(u32))(x); }
#ifdef f_funcao0a
/* no Pro o codigo inteiro ja se perdeu quando chega ao desvio da Fn: entra antes */
void funcao0a(u32 cod,u32 ap){ if((cod>>8&0xff)==1) tecla_fn(cod,ap); else F(f_funcao0a,void(*)(u32,u32))(cod,ap); }
#endif
#define TXT_(x) #x
#define TXT(x) TXT_(x)
/* quadro de f_evento: push {r4-r8,r9,r10,lr}; r9 = mapa. Se evento() mandar parar, sai de f_evento inteira */
__asm__(".syntax unified\n.thumb\n.global st_evento\n.thumb_func\nst_evento: push {r0,r1,r2,r3,r4,lr}\n mov r3,r9\n bl evento\n cbnz r0,1f\n pop {r0,r1,r2,r3,r4,lr}\n ldr r12,=" TXT(f_antes) "+1\n bx r12\n"
        "1: add sp,#24\n pop {r4,r5,r6,r7,r8,r9,r10,pc}\n.ltorg\n"
        ".global st_fn\n.thumb_func\nst_fn: bl tecla_fn\n pop {r4,r5,r6,pc}\n");
