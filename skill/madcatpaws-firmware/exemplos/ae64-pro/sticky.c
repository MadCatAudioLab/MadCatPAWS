/* Sticky keys (modificador de um toque), com o comportamento do EPKL, de DreymaR: so a ideia, nenhum codigo dele.
   Tocou e soltou dentro do tempo, sem outra tecla no meio: entra na lista uma copia do modificador, dono 0xFD. Ela sai no relatorio seguinte ao da proxima tecla, ou quando o tempo acaba. */
#include "alvo.h"
typedef struct { u8 armados,virtuais,fase,x; u32 hora[8]; u8 dono[8]; } Sticky;
#define S ((volatile Sticky*)STICKY_RAM)
#define VIRTUAL 0xfd
void aperta(u32,u32); void solta(u32,u32);
static int modificador(u32 c){ return c>>12==0&&(c&0xff)-0xe0<8?(int)(c&7):-1; }
/* qualquer aperto que nao seja modificador puro desarma e marca os virtuais para sair depois deste relatorio */
void sticky_outra(u32 c){ if(c<4||modificador(c)>=0) return; S->armados=0; if(S->virtuais&&!S->fase) S->fase=1; }
/* aperto vindo da varredura */
void tecla_aperta(u32 c,u32 d){
  int i=modificador(c);
  if(i>=0&&(W[45]>>16&~S->virtuais)>>i&1){ S->dono[i]=d; S->hora[i]=TICK(); S->armados|=1<<i; }
  aperta(c,d);
}
/* soltura vinda da varredura: a copia entra ANTES de a tecla sair, para o modificador nao piscar */
void tecla_solta(u32 c,u32 d){
  int i=modificador(c);
  if(i>=0&&S->armados>>i&1&&S->dono[i]==(d&0xff)){
    S->armados&=~(1<<i);
    if(TICK()-S->hora[i]<(W[45]&0xffff)){ S->virtuais|=1<<i; S->fase=0; aperta(0xe0+i,VIRTUAL); }
  }
  solta(c,d);
}
/* a cada volta, antes do relatorio. Fase 1 = o relatorio com a tecla sai agora; fase 2 = hora de soltar */
void sticky_volta(void){
  if(!(S->armados|S->virtuais)) return;
  if(!W32(QUANTAS)){ if(S->virtuais) B8(PENDENTE,0)=1; S->armados=S->virtuais=S->fase=0; return; } /* soltar a Fn limpa a lista sem mandar relatorio: manda, senao a copia ficaria presa no computador */
  if(!S->virtuais) return;
  if(S->fase==1){ S->fase=2; return; }
  u32 t=TICK();
  for(int i=0;i<8;i++) if(S->virtuais>>i&1&&(S->fase==2||t-S->hora[i]>=(W[45]&0xffff))){ S->virtuais&=~(1<<i); solta(0xe0+i,VIRTUAL); }
  if(!S->virtuais) S->fase=0;
}
