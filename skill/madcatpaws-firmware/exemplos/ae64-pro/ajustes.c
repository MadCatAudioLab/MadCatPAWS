/* Comando 05 06 B G R A indice modo (0 grava, 1 le; a resposta termina em 4D) e a memoria dos ajustes. Igual ao da v10 do MK60:
   0-7 cores do Caps e da Fn, 8 LEDs com o RGB desligado, 31-43 luz do perfil, 45 sticky: POR PERFIL. 9-28 luz dos 4 perfis, 44 mouse: GLOBAIS. 29 testa, 30 versao. */
#include "alvo.h"
typedef struct { u32 nome,onde,id,padrao; } Entrada;
#define E(i,id,v) {0,PALAVRAS+4*(i),id,v}
#ifndef CORES_FN /* cores da camada Fn de fabrica, por tipo de funcao */
#define CORES_FN E(1,0x8282,0xffffff00),E(2,0x8284,0xff00ffff),E(3,0x8286,0xff0000ff),E(4,0x8288,0xffff00ff),E(5,0x828a,0xffffffff),E(6,0x828c,0xff00ff00),E(7,0x828e,0xff000000),
#endif
#ifndef SALVA_OUTRAS_GLOBAIS /* as tabelas globais que a chamada trocada nao grava */
#define SALVA_OUTRAS_GLOBAIS(a,n) SALVA(a,n,(void*)TAB_GLOBAL_A)
#endif
#ifdef TABELA_COMPACTA /* as mesmas duas tabelas, montadas na pilha: cerca de 500 bytes a menos no arquivo */
#undef E
#define E(i,id,v) v
static const u32 PADRAO[9]={0xffffffff,CORES_FN 1};
static void tabela(Entrada*t,u32 global){
  for(u32 k=0;;k++,t++){
    u32 i=global?(k<20?9+k:44):k<9?k:k<21?k+23:k==21?31:45,v=0;
    t->nome=0; if(k==(global?21:23)){ t->onde=0; t->id=0xffff; return; }
    if(i<9) v=PADRAO[i]; else if(global){ if(k<4) v=0xffff0000; else if(k<8) v=0x00193201; else if(k==20) v=800|15<<16; } else if(i==45) v=800;
    t->onde=PALAVRAS+4*i; t->id=0x8280+2*k; t->padrao=v;
  }
}
typedef void (*Mem)(u32,u32,const void*);
#define CARREGA ((Mem)F_CARREGA)
#define SALVA ((Mem)F_SALVA)
static void le(u32 a,u32 n,const void*t,u32 g){ Entrada x[24]; tabela(x,g); CARREGA(a,n,t); CARREGA(a,n,x); }
static void grava(u32 a,u32 n,const void*t,u32 g){ Entrada x[24]; tabela(x,g); SALVA(a,n,t); SALVA(a,n,x); SALVA(a,n,(void*)(g?TAB_GLOBAL_A:TAB_PERFIL_A)); SALVA(a,n,t); }
void carrega_perfil(u32 a,u32 n,const void*t){ le(a,n,t,0); }
void carrega_global(u32 a,u32 n,const void*t){ le(a,n,t,1); }
void salva_perfil(u32 a,u32 n,const void*t){ grava(a,n,t,0); }
void salva_global(u32 a,u32 n,const void*t){ grava(a,n,t,1); }
#else
static const Entrada DO_PERFIL[]={
  E(0,0x8280,0xffffffff),CORES_FN E(8,0x8290,1),
  E(32,0x8292,0),E(33,0x8294,0),E(34,0x8296,0),E(35,0x8298,0),E(36,0x829a,0),E(37,0x829c,0),E(38,0x829e,0),E(39,0x82a0,0),E(40,0x82a2,0),E(41,0x82a4,0),E(42,0x82a6,0),E(43,0x82a8,0),
  E(31,0x82aa,0),E(45,0x82ac,800),{0,0,0xffff,0}};
#define G(k,v) E(9+(k),0x8280+2*(k),v)
static const Entrada GLOBAIS[]={
  G(0,0xffff0000),G(1,0xffff0000),G(2,0xffff0000),G(3,0xffff0000),G(4,0x00193201),G(5,0x00193201),G(6,0x00193201),G(7,0x00193201),
  G(8,0),G(9,0),G(10,0),G(11,0),G(12,0),G(13,0),G(14,0),G(15,0),G(16,0),G(17,0),G(18,0),G(19,0),E(44,0x82a8,800|15<<16),{0,0,0xffff,0}};
typedef void (*Mem)(u32,u32,const void*);
#define CARREGA ((Mem)F_CARREGA)
#define SALVA ((Mem)F_SALVA)
void carrega_perfil(u32 a,u32 n,const void*t){ CARREGA(a,n,t); CARREGA(a,n,DO_PERFIL); }
void carrega_global(u32 a,u32 n,const void*t){ CARREGA(a,n,t); CARREGA(a,n,GLOBAIS); }
/* area cheia: o firmware apaga tudo e regrava so a tabela da vez. Salvar as outras de novo repoe o que saiu; se nada saiu, nao grava nada */
void salva_perfil(u32 a,u32 n,const void*t){ SALVA(a,n,t); SALVA(a,n,DO_PERFIL); SALVA(a,n,(void*)TAB_PERFIL_A); SALVA(a,n,t); }
void salva_global(u32 a,u32 n,const void*t){ SALVA(a,n,t); SALVA(a,n,GLOBAIS); SALVA_OUTRAS_GLOBAIS(a,n); SALVA(a,n,t); }
#endif

void cmd0506(void){
  u32 i=B8(RX,6),m=B8(RX,7); if(i>45){ B8(TX,2)=0xff; return; }
  u32 v=B8(RX,2)|B8(RX,3)<<8|B8(RX,4)<<16|(u32)B8(RX,5)<<24, r=W[i];
  if(i==30){ if(m!=1){ B8(TX,2)=0xff; return; } r=VERSAO|FUNCOES<<8; }
  else if(m==0){
    u32 ok=1,lo=v&0xffff,b2=v>>16&255;
    if(i==8) ok=(v&255)-1<3&&!(v>>8);            /* efeito sobre a pintura (byte G) nao existe aqui; o app nunca usa */
    if(i==44) ok=lo-10<=9990&&b2-1<=99&&!(v>>24);
    if(i==45) ok=lo-100<=4900&&!(v>>24);
    if(ok&&i==29){ r=v; W32(EVENTOS)|=8; }
    else if(ok){ W[i]=r=v; W32(SALVAR)|=(i>=9&&i<=28)||i==44?8:1; }
  }
  B8(TX,2)=r; B8(TX,3)=r>>8; B8(TX,4)=r>>16; B8(TX,5)=r>>24; B8(TX,6)=i; B8(TX,7)=0x4d;
}
