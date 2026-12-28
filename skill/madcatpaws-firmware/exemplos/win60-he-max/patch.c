/* Funcoes MadCatPAWS no WIN 60 HE MAX 1.1.1. A varredura deste firmware refaz o relatorio inteiro a cada volta: aqui so se decide o que esta apertado agora. */
#include "alvo.h"
#define VERSAO 12
/* 1 tap/hold, 2 sticky, 4 mouse, 8 luz (Caps e teclas), 16 camadas corrigidas, 32 one-shot, 64 sem o conjunto do Mac e perfil na hora, 128 toggle, 256 luz com 4 cores e efeitos, 512 cores ao vivo do computador, 1024 SOCD e RS sem espera, 2048 leitura das cores dos LEDs, 4096 curva de switch escolhida, 8192 filtro do sensor pelo ruido, 16384 Rapid Trigger normal (modo 3 da tecla), 32768 quadro inteiro dos LEDs numa resposta so */
#define FUNCOES 0xffff
#define MAGICA 0x3157434d
/* ---- ajustes: uma pagina de 64 palavras por perfil e uma geral ---- */
static u32 pagina(u32 g){ return FLASH+(g?4u:(u32)(PERFIL&3))*0x100; }
static __attribute__((noinline)) u32 aj(u32 g,u32 i){ u32 p=pagina(g); return W32(p)==MAGICA?W32(p+4*i):0; }
/* perfil: 1 sticky, 2 Caps, 3 cor 1 e bandeiras, 4 ritmo, 5 a 8 teclas, 9 a 12 e 13 a 16 qual das 4 cores, 17 a 19 cores 2 a 4, 20 efeito, 21 subida, 22 a 25 teclas de SOCD em que as duas valem no fundo (bit = linha x 21 + coluna, nas duas do par) */
#define A_STICKY aj(0,1)
#define A_CAPS aj(0,2)
#define A_LUZ aj(0,3)
#define A_RITMO aj(0,4)
#define A_EFEITO aj(0,20) /* efeito (0 piscar, 1 estatico, 8 a 16 do teclado), velocidade, 1 = cores do efeito | 2 = sentido, duracao em 100 ms */
#define A_MOUSE aj(1,1)
#define A_SWITCH aj(1,2)   /* curso em micrometros | coeficiente << 16 (os mesmos numeros da familia v2); 0 = a curva 3 de fabrica, que e igual a 1 */
static void guarda(u32 g,u32 i,u32 v){
  u32 b[64],p=pagina(g),bom=W32(p)==MAGICA; if(bom&&W32(p+4*i)==v) return;
  for(u32 n=0;n<64;n++) b[n]=bom?W32(p+4*n):0;
  b[0]=MAGICA; b[i]=v; APAGA256(p); GRAVA256(p,b);
}
static __attribute__((noinline)) void acende(void){ P->luzt=TICK(); P->luzon=1; }
/* curva do switch escolhido, no lugar da 3: 65 pontos, com reta entre eles. Lei do ima, a mesma conta da familia v2: curso x (1 - raiz(c / (c + p))) / (1 - raiz(c / (c + 1))) */
static u32 raiz(u32 v){ u32 r=0; for(u32 b=1u<<15;b;b>>=1) if((r|b)*(r|b)<=v) r|=b; return r; }
static __attribute__((noinline)) u32 parte(u32 c,u32 i){ return 65536-raiz((c<<15)/(c+i*1024)<<17); }
static __attribute__((noinline)) void curva(void){
  u32 v=A_SWITCH,m=v&0xffff,c=v>>16; volatile u16*t=CURVA_X; P->crv=1; t[64]=0; if(m<1000||m>5000||c<1000) return;
  u32 z=parte(c,64); t[0]=0; for(u32 i=1;i<65;i++) t[i]=(parte(c,i)*m+z/2)/z; /* o ultimo por fim: e ele que liga a curva */
}
/* cores ao vivo do computador (OpenRGB): [primeira tecla (linha x 21 + coluna) ou FF = mostrar, quantas, R G B...]. Ficam no quadro que o firmware ja usa; 3 s sem envio e o efeito volta */
static u32 vivo(void){ return P->pcv&&TICK()-P->pct<3000; }
/* comando 62: o que os LEDs estao mostrando, o quadro inteiro numa resposta so (4 pacotes), para o app nunca juntar pedacos de quadros diferentes:
   [numero do quadro, bandeiras da luz, brilho 0 a 4, hora em que foi aos LEDs (ms, 2 bytes), idade em ms ate 254 (255 = ainda sem copia deste quadro: pedir de novo), R G B de cada LED, 4D].
   Quem le o que foi montado para os LEDs (1 byte por bit: F8 = 1, C0 = 0; ordem G R B) e a tarefa de luz, depois de mandar o quadro, e so enquanto o app estiver perguntando. A leitura das teclas so copia o resultado. A copia mora na sobra do buffer dos LEDs; o apagar geral de fabrica passa por cima dela, e ai a marca some */
static void leds(u8*b){
  u32 v=*COPIA==MAGICA,h=Q->hora,i=TICK()-h,k=(5+3*LEDS)/4; volatile u32*c=COPIA+1; u32*d=(u32*)(b+8);
  Q->pede=50; while(k--) *d++=v?*c:0,c++;
  b[4]=Q->n; b[5]=B8(0x20002e88u); b[6]=B8(0x20002e8cu); b[7]=h; b[8]=h>>8; b[9]=!v||Q->muda?255:i>254?254:i;
  b[10+3*LEDS]=0x4d; b[0]=0x5c; b[1]=7+3*LEDS; b[2]=62|0x80; b[3]=(u8)(53+0x5c+7+3*LEDS+(62|0x80)+0x4d);
}
/* no fim da montagem, no lugar da chamada que manda o quadro aos LEDs */
void enviou(u32 a,u32 n){
  ((void(*)(u32,u32))0x112f6)(a,n);
  Q->muda=1; Q->hora=TICK(); Q->n++; *COPIA=0;
  if(Q->pede){
    Q->pede--; const volatile u32*q=(const volatile u32*)ENVIO; volatile u8*s=(volatile u8*)COPIA+6;
    for(n=0;n<LEDS;n++,s+=3){ u32 v=0; for(u32 k=0;k<6;k++) v=v<<4|((*q++>>3&0x01010101)*0x08040201>>24); s[0]=v>>8; s[1]=v>>16; s[2]=v; }
    *COPIA=MAGICA;
  }
  Q->muda=0;
}
/* a leitura das teclas tem prioridade maxima e recomeca a cada tique do sistema (1/3937 s). Quando ela ocupa quase o tique inteiro, a luz fica quase sem processador e os LEDs param (medido: 58 ms sem quadro).
   Com um quadro atrasado de 6 a 100 ms, uma volta sim, outra nao, descansa um tique a mais. No firmware de fabrica a mesma carga ja passava de um tique em todas as voltas */
void folga(u32 n,u32 agora){ if(PROXIMO&&agora-PROXIMO-6<94&&(Q->vez^=1)) n=2; ((void(*)(u32))0x77b4)(n); }
/* ritmo: de fabrica o quadro seguinte era marcado a partir de agora, e a tarefa acordava de 5 em 5 ms: o intervalo variava com o que o teclado estivesse fazendo.
   Aqui a hora do quadro seguinte sai da hora do anterior, no intervalo que o de fabrica da em media (multiplo de 5: 20 ms nos efeitos), e a tarefa acorda nela. A velocidade dos efeitos nao muda */
void agenda(u32 p){ u32 t=TICK(),n=PROXIMO; p=(p+4)/5*5; if(t-n>=p) n=t; PROXIMO=n+p; }
void dorme(void){ int d=PROXIMO?(int)(PROXIMO-TICK()):5; ((void(*)(u32))0x77be)(d<1?1:d>5?5:d); }
void aovivo(u8*b){
  if(b[2]==62){ leds(b); return; }
  u32 i=b[4],n=b[5]>19?19:b[5]; volatile u32*q=(volatile u32*)QUADRO;
  if(!vivo()) for(u32 k=0;k<TECLAS;k++) q[k]=0;
  P->pct=TICK(); P->pcv=1;
  if(i<TECLAS) for(u8*c=b+6;n--&&i<TECLAS;c+=3) q[i++]=0xff000000|c[0]<<16|c[1]<<8|c[2];
  else P->pcn=1;
  b[0]=0x5c; b[1]=1; b[2]=61|0x80; b[4]=0x4d; b[3]=(u8)(53+0x5c+1+(61|0x80)+0x4d);
}
/* comando 60: [0 le | 1 grava, indice, 4 bytes]. 1 a 15 = perfil atual, 17 a 31 = geral, 0x40 = versao, 0x41 = testar a luz, 0x81 a 0xbf = palavra 1 a 63 do perfil atual.
   [2 le | 3 grava, posicao (linha x 21 + coluna), tempo e opcoes, toque duplo] = os dois ultimos campos do MT, que o comando 35 do firmware corta em 1 byte */
void comando(u8*b){
  u32 op=b[4],i=b[5],v=b[6]|b[7]<<8|b[8]<<16|(u32)b[9]<<24,g=0,w=i&63,ok=1;
  if(op>1){ if(i<TECLAS){ if(op==3){ CAMPO(2,i)=v; CAMPO(3,i)=v>>16; W32(GP-0x69c)|=0x20000; /* salva sozinho, como os outros comandos */ } v=CAMPO(2,i)|(u32)CAMPO(3,i)<<16; } else ok=0; }
  else if(i==0x40) v=VERSAO|FUNCOES<<8;
  else if(i==0x41) acende();
  else { if(i<32){ g=i>>4; w=i&15; } else if(i>>6!=2) w=0;
    if(w){ if(op==1){ guarda(g,w,v); if(g) curva(); } v=aj(g,w); } else ok=0; }
  for(u32 n=0;n<64;n++) b[n]=0;
  b[0]=0x5c; b[1]=7; b[2]=60|0x80; b[4]=op; b[5]=i; b[6]=v; b[7]=v>>8; b[8]=v>>16; b[9]=v>>24; b[10]=ok?0x4d:0;
  b[3]=53+0x5c+7+(60|0x80)+b[10];
}
/* ---- codigos ---- */
static __attribute__((noinline)) u32 resolve(u32 k,u32 l){ u32 c; do c=CAM(l,k); while(c==1&&l--); return c; }
static __attribute__((noinline)) u32 da_camada(u32 k,u32 l){ while(l){ if(CAM(l,k)!=1) return 1; l--; } return 0; } /* a camada tem funcao propria para esta tecla? */
static u32 fnde(u32 c){ return c-0xf001<3?c&3:0; }               /* momentary: F001 a F003 */
static u32 liga(u32 c){ return c-0xf011<3||c-0xf021<3; }          /* one-shot: F011 a F013; toggle: F021 a F023 */
static int modificador(u32 c){ return c-0xe0<8?(int)(c&7):-1; }
static u32 avancado(u32 k){ return MODO(k)==3&&(CAMPO(2,k)>>8||CAMPO(0,k)>>12==15||CAMPO(1,k)>>12==15); }
static __attribute__((noinline)) u32 apertada(u32 k){ u32 s=EST(k); return s&&s!=11; }
/* 7301 a 7303 cliques, 7304 esq, 7305 dir, 7306 cima, 7307 baixo, 7308 e 7309 roda */
static u32 rato(u32 c,u32 st){
  if(c>>12!=7||!(A_MOUSE&0xffff)) return 0;
  u32 n=(c&15)-1; if(st!=11){ if(n<3) P->mb|=1<<n; else if(n<9){ n-=3; P->d[n>>1]+=n<4?(n&1?1:-1):(n&1?-1:1); } } return 1;
}
/* tecla de perfil: de fabrica so troca depois de 3 s segurando; aqui, na hora. A troca espera o comeco da proxima varredura, para nenhuma tecla sair com o mapa pela metade */
static __attribute__((noinline)) u32 perfil_de(u32 c){ return c==0xf10c?4:c-0xf108<3?c-0xf107:0; }
static __attribute__((noinline)) void manda(u32 c,u32 st,u8*m){ u32 p=perfil_de(c); if(p){ if(st==1){ P->troca=p; P->quer=1; } return; } if(rato(c,st)) return; PRESAS(0)&=~(1u<<20); DESPACHA(0,20,0,c,st,m); PRESAS(0)&=~(1u<<20); } /* pela posicao 0-20, que nao existe no teclado */
static void larga(u32 c,u8*m){ u32 t=c>>12; if(t&&t!=6) manda(c,11,m); } /* midia, mouse e funcoes ficam nas listas do firmware ate este aviso */
/* ---- sticky (comportamento do EPKL, de DreymaR; nenhum codigo dele) ---- */
static __attribute__((noinline)) void outra(u32 c,u32 t){ if(c<4||modificador(c)>=0) return; P->armados=0; if(P->virt&&!P->fase){ P->fase=1; P->stv=t; } }
static void sem_sticky(void){ P->armados=P->virt=P->fase=0; }
static u32 pulso(void){ return POLLING>=5?12:4; } /* o computador precisa ler pelo menos uma vez */
/* ---- camadas: a Fn segura vale sobre o one-shot, que vale sobre o toggle ---- */
static __attribute__((noinline)) u32 camada(void){ return P->fnk!=SEM?P->fnc:P->osl?P->osl:P->trv; }
static void aciona(u32 k,u32 c,u32 t){
  u32 n=c&3; sem_sticky();
  if(c&0x20){ P->trv=P->trv==n?0:n; P->trk=k; P->osl=0; } else { P->osl=P->osl==n?0:n; P->oslt=t; }
}
static void entra_fn(u32 k,u32 n){ P->fnc=n; P->fnk=k; P->osl=0; sem_sticky(); }
/* ---- toque: sai por alguns ms; quem apertar no meio espera a vez ---- */
static __attribute__((noinline)) void emite(u32 k,u32 t){
  u32 c=CAMPO(1,k);
  if(liga(c)) aciona(k,c,t);
  else if(c&&P->nfila<4){ P->fila[P->nfila]=c; P->nfila++; }
}
static void anda_fila(u32 t,u8*m){
  if(P->pfase==1){ if(t-P->pt>=pulso()){ larga(P->pcod,m); P->pfase=2; P->pt=t; } }
  if(P->pfase==2&&t-P->pt>=pulso()) P->pfase=0;
  if(!P->pfase&&P->nfila){ P->pcod=P->fila[0]; for(u32 i=1;i<4;i++) P->fila[i-1]=P->fila[i]; P->nfila--; P->pfase=1; P->pt=t; outra(P->pcod,t); if(P->pcod>>12==15) manda(P->pcod,1,m); }
  if(P->pfase==1&&P->pcod>>12!=15) manda(P->pcod,1,m);
}
static void fase(u32 k,u32 f){ P->est[k]=(P->est[k]&~7)|f; }
static __attribute__((noinline)) u32 cod_mt(u32 k){ u32 f=P->est[k]&7,c=f==4?CAMPO(3,k):CAMPO(0,k); return c?c:CAMPO(1,k); }
static __attribute__((noinline)) void ativa(u32 k,u32 f,u8*m){
  fase(k,f); u32 c=cod_mt(k),n=fnde(c),t=TICK();
  if(n) entra_fn(k,n); else if(liga(c)){ aciona(k,c,t); fase(k,6); } else if(c>>12==15) manda(c,1,m); else outra(c,t);
}
/* a Fn que esta tecla esta segurando agora, ou 0 */
static __attribute__((noinline)) u32 segura_fn(u32 k){
  u32 e=P->est[k],f=e&7; if(!apertada(k)) return 0;
  if(f) return f==2||f==4?fnde(cod_mt(k)):0;
  return e>>3&7?fnde(resolve(k,(e>>3&7)-1)):0;
}
/* teclas em uso (apertadas, soltando ou com algo pendente), em ordem, e as fileiras que a varredura de fabrica precisa olhar: as com tecla em uso ou com MT, TGL ou macro, que tem o que fazer mesmo com a tecla solta */
/* No lugar de 0x16db0: em que tecla da camada esta este codigo (linha<<5 | coluna, 255 = nenhuma). A varredura pergunta ate 9 vezes a cada tecla que muda; a de fabrica gastava o dobro */
u32 acha(const u16*m,u32 camada,u32 cod){
  if(cod&&camada<4){
    const u16*p=m+252+TECLAS*camada,*f=p+TECLAS,*c=p;
    for(;p!=f;p+=2){ if(*p==cod) goto sim; if(p[1]==cod){ p++; goto sim; } }
    goto nao;
sim:{ u32 k=p-c; return k/21<<5|k%21; }
  }
nao:return 255;
}
/* No lugar de 0x16fda: o estado cru de cada tecla (0x20007400) vira o estado da varredura (0x2000747e). O mesmo resultado; quatro teclas paradas de uma vez.
   Devolve 1 se algo mudou ou se ha tecla a despachar. junta.py compara com a de fabrica em todos os valores possiveis */
u32 junta(u32 col,u32 lin,u8*est,u8*st,const u32*tem,const u8*m){
  u32 r=0,ult=0,fora=H16(GP-0x6b4)?B8(GP-0x6b2):256; (void)col;(void)lin;
  for(u32 k=0;k<TECLAS;k++){
    if(!(k&3)) while(k<TECLAS-2&&!((*(u32*)(st+k)&0x3f3f3f3f)|*(u16*)(est+k)|*(u16*)(est+k+2)|(*(u32*)(m+0x5e8+k)&0x80808080))) k+=4;
    u32 v=st[k],a=v&63,n=0,l=k/21,c=k%21;
    if(!(tem[l]>>c&1)||(u8)(l<<5|c)==fora) continue;
    /* a = 3 bits da leitura anterior (x8) e 3 da de agora: solta, 1, 3 ou 7 = ate que ponto a tecla desceu */
    u32 f=v&0xc0;
    if(!a) n=0;
    else if(a==1) n=1,v|=0x80;
    else if(a==3||a==11) n=3,v|=0x40;
    else if(a==9) n=f&0x80?2:10,ult=1;
    else if(a==25||a==57) n=9,v&=~0x80;
    else if(a==27) n=f&0x40?4:8;
    else if(a==59) n=7,v&=~0x40;
    else if(a==63) n=6;
    else if((a&7)==7&&0x8b>>(a>>3)&1) n=5;
    else if(!(a&7)&&0x8a>>(a>>3)&1) n=11;
    if(v!=st[k]) st[k]=v;
    if(n!=est[k]) est[k]=n,r=1;
    if(m[0x5e8+k]&0x80) r=1;
  }
  if(ult) W32(GP-0x69c)|=4;
  return H16(GP-0x6b0)&15?1:r;
}
static u32 em_uso(u8*a){
  u32 n=0,o=0; const volatile u16*e=(const volatile u16*)0x2000747eu,*q=(const volatile u16*)P->est,*d=(const volatile u16*)(MAPA+0x5e8);
  for(u32 k=0;k<TECLAS;k+=2){
    u32 v=*e++|*q++,x=*d++&0x0f0f;
    if(v|x) for(u32 i=k;i<k+2;i++,v>>=8,x>>=8){ if(v&255) a[n++]=i; if(v&255||0x58>>(x&15)&1) o|=1<<i/21; }
  }
  P->ocup=o; return n;
}
void antes(u8*quadro){
  u8*m=quadro+0x6f,a[TECLAS]; u32 t=TICK(),k,p=P->troca,n_,i_;
  P->mb=0; for(k=0;k<3;k++) P->d[k]=0;
  P->quer=0;
  /* mudanca feita no app ha menos de 0,5 s ainda nao foi salva, e trocar de perfil a jogaria fora: a troca espera o laco salvar (o prazo dele mora na pilha, acima do quadro da varredura) */
  if(p&&!(W32(GP-0x69c)&0x20000)&&!W32((u32)quadro+PRAZO)){ P->troca=0; if(--p==PERFIL) acende(); else {
      for(k=0;k<TECLAS;k++){ u32 e=P->est[k],f=e&7; if(f==2||f==4||(!f&&e>>3&7)) larga(f?cod_mt(k):MODO(k)==3&&!da_camada(k,(e>>3&7)-1)?CAMPO(0,k):resolve(k,(e>>3&7)-1),m); } /* midia e mouse seguros soltam com o mapa antigo */
      if(P->pfase==1) larga(P->pcod,m);
      P->pfase=P->nfila=0; TROCA_PERFIL(p); } }
  /* outro perfil, outro mapa: tecla ja apertada nao vira a funcao nova; so a Fn que continua sendo Fn segue valendo */
  n_=em_uso(a);
#define USO for(i_=0;i_<n_&&(k=a[i_],1);i_++)
  if(P->perf!=PERFIL){ P->perf=PERFIL; P->osl=P->trv=0; USO if(P->est[k]&&!segura_fn(k)) P->est[k]=6; }
  anda_fila(t,m);
  /* 1. teclas que ja estavam em uso */
  USO{ u32 e=P->est[k]; if(!e) continue;
    u32 d=apertada(k),s=EST(k),f=e&7,dt=t-HORA(k);
    if(!f){
      if(d){ if(P->aux[k]&2) P->est[k]=P->aux[k]=0; continue; }
      if(e>>3&7&&!(P->aux[k]&2)){ P->aux[k]|=2; int i=modificador(resolve(k,(e>>3&7)-1));
        if(i>=0&&P->armados>>i&1){ P->armados&=~(1<<i); if(t-P->sth<(A_STICKY&0xffff)){ P->virt|=1<<i; P->fase=0; } } }
      if(!s) P->est[k]=P->aux[k]=0;
      continue;
    }
    u32 h=CAMPO(2,k),esp=(h>>8&127)*10;
    if(f==1){
      if(!d){ if(esp){ fase(k,3); HORA(k)=t; } else { emite(k,t); fase(k,5); } }
      else if(dt>=(h&255)*10) ativa(k,2,m);
    } else if(f==3){
      if(s==1||(d&&dt)){ if(dt<esp) ativa(k,4,m); else { emite(k,t); fase(k,1); HORA(k)=t; } }
      else if(dt>=esp){ emite(k,t); fase(k,5); }
    } else if(f==5){ if(!s||d) P->est[k]=P->aux[k]=0; }
    else if(!d){ if(f!=6){ u32 c=cod_mt(k); if(!fnde(c)) larga(c,m); } fase(k,5); }
    f=P->est[k]&7; if(f&1) P->quer=1;
  }
  /* 2. a Fn saiu: vale outra que ainda esteja segura */
  if(P->osl){ P->quer=1; if(t-P->oslt>=3000) P->osl=0; }
  if(P->fnk!=SEM&&!segura_fn(P->fnk)){ P->fnk=SEM; USO if(P->est[k]){ u32 n=segura_fn(k); if(n){ P->fnc=n; P->fnk=k; } } }
  /* 3. teclas novas: primeiro as Fn, para a tecla apertada junto ja sair na camada certa */
  for(u32 volta=0;volta<2;volta++) USO{
    if(!apertada(k)||P->est[k]&63) continue;
    if(P->trv&&k==P->trk){ P->trv=P->osl=0; P->est[k]=6; continue; } /* toggle ligado: a mesma tecla primeiro desliga */
    u32 vez=0,c,n,l,mt,cam;
    de_novo: cam=camada(); c=resolve(k,cam); mt=avancado(k)&&!da_camada(k,cam); n=mt?0:fnde(c); l=!mt&&liga(c);
    if(!vez){
      if(!volta&&!n&&!l) continue;
      if(!n&&!l&&modificador(c)<0) for(u32 g=0;g<n_;g++){ u32 j=a[g],f=P->est[j]&7; if(f==3){ emite(j,t); fase(j,5); } else if(f==1&&CAMPO(2,j)>>15) ativa(j,2,m); }
      if(P->nfila||P->pfase){ P->est[k]=64; P->quer=1; continue; } /* espera o toque sair */
      vez=1; goto de_novo; /* um MT pode ter ligado a Fn agora */
    }
    if(l){ aciona(k,c,t); P->est[k]=6; continue; }
    P->est[k]=(P->est[k]&64)|(cam+1)<<3|mt; P->aux[k]=0;
    if(mt){ HORA(k)=t; P->quer=1; P->osl=0; continue; }
    if(n){ entra_fn(k,n); continue; }
    int i=modificador(c);
    if(i>=0){ if(A_STICKY>>(16+i)&1&&!(P->virt>>i&1)){ P->armados|=1<<i; P->sth=t; } }
    else { outra(c,t); P->osl=0; }
  }
  if(P->nfila||P->pfase||P->troca) P->quer=1;
  W32((u32)quadro+0x10)=0; /* o firmware nunca ve camada ativa: as funcoes das camadas saem por aqui, senao ele so solta mouse e midia depois da Fn */
}
/* ---- SOCD (modo 8) e RS (modo 9), no lugar das rotinas de fabrica: sem a espera sorteada de 16 a 35 ms do SOCD e com margem no RS, que soltava as duas no empate ---- */
#define CURSO(k) H16(0x20003c9au+2*(k))  /* ao vivo, em micrometros */
/* SOCD: campo 12 = [modo 0 a 3; 1 = usa as funcoes dos campos 10 e 11]. A opcao do fundo mora na nossa pagina: no campo 12, o firmware oficial deixaria o par mudo. O fundo e o de fabrica do RS: 0,05 mm antes do fim do curso.
   aux: bit 2 = estava apertada, bit 3 = vale (a ultima apertada; no RS, a mais funda) */
static __attribute__((noinline)) u32 viva(u32 k,u32 o){
  u32 e=P->est[k],v=apertada(k)&&!(e&7)&&e>>3&7&&!da_camada(k,(e>>3&7)-1);
  if(!v) P->aux[k]&=~4; else if(!(P->aux[k]&4)){ P->aux[k]|=12; P->aux[o]&=~8; }
  return v;
}
static u32 par(u32 k,u32 pos,u32*x){
  u32 rs=MODO(k)==9,a=CAMPO(0,k),b=CAMPO(3,k),prim=a>>8==pos,o=rs?CAMPO(1,k)&255:prim?a&255:a>>8;
  if(!rs&&b>>8==1) *x=CAMPO(prim?1:2,k); /* funcoes escolhidas para o par */
  o=(o>>5)*21+(o&31); if(o>=TECLAS||o==k) return 1;
  u32 p=viva(k,o),q=viva(o,k); if(!p||!q) return 1;
  u32 v=P->aux[k]>>3&1; b&=255;
  u32 d=CURSO(k),e=CURSO(o);
  if(rs||aj(0,22+(k>>5))>>(k&31)&1){ P->quer=1; if(d>=3350&&e>=3350) return 1; } /* muda no meio do curso, sem ninguem mudar de estado: pede nova passada. As duas no fundo valem */
  if(!rs) return !b?v:b==1?prim:b==2?!prim:0;
  if(k<o&&(v?e>d+50:d>e+50)){ v^=1; P->aux[k]^=8; P->aux[o]^=8; } /* so a primeira do par decide, para as duas verem o mesmo */
  return v;
}
/* cada tecla, dentro da varredura: -1 = ja resolvida aqui; senao, o estado que o firmware deve ver */
int tecla(u32 l,u32 c,u32 s,u8*quadro){
  u32 k=l*21+c,e=P->est[k],f=e&7,cam=e>>3&7; u8*m=quadro+0x6f;
  if(f){ if(f==2||f==4){ u32 x=cod_mt(k); if(!fnde(x)&&s&&s!=11) manda(x,x>>12==15?5:s,m); } return s?-1:0; }
  if(!s) return 0;
  if(!cam) return -1;
  cam--; u32 x=resolve(k,cam),da=da_camada(k,cam),simples=!MODO(k)||da; if(e&64){ P->est[k]=e&~64; s=1; P->quer=1; }
  if(x>>12==15&&simples){
    if(!(x>>8&15)) return -1; /* Fn: tratada em antes() */
    if(!(P->aux[k]&1)){ P->aux[k]|=1; s=1; } else if(s==1) s=5;
    if(perfil_de(x)){ manda(x,s,m); return -1; }
    DESPACHA(l,c,0,x,s,m); return -1;
  }
  if(simples&&rato(x,s)) return -1;
  if(da){ DESPACHA(l,c,0,x,s,m); return -1; } /* a funcao da camada vale sobre a avancada da tecla */
  if((MODO(k)&14)==8){ u32 y=x,v=par(k,l<<5|c,&y); s=v?s:11; if(s!=11||y>>12!=6) DESPACHA(l,c,0,y,s,m); return -1; } /* atalho: basta nao por no relatorio */
  return s;
}
/* fim da varredura: devolve os modificadores do relatorio */
u32 fim(u8*quadro){
  u32 t=TICK(),m=quadro[0x6f]; P->mbot=P->mb; for(u32 i=0;i<3;i++) P->dir[i]=P->d[i];
  if(P->virt){
    if((P->fase&&t-P->stv>=pulso())||t-P->sth>=(A_STICKY&0xffff)) P->virt=P->fase=0;
    else P->quer=1;
    m|=P->virt;
  }
  return m;
}
u32 estados(void){ return VARRE_ESTADOS()|P->quer; }
/* ---- mouse: 1 = mandar o relatorio agora. De fabrica so cabe um codigo de mouse por vez (sem diagonal, sem clicar andando) e a velocidade e a do USB;
   com o DPI ajustado, tudo sai por aqui ---- */
u32 mouse(void){
  u32 fl=H16(REL)&0x20,a=A_MOUSE,b;
  if(!(a&0xffff)) return fl|(MOUSE_ANDA&1);
  if(!P->pend||!fl){
    u32 t=TICK(),dt=t-P->mt,min=POLLING>=6?8:4,vai=0; b=P->mbot!=P->sai[0]; P->pend=0;
    if(dt<min&&!b) return 0;
    if(dt>50) dt=min;
    P->mt=t; P->sai[0]=P->mbot;
    for(u32 i=0;i<3;i++){ int q=0,d=P->dir[i]; if(d){ u32 x=dt*(i<2?a&0xffff:a>>16&255)+P->resto[i]; q=x/1000; P->resto[i]=x%1000; if(q>127) q=127; if(q) vai=1; if(d<0) q=-q; } P->sai[1+i]=q; }
    if(!vai&&!b) return 0;
    P->pend=1;
  }
  for(u32 i=0;i<4;i++) B8(REL+0x25+i)=P->sai[i];
  H16(REL)|=0x20; return 1;
}
/* ---- luz ---- */
void caps(u32 c,u32 l){ u32 a=A_CAPS; PIXEL(c,l,a>>24?a|0xff000000:0xffffffff); }
/* cor escolhida para a tecla, com 1 no byte de cima; 0 = fora. Sem tecla escolhida, vale a que tem a funcao do perfil atual */
static u32 cor_de(u32 i){
  u32 w=i>>5,b=i&31,q=0,s;
  if(aj(0,5)|aj(0,6)|aj(0,7)|aj(0,8)) s=aj(0,5+w)>>b&1; else { s=0; for(u32 l=0;l<4;l++) s|=perfil_de(CAM(l,i))==PERFIL+1u; }
  if(!s) return 0;
  q=(aj(0,9+w)>>b&1)|(aj(0,13+w)>>b&1)<<1;
  return ((q?aj(0,16+q):A_LUZ)&0xffffff)|1<<24;
}
static u32 fica(void){ return A_LUZ>>25&1; }
/* a cada volta da tarefa de luz: acende mesmo com o RGB desligado, enquanto a luz do perfil estiver valendo */
u32 acesa(u32 b){
  if(!P->crv) curva();
  if(P->ultp!=PERFIL+1){ if(P->ultp) acende(); P->ultp=PERFIL+1; }
  u32 v=vivo(); if(!v) P->pcv=0;
  return (b&1)|v|(A_LUZ>>24&1&&(P->luzon||fica()));
}
#if COLUNAS==14
#define GUARDA(r,c) ((r)*14+(c))
#else /* 15 colunas nos mesmos 70 lugares: na ultima fileira so ha tecla em 0 a 2, 6 e 9 a 14 */
#define GUARDA(r,c) ((r)*15+((r)<4||(c)<3?(c):(c)<9?3:(c)-5))
#endif
static volatile u8*cor_b(u32 i){ u32 r=i/21-1,c=i%21,n=GUARDA(r,c); 
#ifdef WIN68
  if(n>=NCB+14) return CORES_C+3*(n-NCB-14);
#endif
  return n<NCB?(volatile u8*)(CORES_B+3*n):P->cb+3*(n-NCB); }
/* cor de um LED ao mandar o quadro: o quadro do efeito nao e tocado */
u32 pixel(const u32*p){
  u32 i=((u32)p-QUADRO)>>2,cor=LUZ_LIGADA||P->pcv?*p:0,l=A_LUZ;
  if(!(l>>24&1)||i<21||i>=TECLAS) return cor;
  u32 x=cor_de(i); if(!x) return cor;
  u32 t=TICK()-P->luzt,ef=A_EFEITO,fic=fica(),de=0,k=256;
  if(ef&255){
    if(!fic&&(!P->luzon||t>=(ef>>24)*100)){ P->luzon=0; return cor; }
    if((ef&255)>1){ volatile u8*b=cor_b(i); if(ef>>16&1) return 0xff000000|b[2]<<16|b[1]<<8|b[0]; k=b[2]; if((ef&255)>13){ if(b[1]>k) k=b[1]; if(b[0]>k) k=b[0]; } k++; } /* 8 a 13 sao de arco-iris, com brilho fixo: a onda vem de um canal */
  } else {
    u32 r=A_RITMO,n=r&255,on=(r>>8&255)*10,off=(r>>16&255)*10,some=(r>>24)*10,sobe=(aj(0,21)&255)*10,per=on+off,f; if(!n) n=1;
    f=n*per-off;
    if(!P->luzon||t>=f+(fic?0:some)){ if(!fic){ P->luzon=0; return cor; } }
    else if(t>=f){ de=cor; k=(some-(t-f))*256/some; }
    else { t%=per; if(t>=on) return 0; if(t<sobe) k=t*256/sobe; }
  }
  u32 v=0xff; for(int s=16;s>=0;s-=8){ int b=de>>s&255; b+=((int)(x>>s&255)-b)*(int)k>>8; v=v<<8|b; }
  return v;
}
static void permuta(void){ volatile u32*e=(volatile u32*)EFEITO; for(u32 i=0;i<18;i++){ volatile u32*a=e+(i<8?i:i+8); u32 x=*a; *a=P->ef[i]; P->ef[i]=x; } }
/* um passo do efeito da luz do teclado. Antes dele, um passo do efeito da luz do perfil, no mesmo quadro e com estado proprio */
u32 passo(u32 a,u32 vel,u32 dir,u32 br){
  if(vivo()) return 16;
  u32 ef=A_EFEITO,e=ef&255; volatile u32*q=(volatile u32*)QUADRO,*g=IMAGEM; volatile u32*E=(volatile u32*)EFEITO;
  if(e>7&&e<17&&A_LUZ>>24&1&&(P->luzon||fica())){
    u32 i; const u32*tab=(const u32*)(TABELA+8*e);
    if(a>6) for(i=0;i<TECLAS;i++) g[i]=q[i]; /* alguns efeitos partem do quadro anterior */
    permuta();
    if(P->ultef!=e){ P->ultef=e; u32 pal[8]; for(i=0;i<8;i++){ pal[i]=E[8+i]; E[i]=0; } for(i=16;i<26;i++) E[i]=0; E[0]=60; E[1]=50|20<<16; E[3]=1000; ((void(*)(u32))tab[0])(EFEITO); for(i=0;i<8;i++) E[8+i]=pal[i]; }
    ((void(*)(u32,u32,u32,u32,u32))tab[1])(B8(0x20001c61),B8(0x20001c62)&127,((ef>>8&255)+1)*2,ef>>16&2,EFEITO);
    permuta();
    for(i=21;i<TECLAS;i++) if(TEM_LED(i)){ u32 x=q[i]; volatile u8*b=cor_b(i); b[0]=x; b[1]=x>>8; b[2]=x>>16; }
    for(i=0;i<TECLAS;i++) q[i]=a>6?g[i]:0;
  }
  return PASSO(a,vel,dir,br);
}
/* entre um quadro e outro do efeito: enquanto a luz pisca, manda de novo o mesmo quadro */
void entre_quadros(u32 agora){ if(P->pcn){ P->pcn=0; MOSTRA(BRILHO()); } if(P->luzon&&A_LUZ>>24&1&&agora-P->luzq>=15){ P->luzq=agora; MOSTRA(BRILHO()); } }
