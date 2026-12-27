/* Luz propria por perfil, indicacao ao trocar de perfil ou de conexao, cores ao vivo e primeira partida em teste (v3).
   Setor da luz: 5 blocos de 176 bytes (0 = a luz comum, 1 a 4 = a do perfil), em 896 a mascara dos perfis com luz propria, em 1024 nove indicacoes de 32 bytes, em 1344 a cor do Caps de cada perfil, em 1360 o mouse.
   Indicacao: [0] 0 nada, 1 piscar, 2 aceso; [1-3] RGB; [4] vezes; [5] aceso e [6] apagado em 10 ms; [7] duracao do aceso em 100 ms; [8] sumir aos poucos em 10 ms; [9] bit 0 apaga o resto; [16-31] teclas. Ordem: perfil 1 a 4, BT 1 a 3, 2.4 GHz, cabo. */
#define BLOCO 176
#define MASC 896
#define INDICA 1024
#define CORCAPS 1344
#define LED_CAPS 28
static const u8 LUGAR[61]={LUGAR_LED};
static const u8* luz_f(void){ return S->carr&&S->p==LUZ?(const u8*)S->buf:tem_setor(LUZ)?(const u8*)setor(LUZ):0; }
/* o que e luz nos ajustes do fabricante: +8, +0x0a e +0x22 a +0xcf. op 0 = copia para d, 1 = compara, 2 = traz de d */
static u32 bloco(u8*d,u32 op){
  for(u32 i=0;i<BLOCO;i++){ volatile u8*r=&B(PERFIL+(i==0?8:i==1?10:0x20+i)); if(op==0) d[i]=*r; else if(op==1){ if(d[i]!=*r) return 0; } else *r=d[i]; }
  return 1;
}
static void indica(u32 i){ const u8*f=luz_f(); if(f&&f[INDICA+i*32]){ S->iq=i+1; S->it=0; } }
static void luz_abre(void){ u32 novo=!luz_f(); carrega(LUZ); if(novo) bloco((u8*)S->buf,0); }
static void luz_passo(void){
  u32 p=B(PERFIL)&3; if(p!=S->pp){ if(S->pp<4) indica(p); S->pp=p; }
#if RADIO
  u32 q=B(MODO+0x1a); if(q!=S->pm){ if(S->pm<7&&q<7&&(q<3||q>4)) indica(q<3?4+q:q+2); S->pm=q; }
#endif
  const u8*f=luz_f(); u32 a=f&&f[MASC]>>p&1?p+1:0;
  if(S->slot>4){ S->slot=a; return; }
  if(a==S->slot||!f) return;
  if(!bloco((u8*)f+S->slot*BLOCO,1)){ carrega(LUZ); bloco((u8*)S->buf+S->slot*BLOCO,0); S->pend=1; f=(u8*)S->buf; }
  bloco((u8*)f+a*BLOCO,2); S->slot=a; B(PENDE)|=4;
}
/* uma luz, direto no quadro que vai para os LEDs: o quadro que o fabricante monta fica intacto e volta sozinho quando a indicacao acaba */
static void acende(u8*d,const u8*cor,u32 br){ for(u32 c=0;c<3;c++){ u32 v=cor[c==0?1:c==1?0:2]*br/200; for(u32 k=0;k<8;k++,v<<=1) *d++=v&0x80?0xf0:0xc0; } } /* no maximo metade do valor: o teto do fabricante com o brilho cheio */
/* no lugar da copia do quadro pronto */
void quadro(u8*d,u8*o,u32 n){
  const u8*f;
  F(f_copia,void(*)(u8*,u8*,u32))(d,o,n);
  /* Caps ligado: o fabricante pinta a tecla de branco; aqui so troca a cor, com a mesma forca (2/3), e so se ele a acendeu */
  if(B(CAPS)&2&&(f=luz_f())&&*(f+=CORCAPS+(B(PERFIL)&3)*4)){ u8*l=d+LED_CAPS*24; for(u32 i=0;i<24;i++) if(l[i]==0xf0){ acende(l,f+1,133); break; } }
  if(S->iq&&(f=luz_f())){
    const u8*r=f+INDICA+(S->iq-1)*32; u32 on=r[0]==2?r[7]*10:r[5],fade=r[8],ci=on+fade+(r[0]==2?0:r[6]),t=S->it++,u,br;
    if(!r[0]||!ci||t>=ci*(r[0]==2?1:r[4])) S->iq=0;
    else {
      u=t%ci; br=u<on?100:u<on+fade?100-(u-on)*100/fade:0;
      for(u32 i=0;i<61;i++){ u32 k=LUGAR[i]; if(r[16+k/8]>>(k&7)&1) acende(d+i*24,r+1,br); else if(r[9]&1) acende(d+i*24,r+1,0); }
    }
  }
}
static void luz_propria(u32 p,u32 liga){
  if(!liga&&!luz_f()) return;
  luz_abre(); u8*b=(u8*)S->buf;
  if(liga&&!(b[MASC]>>p&1)){ if(S->slot==0) bloco(b,0); copia(b+(p+1)*BLOCO,b,BLOCO); }
  if(liga) b[MASC]|=1<<p; else b[MASC]&=~(1<<p);
  S->pend=1;
}
/* D7 7 pagina: 18 luzes por pagina, R G B */
static void ao_vivo(volatile u8*b,u32 pg){
  for(u32 i=0;i<54;i++) b[8+i]=0;
  for(u32 i=0;i<18;i++){ u32 l=pg*18+i; if(l>60) return; const u8*o=(const u8*)(QUADRO+l*24);
    for(u32 c=0;c<3;c++){ u32 v=0; for(u32 k=0;k<8;k++) v=v<<1|(*o++==0xf0); b[8+i*3+(c==0?1:c==1?0:2)]=v; } }
}
/* ---- primeira partida em teste: ate o firmware provar que funciona, a caixa do bootloader fica pedindo o modo de gravacao. Travou: tirar e por o cabo ja basta (o bootloader apaga o firmware e espera outro) ---- */
#define CAIXA 0x08004800u
#define palavra F(f_palavra,void(*)(u32,u32))
static void marca_flash(u32 a,u32 v){ desbloq(); apaga(a); if(v) palavra(a,v); bloq(); }
static void prova_liga(void){ if(W(setor(15))!=LACRE){ marca_flash(CAIXA,0x55aa55aa); S->prova=1; } }
/* prova: 1 s ligado e um comando valido do computador (USB, laco e resposta funcionando), ou 2 min sem travar */
static void prova_passo(void){ if(++S->pt>=12000||(S->usou&&S->pt>=100)){ marca_flash(setor(15),LACRE); marca_flash(CAIXA,0); S->prova=0; } }
