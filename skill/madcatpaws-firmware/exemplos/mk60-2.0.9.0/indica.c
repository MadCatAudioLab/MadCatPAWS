/* Luz de indicacao (B): a do ../ae64-pro/luz.c, mais o padrao capturado e a ordem. Entra no lugar da chamada de luz_perfil; luz_roda continua a da v12.
   "Antes": enquanto a B toca, o resto fica apagado (menos o Caps ligado); depois a A entra aos poucos e, se for a capturada, do primeiro quadro. */
typedef struct { u32 inicio,ativo,rodando,proxima; } Luz; /* ativo: 1 tocando, 2 acabou e a A esta entrando */
#define L ((Luz*)LUZ_RAM)
#define Q1 ((volatile u32*)QUADRO)
#define Q2 ((volatile u32*)QUADRO2)
#define COR_MIN 0x1000000
#define CAPS_LIGADO (B8(0x2000a4ec,0)&2)
#define ENTRA 400 /* ms para a A acender */
static u32 max3(u32 v){ u32 a=v>>16&255,b=v>>8&255,c=v&255; if(b>a) a=b; return c>a?c:a; }
static void led(u32 i,u32 c,const volatile u32*fundo,u32 k){
  u32 e=W[31];
  if(e&255){ u32 q=Q2[i]; if(e>>24&1&&c==W[9+(B8(PERFIL,0)&3)]) c=q; else { u32 m=max3(q); c=peso(0,c,m+(m>>7)); } } /* arco-iris: so a primeira cor */
  Q1[i]=0xff000000|peso(fundo[i],c,k);
}
static void grupo(u32 c,const volatile u32*m,const volatile u32*fundo,u32 k){ for(u32 i=0;i<90;i++) if(m[i>>5]>>(i&31)&1) led(i,c,fundo,k); }
/* a tecla que tem a funcao deste perfil; a camada mais alta vence */
static void propria(u32 c,const volatile u32*fundo,u32 k){
  u32 cod=0xf205+B8(PERFIL,0),achou=0;
  for(int cam=3;cam>=0&&!achou;cam--) for(u32 i=0;i<90;i++) if(H16(MAPA,i/COL_LED*0x3c6+i%COL_LED*0x2e +(B8(PERFIL,1)*4+cam)*2)==cod){ led(i,c,fundo,k); achou=1; }
}
void indica(u32 agora){
  if(W32(EVENTOS)&0x78){ W32(EVENTOS)&=~0x78; L->inicio=agora; L->ativo=1; }
  u32 p=B8(PERFIL,0); if(p>=4) return;
  u32 c0=W[9+p],j=W[13+p],e=W[31],antes=W[8]>>2&1,t=agora-L->inicio,ativo=L->ativo; if(c0<COR_MIN){ L->ativo=0; return; }
  const volatile u32*g=&W[17+3*p],*fundo=(u32*)MOSTRADO;
  u32 sobe=j>>24,some=g[2]>>26&31,k=256; sobe=sobe==0?150:sobe==255?0:sobe*10; some=some==0?400:some==31?0:some*100;
  u32 cap=e>>26&1,b=cap?padrao_b(p):0,ve=0,tot=0,ef=e&255,d=(e>>8&255)*100; /* d = quanto dura; 0 = fica acesa */
  u32 n=j&127,fica=0,on=(j>>8&255)*10,off=(j>>16&255)*10,per=on+off,espera=(W[8]>>8&255)*100;
  if(cap){ if(b){ ve=(W[8]>>18&63)*2; ve=ve?vel50(ve):50; tot=volta(b,AREA(p)+TAM-8); } if(!tot){ L->ativo=0; return; } d=tot*50/ve; }
  else if(!ef){ if(!n||!per) antes=0; fica=j>>7&1; if(sobe>on) sobe=on; d=n==127?0:n*per; if(d) d=d-off+(fica?0:some); }
  /* a vez da A */
  if(antes&&ativo){
    u32 fim=d?d:espera?espera:2000,kA=t<fim?0:(t-fim)*256/ENTRA; if(kA>256) kA=256;
    if(!kA) fundo=PRETO;
    if(t<fim) X->fase=0;
    if(kA<256) for(u32 i=0;i<90;i++) if(i!=45||!CAPS_LIGADO) Q1[i]=0xff000000|peso(0,((u32*)MOSTRADO)[i],kA*kA>>8); /* de MOSTRADO: o motor nao redesenha Q1 a cada quadro */
    if(ativo==2&&kA==256) L->ativo=0;
  }
  if(ativo==2) ativo=0;
  if(cap||ef){
    if(d&&!ativo) return;
    if(d&&t>=d){ L->ativo=antes?2:0; return; }
    if(t<sobe) k=t*256/sobe; else if(d){ if(some>d/2) some=d/2; if(d-t<some) k=(d-t)*256/some; }
  } else {
    if(n!=127&&!ativo) goto parou;
    if(!per||!n) goto acabou;
    if(n!=127&&t>=n*per-off){ u32 r=t-(n*per-off); if(fica||r>=some) goto acabou; k=(some-r)*256/some; goto acende; }
    u32 i=t/per,x=t%per;
    if(x<on){ if(x<sobe){ if(i) fundo=PRETO; k=x*256/sobe; } }
    else { fundo=PRETO; x-=on; if(some>off) some=off; k=x<some?(some-x)*256/some:0; }
    goto acende;
    acabou: L->ativo=antes?2:0; parou: if(!fica) return;
  }
acende:
  k=k*k>>8; /* ao quadrado: o olho ve a subida por igual */
  if(cap){ Quadro o; acha(b,t*ve/50,&o); for(u32 i=0,q=0;i<90;i++) if(TEM(&o,i)){ u32 c=mistura(&o,q++); if(i!=45||!CAPS_LIGADO) Q1[i]=0xff000000|peso(fundo[i],c,k); } return; }
  { u32 z=g[2]; if(g[0]|g[1]|(z&0x3ffffff)) grupo(c0,g,fundo,k); else z=1u<<31; if(z>>31) propria(c0,fundo,k); }
  for(u32 i=32;i<44;i+=4) if(W[i]>=COR_MIN) grupo(W[i],&W[i+1],fundo,k);
}
