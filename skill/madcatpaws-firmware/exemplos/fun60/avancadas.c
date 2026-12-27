/* SOCD, Rappy Snappy, tap/hold avancado e sticky keys (v2).
   O acionamento e o Rapid Trigger continuam sendo os da rotina de tecla simples do fabricante: ela roda "muda" e diz se a tecla esta apertada; aqui so se decide o que sai. */

/* ---- fila: uma mudanca por relatorio, na ordem em que as teclas foram usadas ---- */
static void portao(void){ S->porta=(S->qn?2:0)|(S->dep?4:0); }
static void solta_presos(u32 m){ for(u32 i=0;i<8;i++) if(m>>i&1) executa((0xe0+i)<<16,0); }
static void tira(void){
  Ev e=S->q[S->qi]; S->qi=(S->qi+1)%NQ; S->qn--;
  if(e.l==0xff) solta_presos(e.r);
  else { u32 n=S->nosso; S->repete=1; S->nosso=e.p>>1; evento_(e.c,e.r,e.l,e.p&1); S->repete=0; S->nosso=n; }
  portao();
}
static void entra(u32 r,u32 c,u32 l,u32 p){ if(S->qn==NQ) tira(); Ev*e=&S->q[(S->qi+S->qn)%NQ]; e->r=r; e->c=c; e->l=l; e->p=p; S->qn++; S->porta|=2; }
/* evento que o proprio patch manda */
static void manda(u32 k,u32 l,u32 p){
  u32 c=k/6,r=k%6; volatile u8*b=&B(BAIXO+l*0x15+c); if(p) *b|=1<<r; else *b&=~(1<<r);
  S->nosso++; evento_(c,r,l,p); S->nosso--;
}
/* ---- tap/hold. e: 1 apertada sem decidir, 2 segurando, 3 esperando o segundo toque, 5 segundo toque apertado ---- */
static const u8* gravada_mt(u32 k){ const u8*o; return (B(TECLAS+k)&7)==3&&(o=opcoes(k))&&o[0]==2?o:0; }
static const u8* nossa_mt(u32 k){ return simples_fn(k/6,k%6)?0:gravada_mt(k); }
static Mt* acha(u32 k){ for(Mt*m=S->mt;m<S->mt+S->nmt;m++) if(m->k==k) return m; return 0; }
static void tira_mt(Mt*m){ Mt*u=&S->mt[--S->nmt]; for(;m<u;m++) *m=m[1]; }
static void conta_dep(void){ u32 n=0; for(Mt*m=S->mt;m<S->mt+S->nmt;m++) n+=m->e&1&&m->e<5; S->dep=n; portao(); }
static void solta_lados(u32 k,u32 l){ for(;l<3;l++) if(B(BAIXO+l*0x15+k/6)>>k%6&1) manda(k,l,0); }
static u32 lado(u32 k){ return !W(MAPARAM+k*4); } /* sem funcao no segurar: repete a do toque */
static void toca(u32 k){ manda(k,1,1); u32 c=k/6,r=k%6; B(BAIXO+0x15+c)&=~(1<<r); entra(r,c,1,2); }
static void segura(Mt*m){ u32 k=m->k; m->e=2; conta_dep(); manda(k,lado(k),1); }
/* outra tecla foi apertada: resolve antes dela o que estava em aberto. Devolve se mandou alguma coisa */
static u32 outra(u32 k){
  u32 fez=0;
  for(u32 i=0;i<S->nmt;i++){
    Mt*m=&S->mt[i]; u32 q=m->k; if(q==k) continue;
    if(m->e==3){ tira_mt(m); i--; conta_dep(); toca(q); fez=1; }
    else if(m->e==1){ const u8*o=opcoes(q); if(o&&o[1]&1){ segura(m); fez=1; } }
  }
  return fez;
}
/* todo evento de tecla passa por aqui antes de tudo. Devolve 1 para o firmware parar */
u32 evento(u32 r,u32 c,u32 ap,u32 lay){
  if(!S->repete){
    u32 p=S->porta;
    if(p&1) return 1;
    if(!S->nosso){
      if(!lay){ poe(S->fis,c,r,ap); if(!ap&&S->nmt){ Mt*m=acha(c*6+r); if(m&&m->e!=3){ tira_mt(m); conta_dep(); solta_lados(c*6+r,1); } } }
      if(p&4&&ap&&outra(c*6+r)) p=2;
    }
    if(p&2){ entra(r,c,lay,ap|(S->nosso?2:0)); return 1; }
  }
  registra(r,c,ap,lay);
  return 0;
}
static u32 curso(u32 k){ return H(TECLAS+0xfc0+k*2); } /* da leitura anterior, na tecla que esta sendo lida */
static u32 aciona(u32 r,u32 c){ /* a rotina de tecla simples, muda. Devolve se a tecla esta apertada */
  volatile u8*b=&B(BAIXO+c); u32 m=1<<r,sai=*b&m,p=S->porta;
  if(!curso(c*6+r)) S->fis[c]&=~m; /* estava toda em cima: marca velha, de quando trocou de perfil ou de camada */
  if(S->fis[c]&m) *b|=m; else *b&=~m;
  S->porta=1; F(f_simples,void(*)(u32,u32))(r,c); S->porta=p;
  u32 x=*b&m; *b=(*b&~m)|sai; if(!x&&S->fis[c]&m) S->refaz=c*6+r+1;
  poe(S->fis,c,r,x); return !!x;
}
void tecla_mt(u32 r,u32 c){
  u32 k=c*6+r; const u8*o=nossa_mt(k); Mt*m;
  if(!o){ F(f_mt,void(*)(u32,u32))(r,c); return; }
  u32 antes=bit(S->fis,c,r)&&curso(k),x=aciona(r,c);
  if(W(CURSOAGORA)>0x1e) B(TECLAS+k+0xf42)=6; /* o contador de tempo do MT de fabrica fica parado */
  if(x==antes) return;
  m=acha(k);
  if(x){
    if(S->dep) outra(k); m=acha(k);
    if(m&&m->e==3){ m->e=5; conta_dep(); manda(k,2,1); return; }
    if(m||S->nmt==NMT) return;
    m=&S->mt[S->nmt++]; m->k=k; m->e=1; m->t=S->t; conta_dep(); return;
  }
  if(!m) return;
  u32 e=m->e;
  if(e==1&&o[1]&2){ m->e=3; m->t=S->t; return; }
  tira_mt(m); conta_dep();
  if(e==1) toca(k); else solta_lados(k,0);
}
/* ---- sticky keys: o modificador tocado sozinho so e solto depois da proxima tecla, ou quando o tempo acaba ---- */
static u32 ms(const u8*p){ return (p[0]|p[1]<<8)/5; }
static u32 sticky(u32 cod,u32 ap){
  const u8*o=opcoes(N); u32 i=(cod>>16)-0xe0,b=1<<i; if(!modificador(cod)||!o) return cod;
  if(ap){ if(o[0]&b&&!S->nosso&&!(B(TECLAS+S->ev)&7)){ S->armado|=b; S->virt&=~b; S->hora[i]=S->t; S->pv=B(PERFIL)&3; } return cod; }
  if(!(S->armado&b)) return cod;
  S->armado&=~b;
  if((u16)(S->t-S->hora[i])>=ms(o+2)) return cod;
  S->virt|=b; return 0;
}
static void vira_presos(void){ S->armado=0; if(S->virt){ entra(S->virt,0,0xff,0); S->virt=0; } }
/* ---- a cada 5 ms, no laco principal: o tempo das teclas ---- */
static void rato_anda(void);
void tempo(void){
  if(!B(TIQUE)) return;
  F(f_tempo,void(*)(void))();
  S->t++;
  if(S->anda) rato_anda();
  if(S->nmt) for(u32 i=0;i<S->nmt;i++){
    Mt*m=&S->mt[i]; u32 k=m->k,e=m->e; const u8*o=nossa_mt(k); u32 dt=(u16)(S->t-m->t);
    if(!o){ /* trocou de perfil, de camada ou de ajuste no meio */
      if(e==2&&gravada_mt(k)) continue; /* a Fn entrou por cima: o que ja esta seguro fica ate soltar */
      tira_mt(m); i--; conta_dep(); if(e==3) toca(k); else solta_lados(k,!(B(TECLAS+k)&7)); /* virou tecla simples: a rotina dela solta a principal */
    }
    else if(e==1){ if(dt>=ms(o+2)) segura(m); }
    else if(e==3&&dt>=ms(o+4)){ tira_mt(m); i--; conta_dep(); toca(k); }
  }
  if(S->virt){ const u8*o=opcoes(N); u32 s=0; for(u32 i=0;i<8;i++) if(S->virt>>i&1&&(!o||(B(PERFIL)&3)!=S->pv||(u16)(S->t-S->hora[i])>=ms(o+2))) s|=1<<i;
    if(s){ S->virt&=~s; if(S->qn) entra(s,0,0xff,0); else solta_presos(s); } }
  if(S->qn){ if(!(B(FILA)&0x61)||++S->qe>10){ S->qe=0; tira(); } }
}
/* ---- SOCD e Rappy Snappy ---- */
static int no_fundo(u32 k,u32 x,u32 ja){ u32 m=H(CURVAS+(B(TECLAS+0x2cbd+k)<<12)+0xffc)-H(TECLAS+0x1626+k*2); return ja?x*25>=m*24:x*50>=m*49; } /* entra em 98% do curso, sai em 96% */
static u32 parceira(u32 k){ return B(TECLAS+0x15a8+k)*6+B(TECLAS+0x152a+k); }
void tecla_par(u32 r,u32 c){
  u32 k=c*6+r,o=parceira(k),lo=k<o?k:o; const u8*g=opcoes(lo);
  /* sem opcoes nossas para este par: a rotina de fabrica (a ultima vence) */
  if(!g||g[0]!=1||o>=N||o==k||g[1]!=(k<o?o:k)||(B(TECLAS+o)&7)!=7||parceira(o)!=k){ F(f_par,void(*)(u32,u32))(r,c); return; }
  u32 co=o/6,ro=o%6,antes=bit(S->fis,c,r)&&curso(k),a=aciona(r,c),so=simples_fn(co,ro),b=!so&&bit(S->fis,co,ro)&&curso(o);
  if(!a&&!antes&&!(B(BAIXO+c)>>r&1)) return;
  u32 lc=lo/6,lr=lo%6,m=g[2],w=bit(S->vez,lc,lr)==(k==lo),ek=a,eo=b;
  if(a&&!antes&&S->dep&&outra(k)) S->porta|=2; /* sai depois do que o tap/hold acabou de mandar */
  if(a!=antes){ if(!a) w=0; else if(!b||m!=4) w=1; }
  if(a&&b){
    u32 x=W(CURSOAGORA),y=curso(o),mg=g[4]|g[5]<<8;
    if(m==4){ if(x>y+mg) w=1; else if(y>x+mg) w=0; }
    if(m==0||m==4){ ek=w; eo=!w; } else if(m==3) ek=eo=0; else { ek=(m==1)==(k==lo); eo=!ek; }
    if(g[3]&1){ u32 f=bit(S->fundo,lc,lr); f=no_fundo(k,x,f)&&no_fundo(o,y,f); poe(S->fundo,lc,lr,f); if(f) ek=eo=1; }
  } else poe(S->fundo,lc,lr,0);
  poe(S->vez,lc,lr,w==(k==lo));
  u32 sk=B(BAIXO+c)>>r&1,sj=B(BAIXO+co)>>ro&1;
  /* solta a que perde antes de apertar a que ganha */
  if(!so&&sj&&!eo) manda(o,0,0);
  if(sk&&!ek) manda(k,0,0);
  if(!sk&&ek) manda(k,0,1);
  if(!so&&!sj&&eo) manda(o,0,1);
}
