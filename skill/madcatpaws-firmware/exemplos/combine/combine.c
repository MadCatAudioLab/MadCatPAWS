/* Correcao do Combine para qualquer processador (o combine.py faz sozinho em ARM). Leia references/combine.md.
   Troque a chamada que poe o relatorio NKRO na fila USB por uma chamada a combine_envia: mesmos argumentos (fila, relatorio).
   Em alvo.h: F_FILA_USB e COMBINE_ANTERIOR (ultimo NKRO enviado, guardado pelo proprio firmware).
   Se o firmware nao guardar copia, ponha COMBINE_ANTERIOR em 17 bytes de RAM propria, zerada ao ligar, e defina COMBINE_GUARDA. */
#include "alvo.h"
#ifndef COMBINE_TAM
#define COMBINE_TAM 17          /* id, 15 bytes de teclas, modificadores */
#endif
#define COMBINE_MOD (COMBINE_TAM-1)
#define COMBINE_ENVIA ((void(*)(void*,const void*))F_FILA_USB)
void combine_envia(void*fila,const u8*atual){
  const volatile u8*ant=(const volatile u8*)COMBINE_ANTERIOR; u32 mod=atual[COMBINE_MOD]&~ant[COMBINE_MOD],tecla=0;
  for(u32 i=1;i<COMBINE_MOD;i++) tecla|=atual[i]&~ant[i];
  if(mod&&tecla){ /* os dois novos no mesmo relatorio: manda antes o anterior com o modificador novo */
    u8 r[COMBINE_TAM]; r[0]=atual[0];
    for(u32 i=1;i<COMBINE_MOD;i++) r[i]=ant[i];
    r[COMBINE_MOD]=ant[COMBINE_MOD]|mod; COMBINE_ENVIA(fila,r);
  }
  COMBINE_ENVIA(fila,atual);
#ifdef COMBINE_GUARDA
  for(u32 i=0;i<COMBINE_TAM;i++) ((volatile u8*)COMBINE_ANTERIOR)[i]=atual[i];
#endif
}
