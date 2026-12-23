/* Tap/hold avancado do MadCatPAWS (o mesmo da v10 do MK60), em C. So os enderecos mudam de um teclado para outro: ver alvo.h.
   Dados da tecla (16 bytes): toque, segurar, tempo, duplo, espera (2 bytes cada), opcoes (bit 0 = outra tecla conta como segurar), 0xA5, 0(4). Sem o 0xA5 roda o MT de fabrica.
   Estado (byte 0x3c, hora em 0x38): 0 parada, 1 apertada, 2 segurando, 3 esperando o segundo toque, 5 segundo toque apertado. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#include "alvo.h"
#define B8(p,o) (((volatile u8*)(p))[o])
#define H16(p,o) (*(volatile u16*)((u8*)(p)+(o)))
#define W32(a) (*(volatile u32*)(a))
typedef struct { u32 ultimo; u8 ini, n, pend, x; u32 ev[16]; } Fila;
#define Q ((volatile Fila*)FILA)
#define TICK() ((u32(*)(void))F_RELOGIO)()
void cru_aperta(u32,u32); void cru_solta(u32,u32);

static void aplica(u32 c,u32 dono,u32 solta){ if(solta) cru_solta(c,dono); else cru_aperta(c,dono); }
static void enfila(u32 c,u32 dono,u32 solta){
  u32 n=Q->n; if(n>=16){ aplica(c,dono,solta); return; }
  Q->ev[(Q->ini+n)&15]=(c&0xffff)|(dono&0xff)<<16|solta<<24; Q->n=n+1;
}
/* toda tecla passa por aqui: com fila em andamento, entra atras dela */
void aperta(u32 c,u32 d){ if(Q->n) enfila(c,d,0); else cru_aperta(c,d); }
void solta(u32 c,u32 d){ if(Q->n) enfila(c,d,1); else cru_solta(c,d); }
/* a cada volta, antes do relatorio: tira um da fila, com 4 ms entre um e outro. Devolve a marca de relatorio pendente */
u32 drena(void){
  if(Q->n){ u32 t=TICK();
    if(t-Q->ultimo>=4){ u32 e=Q->ev[Q->ini&15]; Q->ultimo=t; Q->ini=(Q->ini+1)&15; Q->n--; aplica(e&0xffff,e>>16&0xff,e>>24); } }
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
/* tratador do MT. Devolve -1, ou a camada Fn que a varredura deve soltar */
int mt(u8*k,u8*d,u32 dono){
  if(B8(d,0x29)!=0xa5){ ((void(*)(u8*,u8*,u32))F_MT)(k,d,dono); return -1; }
  u32 t=TICK(),st=B8(k,9),e=B8(k,0x3c),dt=t-W32(k+0x38),c; int fora=st==0||st==11,ret=-1;
  if(e==0){ if(st==1){ comeca: e=1; W32(k+0x38)=t; Q->pend=1; } }
  else if(e==1){
    if(fora){ if(H16(d,0x24)){ e=3; W32(k+0x38)=t; Q->pend=1; } else { simples: e=0; toque(H16(d,0x1e),dono,k); } }
    else if(dt>=H16(d,0x22)){ e=2; c=H16(d,0x20); ativa(c?c:H16(d,0x1e),dono,k); }
  } else if(e==3){
    if(st==1){ if(dt<H16(d,0x26)){ e=5; ativa(H16(d,0x24),dono,k); } else { toque(H16(d,0x1e),dono,k); goto comeca; } }
    else if(dt>=H16(d,0x26)) goto simples;
  } else if(fora){
    c=e==2?H16(d,0x20):H16(d,0x24); if(!c) c=H16(d,0x1e); e=0;
    if(c>>12!=15) solta(c,dono); else if((c>>8&15)!=1) funcao(c,k,11); else if((c&0xff)<4) ret=c&0xff;
  }
  B8(k,0x3c)=e; if(e){ H16(k,0)|=0x80; W32(BANDEIRAS)|=1; }
  return ret;
}
static int nova(u8*k){ return (B8(k,0)&0x82)&&B8(k,9)==1&&B8(k,0x3c)!=1; }
/* antes da varredura: outra tecla foi apertada com um MT pendente? resolve antes de ela sair */
void pre(void){
  if(!Q->pend) return;
  u32 tot=0,pend=0; u8*k=(u8*)ESTADO; for(int i=LINHAS*COLUNAS;i;i--,k+=PASSO_ESTADO) tot+=nova(k);
  k=(u8*)ESTADO; u8*d=(u8*)MAPA;
  for(u32 r=1;r<=LINHAS;r++) for(u32 q=1;q<=COLUNAS;q++,k+=PASSO_ESTADO,d+=0x2e){
    u32 e=B8(k,0x3c); if(B8(d,0x11)!=3||B8(d,0x29)!=0xa5||(e!=1&&e!=3)) continue;
    pend=1; if(tot==(u32)nova(k)) continue;
    if(e==3){ B8(k,0x3c)=0; toque(H16(d,0x1e),(r*q)&0xff,k); }
    else if(B8(d,0x28)&1){ u32 c=H16(d,0x20); B8(k,0x3c)=2; ativa(c?c:H16(d,0x1e),(r*q)&0xff,k); }
  }
  Q->pend=pend;
}
/* 05 06: 1 = ja respondi; 0 = segue no original. So o indice 30 em leitura tem resposta; outro indice ou leitura e recusado sem mexer em nada */
int cmd0506(void){
  u32 i=B8(RX,6),m=B8(RX,7); if(!i&&!m) return 0;
  if(i==30&&m==1){ B8(TX,2)=VERSAO; B8(TX,3)=FUNCOES; B8(TX,6)=30; B8(TX,7)=0x4d; } else B8(TX,2)=0xff;
  return 1;
}
