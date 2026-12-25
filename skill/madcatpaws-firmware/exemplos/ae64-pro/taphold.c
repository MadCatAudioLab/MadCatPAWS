/* Tap/hold avancado do MadCatPAWS (o mesmo da v10 do MK60), em C. So os enderecos mudam de um teclado para outro: ver alvo.h.
   Dados da tecla (16 bytes): toque, segurar, tempo, duplo, espera (2 bytes cada), opcoes (bit 0 = outra tecla conta como segurar), 0xA5, 0(4). Sem o 0xA5 roda o MT de fabrica.
   Estado (byte 0x3c, hora em 0x38): 0 parada, 1 apertada, 2 segurando, 3 esperando o segundo toque, 5 segundo toque apertado. */
#include "alvo.h"
typedef struct { u32 ultimo; u8 ini, n, pend, x; u32 ev[16]; } Fila;
#define Q ((Fila*)FILA)
/* MT_HORA_ZERO: firmwares com a passada previa do MT (MK60 2.0.9.0) tratam "fase 0 e hora diferente de 0" como um MT de fabrica pendente; la, tecla parada precisa ficar com a hora em 0 */
#ifdef MT_HORA_ZERO
#define PARADA(k) W32((k)+0x38)=0
#else
#define PARADA(k)
#endif
void cru_aperta(u32,u32); void cru_solta(u32,u32); void sticky_outra(u32); void sticky_volta(void);

/* FN_MODOS (v11, opcional: so com espaco no arquivo): Fn que liga com um toque. No campo "toque": 0xF11n = uma tecla e volta, 0xF12n = fica ate tocar de novo.
   Sem nada em "segurar" nem em "duplo" (v12), a tecla e so isso: liga ao apertar, e segurar nao muda nada. Com "segurar", e um tap/hold que a pessoa montou: liga ao soltar.
   Bit 0x40 do estado = a tecla que ligou continua apertada; 10 = ja desligou, espera soltar.
   Estado 6 = uma vez, 0x26 = trava, 7 = a tecla ja entrou, espera o relatorio sair, 8 = tocou de novo, espera soltar. Q->x: bits 4 e 5 = camada ligada pelo toque; bits 2 e 3 = perfil em que ligou; bit 0 = entrou tecla que nao e modificador */
#ifdef FN_MODOS
#define MARCA(c) if((c)>>12||((c)&0xff)-0xe0>7) Q->x|=1
static int macro(void){ u32 v=0; for(u32 p=MACROS_RAM;p<MACROS_RAM+256;p+=16) v|=B8(p,12); return v&1; } /* algum macro tocando? soltar a Fn agora cortaria o Alt de um Alt+0186 */
static int funcional(u32 c){ return (c>>4)-0xf11<2; }
/* desliga sem limpar a lista de teclas: para macro, troca de perfil e teclas que nao entram na lista */
static void larga(void){ u32 n=Q->x>>4; if(!n) return; Q->x=0; B8(CAMADAS,2+n)=0; for(n=3;n&&!B8(CAMADAS,2+n);) n--; B8(CAMADAS,0)=B8(CAMADAS,1)=n; W32(BANDEIRAS)|=1; }
static int alguma(u8*fn){ u8*k=(u8*)ESTADO; for(int i=LINHAS*COLUNAS;i;i--,k+=PASSO_ESTADO) if(k!=fn&&(u8)(B8(k,9)-1)<2) return 1; return 0; }
#else
#define MARCA(c)
#define macro() 0
#endif
static void aplica(u32 c,u32 dono,u32 solta){ if(solta) cru_solta(c,dono); else { MARCA(c); sticky_outra(c); cru_aperta(c,dono); } }
static void enfila(u32 c,u32 dono,u32 solta){
  u32 n=Q->n; if(n>=16){ aplica(c,dono,solta); return; }
  Q->ev[(Q->ini+n)&15]=(c&0xffff)|(dono&0xff)<<16|solta<<24; Q->n=n+1;
}
/* toda tecla passa por aqui: com fila em andamento, entra atras dela */
void aperta(u32 c,u32 d){ if(Q->n) enfila(c,d,0); else aplica(c,d,0); }
void solta(u32 c,u32 d){ if(Q->n) enfila(c,d,1); else cru_solta(c,d); }
/* a cada volta, antes do relatorio: tira um da fila, com 4 ms entre um e outro. Devolve a marca de relatorio pendente */
u32 drena(void){
  if(Q->n){ u32 t=TICK();
    if(t-Q->ultimo>=4){ u32 e=Q->ev[Q->ini&15]; Q->ultimo=t; Q->ini=(Q->ini+1)&15; Q->n--; aplica(e&0xffff,e>>16&0xff,e>>24); } }
#ifdef FN_MODOS
  if((Q->x>>2&3)!=B8(PERFIL,0)) larga(); /* trocou de perfil com a Fn ligada: volta para casa, porque no outro perfil a tecla pode nem ser Fn */
#endif
  sticky_volta();
  return B8(PENDENTE,0);
}
static void funcao(u32 c,u8*k,u32 est){ u8 v=B8(k,9); B8(k,9)=est; ((void(*)(u32,u8*))F_FUNCAO)(c,k); B8(k,9)=v; W32(BANDEIRAS)|=1; }
static void ativa(u32 c,u32 dono,u8*k){
  if(c>>12!=15) aperta(c,dono);
  else if((c>>8&15)!=1) funcao(c,k,1);
  else if((c&0xff)<4){ B8(CAMADAS,2+(c&0xff))=1; B8(CAMADAS,1)=c; W32(BANDEIRAS)|=0x20; }
}
static void toque(u32 c,u32 dono,u8*k){
  if(c>>12!=15){ enfila(c,dono,0); enfila(c,dono,1); }
  else if((c>>8&15)!=1){ funcao(c,k,1); funcao(c,k,11); }
}
/* tratador do MT. Devolve -1, ou a camada Fn que a varredura deve soltar. Com MT_NADA 0 em alvo.h, devolve 0, ou a camada + 1: menos bytes, e o gancho desconta 1 */
#ifndef MT_NADA
#define MT_NADA -1
#endif
int mt(u8*k,u8*d,u32 dono){
  if(B8(d,0x29)!=0xa5){ ((void(*)(u8*,u8*,u32))F_MT)(k,d,dono); return MT_NADA; }
  u32 t=TICK(),st=B8(k,9),e=B8(k,0x3c),dt=t-W32(k+0x38),c; int fora=st==0||st==11,ret=MT_NADA;
  if(e==0){ if(st==1){
#ifdef FN_MODOS
    c=H16(d,0x1e); if(funcional(c)&&!H16(d,0x20)&&!H16(d,0x24)){ e=0x40; goto liga; }
#endif
    comeca: e=1; W32(k+0x38)=t; Q->pend=1; } }
  else if(e==1){
    if(fora){ if(H16(d,0x24)){ e=3; W32(k+0x38)=t; Q->pend=1; } else { simples: e=0;
#ifdef FN_MODOS
      c=H16(d,0x1e); if(funcional(c)){ liga: larga(); ativa(0xf100|(c&3),dono,k); Q->x=(c&3)<<4|(B8(PERFIL,0)&3)<<2; W32(k+0x38)=t; e|=6|(c&0x20); } else
#endif
      toque(H16(d,0x1e),dono,k); } }
    else if(dt>=H16(d,0x22)){ e=2; c=H16(d,0x20); ativa(c?c:H16(d,0x1e),dono,k); }
  } else if(e==3){
    if(st==1){ if(dt<H16(d,0x26)){ e=5; ativa(H16(d,0x24),dono,k); } else { toque(H16(d,0x1e),dono,k); goto comeca; } }
    else if(dt>=H16(d,0x26)) goto simples;
  }
#ifdef FN_MODOS
  else if((e&15)==6){
    if(fora&&e&0x40){ e^=0x40; W32(k+0x38)=t; } /* soltou a tecla que ligou: os 3 s contam daqui */
    else if(!B8(CAMADAS,2+(Q->x>>4))){ Q->x=0; e=10; } /* a camada ja caiu por outro caminho */
    else if(st==1&&!(e&0x40)) e=8;
    else if(!(e&0x20)){
      if(Q->n||macro()||(!W32(QUANTAS)&&alguma(k))){ larga(); e=10; }
      else if(Q->x&1){ e=7; W32(k+0x38)=t; }
      else if(!(e&0x40)&&dt>=3000) goto tira;
    }
  } else if(e==7){ if(dt>=4) goto tira; }
  else if(e==8){ if(fora){ tira: e=10; ret=Q->x>>4; Q->x=0; ret=ret?ret+MT_NADA+1:MT_NADA; } }
  else if(e==10){ if(fora) e=0; }
#endif
  else if(fora&&!macro()){
    c=e==2?H16(d,0x20):H16(d,0x24); if(!c) c=H16(d,0x1e); e=0;
    if(c>>12!=15) solta(c,dono); else if((c>>8&15)!=1) funcao(c,k,11); else if((c&0xff)<4) ret=(c&0xff)+MT_NADA+1;
  }
  B8(k,0x3c)=e; if(e){ H16(k,0)|=0x80; W32(BANDEIRAS)|=1; } else { PARADA(k); }
  return ret;
}
static int nova(u8*k){ return (B8(k,0)&0x82)&&B8(k,9)==1&&B8(k,0x3c)!=1; }
/* antes da varredura: outra tecla foi apertada com um MT pendente? resolve antes de ela sair */
void pre(void){
  W32(BANDEIRAS)&=~BIT_MOUSE; /* "tem tecla de mouse segura": refeito a cada volta por quem ainda esta seguro (mouse.c) */
  if(!Q->pend) return;
  u32 tot=0,pend=0; u8*k=(u8*)ESTADO; int i=LINHAS*COLUNAS; do{ tot+=nova(k); k+=PASSO_ESTADO; }while(--i);
  k-=LINHAS*COLUNAS*PASSO_ESTADO; u8*d=(u8*)MAPA;
  for(u32 r=1;r<=LINHAS;r++) for(u32 q=1;q<=COLUNAS;q++,k+=PASSO_ESTADO,d+=0x2e){
    u32 e=B8(k,0x3c); if(B8(d,0x11)!=3||B8(d,0x29)!=0xa5||(e!=1&&e!=3)) continue;
    pend=1; if(tot==(u32)nova(k)) continue;
    if(e==3){ B8(k,0x3c)=0; PARADA(k); toque(H16(d,0x1e),(r*q)&0xff,k); }
    else if(B8(d,0x28)&1){ u32 c=H16(d,0x20); B8(k,0x3c)=2; ativa(c?c:H16(d,0x1e),(r*q)&0xff,k); }
  }
  Q->pend=pend;
}
