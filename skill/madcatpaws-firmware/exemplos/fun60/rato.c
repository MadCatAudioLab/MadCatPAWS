/* Teclas de mouse em velocidade constante (v5), como no MK60. Cursor em contagens por segundo ("DPI": um mouse desse DPI a 1 polegada/s), roda em passos por segundo.
   De fabrica, o movimento sai uma vez por toque. Aqui, a cada 5 ms, soma no relatorio o que falta mandar: no cabo sai na hora; pelo radio, mais lento, o que espera vai junto e a velocidade nao muda.
   Os tres caminhos de envio zeram o movimento depois de mandar. Botoes: rotina de fabrica. Ajuste no setor da luz, para todos os perfis: [1, dpi (2), roda]. */
#define RATOCFG 1360
static void ajuste_rato(u32*dpi,u32*roda){ const u8*f=luz_f(); if(f&&f[RATOCFG]){ *dpi=f[RATOCFG+1]|f[RATOCFG+2]<<8; *roda=f[RATOCFG+3]; } else { *dpi=800; *roda=15; } }
static void soma(u32 i,int n){ /* 0 x, 1 y, 2 roda */
  if(!n) return;
  if(i<2){ int v=(short)H(RATO+2+i*2)+n; H(RATO+2+i*2)=v>2000?2000:v<-2000?-2000:v; } else { int v=(signed char)B(RATO+6)+n; B(RATO+6)=v>100?100:v<-100?-100:v; }
  B(RATO)=6; B(FILA)|=1;
}
/* no lugar do desvio para a funcao 01 */
void rato(u32 cod,u32 ap){
  u32 y=(cod>>16&0xff)-0xf5; int z=(signed char)(cod>>24);
  if(y>2||!z){ F(f_rato,void(*)(u32,u32))(cod,ap); return; }
  u32 e=y==0?2:y-1,i=e*2+(z>0),t=S->ev+1+S->evl*128; /* 0 esq, 1 dir, 2 cima, 3 baixo, 4 desce, 5 sobe */
  if(ap){ if(!S->dir[i^1]) S->resto[e]=0; S->dir[i]=t; S->anda=1; soma(e,z>0?1:-1); } else if(S->dir[i]==t) S->dir[i]=0;
}
/* a cada 5 ms, so com tecla de movimento apertada */
static void rato_anda(void){
  u32 dpi,roda,ha=0; ajuste_rato(&dpi,&roda);
  for(u32 i=0;i<6;i++){ u32 t=S->dir[i]; if(!t) continue;
    u32 k=(t-1)&127; if(B(BAIXO+((t-1)>>7)*0x15+k/6)>>k%6&1) ha=1; else S->dir[i]=0; } /* a tecla ja subiu e o soltar se perdeu (troca de conexao): para */
  S->anda=ha;
  for(u32 e=0;e<3;e++){
    int s=!!S->dir[e*2+1]-!!S->dir[e*2]; if(!s){ S->resto[e]=0; continue; }
    u32 a=S->resto[e]+(e<2?dpi:roda),q=a/200; S->resto[e]=a%200; soma(e,s>0?(int)q:-(int)q);
  }
}
