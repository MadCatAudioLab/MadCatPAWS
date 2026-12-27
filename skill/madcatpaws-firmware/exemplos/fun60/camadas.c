/* Camadas Fn1, Fn2 e Fn3, so de cada perfil. Codigos: 0a 01 L M -> L: 0 Fn1 (a tecla Fn que ja vem no teclado), 1 Fn2, 2 Fn3; M: 0 momentary, 1 one-shot, 2 toggle.
   Perfil sem setor nosso = padrao: a Fn1 traz o mapa de fabrica, a Fn2 e a Fn3 vem vazias. */
static void copia(void*d,const void*o,u32 n){ u32*a=d; const u32*b=o; for(n>>=2;n;n--) *a++=*b++; }
static const u32* mapa(u32 L){
  u32 p=B(PERFIL)&3,s=B(PERFIL+4)>>1&3,q=L==3?FN3+p:p; if(s>1) return 0;
  if(!tem_setor(q)) return L==1?(const u32*)(FABRICA+s*0x400):0;
  return (const u32*)(setor(q)+s*0x400+(L==2?0x200:0));
}
/* funcao da tecla na camada L; vazia = a da camada anterior, Fn3 -> Fn2 -> Fn1 -> principal (0), como no MK60. A tecla que nao faz nada e 0a 0b */
static u32 funcao(u32 L,u32 k){ for(;L;L--){ const u32*m=mapa(L); if(m&&m[k]) return m[k]; } return 0; }
/* camada em uso: 0 nenhuma, 1 a 3 */
static u32 ativa(void){
  u32 h=S->held;
  if(h){ if(h>>S->top&1) return S->top; return h&8?3:h&4?2:1; }
  return S->shot?S->shot:S->lock;
}
/* teclas apertadas, tambem as que perderam o par ou esperam o tap/hold: nao mudam de papel no meio */
static u32 presas(u32 c){ return B(BAIXO+c)|B(BAIXO+0x15+c)|B(BAIXO+0x2a+c)|B(BAIXO+0x3f+c)|S->fis[c]; }
/* marca = a tecla se comporta como tecla simples (sem MT, DKS, TGL), como o fabricante faz na Fn */
static void marca(u32 c,u32 r,u32 L){
  u32 k=c*6+r,x=bit(S->fnp,c,r);
  if(!x&&L&&k!=S->home&&k!=S->pos[1]&&k!=S->pos[2]&&k!=S->pos[3]) x=!(presas(c)>>r&1)&&funcao(L,k);
  volatile u32*v=&W(FN+8+r*4); if(x) *v|=1u<<c; else *v&=~(1u<<c);
}
__attribute__((optimize("O2"))) static void marcas(void){
  u32 L=ativa(),v[6]={0,0,0,0,0,0},t[21],c,r; for(c=0;c<21;c++) t[c]=0;
  for(;L;L--){ const u32*m=mapa(L); if(m) for(c=0;c<21;c++) for(r=0;r<6;r++) if(*m++) t[c]|=1u<<r; }
  for(c=0;c<21;c++){
    u32 x=t[c],b=1u<<c; if(x) x&=~presas(c);
    x|=S->fnp[c]; for(r=0;x;r++,x>>=1) if(x&1) v[r]|=b;
  }
  u32 e[4]={S->home,S->pos[1],S->pos[2],S->pos[3]};
  for(c=0;c<4;c++) if(e[c]<N&&!bit(S->fnp,e[c]/6,e[c]%6)) v[e[c]%6]&=~(1u<<e[c]/6);
  for(r=0;r<6;r++) W(FN+8+r*4)=v[r];
}
static void remarca(u32 c,u32 r){ marca(c,r,ativa()); }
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
    for(u32 L=1;L<4;L++) if(S->held>>L&1&&S->pos[L]==k&&S->lay[L]==lay){ larga(L); marcas(); }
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
    u32 x;
    if(L==S->lock&&k==S->home){ if(S->home0) cod=S->homec; }
    else if((x=funcao(L,k))){ cod=x; S->fnp[c]|=b; W(FN+8+r*4)|=1u<<c; }
  }
  /* tecla avancada apertada como simples continua simples ate soltar. No oficial, soltar a Fn antes dela podia deixa-la presa */
  if((u32)((B(TECLAS+k)&7)-1)<5&&simples_fn(c,r)){ S->fnp[c]|=b; W(FN+8+r*4)|=1u<<c; }
  if((cod&0xffff)==0xb0a) cod=0; /* "trocar Fn1/Fn2" do fabricante: nao existe mais */
  S->pres[k]=cod; S->tem[c]|=b;
  gasta(cod,L);
  return modificador(cod)?sticky(cod,1):cod;
}
/* funcao 0a 01, em qualquer tecla, camada ou mapa */
void tecla_fn(u32 cod,u32 ap){
  u32 L=(cod>>16&0xff)+1,M=cod>>24; if(L>3||M>2){ L=1; M=0; }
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
