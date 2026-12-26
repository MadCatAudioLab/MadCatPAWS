/* Aprovado num MK60 de verdade em 26/12/2026. SOCD (modo 6) e RS (modo 7) da v17, no lugar das duas rotinas de fabrica. Decide o par inteiro pelo estado das teclas, nao pelo aviso "acabou de apertar", que no original fica velho
   quando as duas mudam em varreduras seguidas (a leitura registra uma mudanca por varredura). O RS solta no ponto normal, e nao so com a tecla toda em cima.
   Dados do SOCD: os de fabrica; byte 0x27 = 0xA6: as duas valem quando chegam ao fundo. O RS sempre foi assim. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned u32;
void aperta(u32 cod,u32 dono); void solta(u32 cod,u32 dono); u32 relogio(void);
#define H(p,o) (*(volatile u16*)((p)+(o)))
#define EST ((u8*)0x20004c94)
#define MAPA ((u8*)0x20007004)
#define MAX(l,c) H((u8*)0x200047a8+(l)*0xd2+(c)*10,2)
#define FILA_N (*(volatile u8*)0x2000cac5)
/* bytes 2 e 3 do estado da tecla (sobra de alinhamento): bits 0 e 1 vez (0 nova, 1 manda, 2 cede), bit 2 ja mandada ao computador, bit 3 a outra estava apertada, bits 4 a 15 hora em ms */
#define VEZ(k) H(k,2)
static u32 ativa(u8*k){ return (u8)(k[9]-1)<2; }
/* repetir e inofensivo com a fila do tap/hold vazia (e conserta a lista, que a Fn limpa); com ela andando, so entra o que mudou */
static void poe(u8*k,u32 cod,u32 dono,u32 sim){
  u32 v=VEZ(k); if((v>>2&1)==sim&&FILA_N) return;
  VEZ(k)=(v&~4)|sim<<2; (sim?aperta:solta)(cod,dono);
}
void par(u8*k,u8*m,u32 dono){
  u32 l=m[0x1e],c=m[0x1f],v=VEZ(k),t=relogio()<<4,g=(u16)(t-(v&~15)),rs=m[0x11]==7; u8*o=EST+l*0x5e8+c*0x48;
  *(volatile u32*)0x200096ec|=1; k[0]|=0x80;
  if(!ativa(k)){ if(k[9]==0||k[9]==11){ solta(H(m,0x20),dono); VEZ(k)=0; k[0]&=0x7f; } return; }
  if(g>1600||(k[9]==1&&g>32)) v=0; /* ficou sem passar aqui (camada Fn, troca de perfil): marca velha */
  u32 b=ativa(o),fundo=rs||m[0x27]==0xa6;
  if(!fundo&&k[9]==2&&(v&3)&&(v>>3&1)==b){ VEZ(k)=(u16)((t&~15)|(v&15)); return; } /* nada mudou desde a ultima varredura: sai na hora */
  u32 x=H(k,0x1a),y=H(o,0x1a),ele=0,eu=1,p=v&3;
  if(rs?!b||x>y+50||(!p&&!(VEZ(o)&3)):!p){ p=1; if(b) VEZ(o)=(VEZ(o)&~3)|2; } else if(!p) p=2;
  VEZ(k)=(u16)((t&~15)|b<<3|(v&4)|p);
  if(b){
    u32 modo=rs?0:m[0x26]; if(modo==0){ eu=p==1; ele=!eu; } else { eu=modo==1; ele=modo==2; }
    if(fundo&&y+10>=MAX(l,c)){ u8*n=MAPA+l*0x3c6+c*0x2e; if(x+10>=MAX(n[0x1e],n[0x1f])) eu=ele=1; }
    poe(o,H(m,0x22),(u8)((l+1)*(c+1)),ele);
  }
  poe(k,H(m,0x20),dono,eu);
}
