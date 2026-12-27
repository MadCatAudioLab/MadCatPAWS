/* Camadas Fn sem travas (v1). Codigos: 0a 01 L M -> L: 0 Fn de fabrica, 1 Fn1, 2 Fn2; M: 0 momentary, 1 one-shot, 2 toggle. */
static void copia(void*d,const void*o,u32 n){ u32*a=d; const u32*b=o; for(n>>=2;n;n--) *a++=*b++; }
static const u32* mapa(u32 fn){
  u32 p=B(PERFIL)&3, s=B(PERFIL+4)>>1&3; if(s>1) return 0;
  return (const u32*)((tem_setor(p)?setor(p):COMUM)+s*0x400+fn*0x200);
}
/* camada em uso: 0 nenhuma, 1 Fn1, 2 Fn2, 3 a Fn de fabrica */
static u32 ativa(void){
  u32 h=S->held|(B(FN)&2)<<2;
  if(h){ if(h>>S->top&1) return S->top; return h&8?3:h&4?2:1; }
  return S->shot?S->shot:S->lock;
}
static u32 indice(u32 L){ return L==3?B(PERFIL+5)&1:L-1; }
/* teclas apertadas, tambem as que perderam o par ou esperam o tap/hold: nao mudam de papel no meio */
static u32 presas(u32 c){ return B(BAIXO+c)|B(BAIXO+0x15+c)|B(BAIXO+0x2a+c)|B(BAIXO+0x3f+c)|S->fis[c]; }
/* marca = a tecla se comporta como tecla simples (sem MT, DKS, TGL), como o fabricante faz na Fn */
static void marca(u32 c,u32 r,u32 L,const u32*m){
  u32 k=c*6+r,x=bit(S->fnp,c,r);
  if(!x&&L&&L!=3&&m&&m[k]&&k!=S->home&&k!=S->pos[1]&&k!=S->pos[2]) x=!(presas(c)>>r&1);
  volatile u32*v=&W(FN+8+r*4); if(x) *v|=1u<<c; else *v&=~(1u<<c);
}
__attribute__((optimize("O2"))) static void marcas(void){
  u32 L=ativa(),v[6]={0,0,0,0,0,0},c,r; const u32*m=L&&L!=3?mapa(indice(L)):0;
  for(c=0;c<21;c++){
    u32 x=0,f=S->fnp[c],b=1u<<c;
    if(m){ for(r=0;r<6;r++) if(*m++) x|=1u<<r; if(x) x&=~presas(c); }
    x|=f; for(r=0;x;r++,x>>=1) if(x&1) v[r]|=b;
  }
  u32 e[3]={S->home,S->pos[1],S->pos[2]};
  for(c=0;c<3;c++) if(e[c]<N&&!bit(S->fnp,e[c]/6,e[c]%6)) v[e[c]%6]&=~(1u<<e[c]/6);
  for(r=0;r<6;r++) W(FN+8+r*4)=v[r];
}
static void remarca(u32 c,u32 r){ u32 L=ativa(); marca(c,r,L,L&&L!=3?mapa(indice(L)):0); }
static void cancela_longos(void){ W(LONGO)&=~W(LONGO+8); W(LONGO+8)=0; }
static void larga(u32 L){ S->held&=~(1<<L); S->pos[L]=0xff; cancela_longos(); }
static int modificador(u32 x){ return (x&0xff00ffff)==0&&(x>>16)-0xe0<8; }
static void vira_presos(void);
/* uma funcao foi apertada: gasta o one-shot da Fn e o sticky. Modificador e Fn nao gastam */
static void gasta(u32 cod,u32 L){
  if(!cod||modificador(cod)||(cod&0xffff)==0x10a) return;
  if(S->shot&&L==S->shot){ S->shot=0; marcas(); }
  if(S->armado|S->virt) vira_presos();
}
static void registra(u32 r,u32 c,u32 ap,u32 lay){
  u32 k=c*6+r; S->ev=k; S->evl=lay;
  if(ap){ S->ult=k; if(lay) gasta(W(MAPARAM+lay*0x200+k*4),S->shot); return; }
  S->refaz=k+1; /* a tecla solta volta a seguir a camada no proximo passo */
#if RADIO
  /* teclado trocando de conexao: o fabricante descarta o soltar. A camada nao pode ficar presa */
  if((B(MODO+4)&&B(MODO+0x1a)<=5)||B(MODO+0x1c)){
    for(u32 L=1;L<3;L++) if(S->held>>L&1&&S->pos[L]==k&&S->lay[L]==lay){ larga(L); marcas(); }
    if(!lay&&k<N){ S->tem[c]&=~(1<<r); S->fnp[c]&=~(1<<r); }
  }
#endif
}
/* no lugar da procura de fabrica: qual funcao esta tecla dispara */
static u32 sticky(u32 cod,u32 ap);
u32 procura(u32 cod,u32 r,u32 c,u32 ap){
  u32 k=c*6+r; if(c>20||r>5) return cod;
  u8 b=1<<r;
  if(!ap){
    if(S->tem[c]&b) cod=S->pres[k];
    S->tem[c]&=~b; S->fnp[c]&=~b; remarca(c,r);
    return S->armado?sticky(cod,0):cod;
  }
  u32 L=ativa(); S->fnp[c]&=~b;
  if(L){
    const u32*m=mapa(indice(L));
    if(L==S->lock&&k==S->home){ if(S->home0) cod=S->homec; }
    else if(m&&m[k]){ cod=m[k]; S->fnp[c]|=b; W(FN+8+r*4)|=1u<<c; }
  }
  /* tecla avancada apertada como simples continua simples ate soltar. No oficial, soltar a Fn antes dela podia deixa-la presa */
  if((u32)((B(TECLAS+k)&7)-1)<5&&simples_fn(c,r)){ S->fnp[c]|=b; W(FN+8+r*4)|=1u<<c; }
  S->pres[k]=cod; S->tem[c]|=b;
  gasta(cod,L);
  return modificador(cod)?sticky(cod,1):cod;
}
/* funcao 0a 01, em qualquer tecla, camada ou mapa */
void tecla_fn(u32 cod,u32 ap){
  u32 L=cod>>16&0xff,M=cod>>24; if(L>2||M>2) L=M=0;
  /* a Fn de fabrica numa tecla com MT, DKS ou TGL se soltava sozinha (ela desliga o modo da propria tecla): la vai pelo nosso caminho */
  u32 meu; if(ap) meu=S->evl||(u32)((B(TECLAS+S->ev)&7)-1)<5; else meu=S->l0&&S->held>>S->l0&1&&S->pos[S->l0]==S->ev;
  if(!L&&!M&&!meu){ /* igual ao fabricante */
    if(ap){ B(FN)|=2; S->top=3; S->shot=0; for(u32 i=0;i<S->nmt;i++) if(S->mt[i].e==2) B(TECLAS+0xf42+S->mt[i].k)=0; /* o fabricante soltaria o que esta seguro no tap/hold */ } else { B(FN)&=~2; cancela_longos(); }
    if(S->held|S->lock) marcas();
    return;
  }
  if(!L){ if(ap) S->l0=1+(B(PERFIL+5)&1); L=S->l0; }
  if(M==2){
    if(!ap) return;
    S->shot=0;
    if(S->lock==L){ S->lock=0; S->home=0xff; }
    else { S->lock=L; S->home=S->ev; S->homec=cod; S->home0=!S->evl; }
  } else if(ap){
    S->held|=1<<L; S->pos[L]=S->ev; S->lay[L]=S->evl; S->top=L; S->conta=0;
    S->cancela=S->shot==L; S->shot=0;
  } else {
    if(!(S->held>>L&1)||S->pos[L]!=S->ev) return;
    larga(L);
    if(M==1&&S->ult==S->ev&&!S->cancela&&S->conta<30){ S->shot=L; S->idade=0; }
  }
  marcas();
}
