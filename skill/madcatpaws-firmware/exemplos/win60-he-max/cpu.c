// RV32IMC + instrucoes curtas da WCH (xw). Memoria: flash (0 e 0x08000000 sao a mesma), RAM, perifericos como RAM.
#include <stdint.h>
#include <string.h>
#include <stdlib.h>
typedef uint32_t u32;typedef int32_t i32;typedef uint8_t u8;typedef uint16_t u16;
typedef struct{u32 x[32],pc;u8 fl[0x80000],ram[0x20000],per[0x100000],nv[0x100000];u8 stub[0x80000];u32 err,errpc,errad;u32 minsp;uint64_t n;u32 csr;u32 lixo;}C;
C*novo(void){C*c=calloc(1,sizeof(C));memset(c->fl,0xff,sizeof c->fl);return c;}
void livre(C*c){free(c);}
C*copia(C*o){C*c=malloc(sizeof(C));memcpy(c,o,sizeof(C));return c;}
static u8*pt(C*c,u32 a,int n){
 if(a+n<=0x80000)return c->fl+a; if(a>=0x08000000&&a+n<=0x08080000)return c->fl+(a-0x08000000);
 if(a>=0x20000000&&a+n<=0x20020000)return c->ram+(a-0x20000000); if(a>=0x40000000&&a+n<=0x40100000)return c->per+(a-0x40000000);
 if(a>=0xe0000000&&a+n<=0xe0100000)return c->nv+(a-0xe0000000); if(a>=0x1ffff000&&a+n<=0x20000000)return (u8*)&c->lixo;
 if(!c->err){c->err=1;c->errpc=c->pc;c->errad=a;} static u8 z[8];return z;}
void escreve(C*c,u32 a,const u8*b,u32 n){for(u32 i=0;i<n;i++)*pt(c,a+i,1)=b[i];}
void ler(C*c,u32 a,u8*b,u32 n){for(u32 i=0;i<n;i++)b[i]=*pt(c,a+i,1);}
#define L8(a) (*pt(c,a,1))
static u32 L16(C*c,u32 a){u16 v;memcpy(&v,pt(c,a,2),2);return v;}
static u32 L32(C*c,u32 a){u32 v;memcpy(&v,pt(c,a,4),4);return v;}
static void S(C*c,u32 a,u32 v,int n){if(a+n<=0x80000||(a>=0x08000000&&a<0x08080000)){if(!c->err){c->err=2;c->errpc=c->pc;c->errad=a;}return;}memcpy(pt(c,a,n),&v,n);}
#define SX(v,b) ((i32)((u32)(v)<<(32-(b)))>>(32-(b)))
// para em endereco marcado (stub), em fim, ou por erro/limite. 0 fim, 1 stub, 2 erro, 3 limite
int roda(C*c,u32 fim,uint64_t lim){
 u32*x=c->x;
 for(uint64_t k=0;k<lim;k++){
  u32 pc=c->pc; if(pc==fim)return 0; if(pc<0x80000&&c->stub[pc])return 1; if(c->err)return 2;
  if(x[2]<c->minsp)c->minsp=x[2];
  c->n++; u32 h=L16(c,pc),np; x[0]=0;
  if((h&3)!=3){ np=pc+2; u32 f=h>>13,q=h&3,rd=h>>7&31,rs2=h>>2&31,a=8+(h>>7&7),b=8+(h>>2&7);
   if(q==0){
    if(f==0){u32 i=(h>>7&0x30)|(h>>1&0x3c0)|(h>>4&4)|(h>>2&8); if(!h){c->err=3;c->errpc=pc;return 2;} x[b]=x[2]+i;}
    else if(f==2||f==6){u32 i=(h>>7&0x38)|(h>>4&4)|(h<<1&0x40); if(f==2)x[b]=L32(c,x[a]+i); else S(c,x[a]+i,x[b],4);}
    else if(f==1||f==5){u32 i=(h>>12&1)|((h>>10&3)<<3)|((h>>5&3)<<1); if(f==1)x[b]=L8(x[a]+i); else S(c,x[a]+i,x[b],1);}
    else if(f==4){u32 k2=h>>5&3,v=h>>7&15,i=k2&1?((v>>1)<<1)+((v&1)<<4):v; if(k2==0)x[b]=L8(x[2]+i);else if(k2==1)x[b]=L16(c,x[2]+i);else S(c,x[2]+i,x[b],k2==2?1:2);}
    else goto mau;
   }else if(q==1){
    i32 im=SX((h>>7&0x20)|(h>>2&31),6);
    if(f==0)x[rd]+=im; else if(f==1||f==5){u32 o=(h>>1&0x800)|(h<<2&0x400)|(h>>1&0x300)|(h<<1&0x80)|(h>>1&0x40)|(h<<3&0x20)|(h>>7&0x10)|(h>>2&0xe); if(f==1)x[1]=np; np=pc+SX(o,12);}
    else if(f==2)x[rd]=im; else if(f==3){ if(rd==2)x[2]+=SX((h>>3&0x200)|(h>>2&0x10)|(h<<1&0x40)|(h<<4&0x180)|(h<<3&0x20),10); else x[rd]=im<<12; }
    else if(f==4){u32 g=h>>10&3; if(g==0)x[a]>>=im&31; else if(g==1)x[a]=(i32)x[a]>>(im&31); else if(g==2)x[a]&=im; else switch(h>>5&3|(h>>10&4)){case 0:x[a]-=x[b];break;case 1:x[a]^=x[b];break;case 2:x[a]|=x[b];break;case 3:x[a]&=x[b];break;default:goto mau;}}
    else {u32 o=(h>>4&0x100)|(h<<1&0xc0)|(h<<3&0x20)|(h>>7&0x18)|(h>>2&6); if((x[a]==0)==(f==6))np=pc+SX(o,9);}
   }else{
    if(f==0)x[rd]<<=rs2; else if(f==2)x[rd]=L32(c,x[2]+((h>>7&0x20)|(h>>2&0x1c)|(h<<4&0xc0)));
    else if(f==4){ if(!(h>>12&1)){ if(!rs2)np=x[rd]; else x[rd]=x[rs2]; } else { if(!rd&&!rs2){c->err=4;c->errpc=pc;return 2;} if(!rs2){u32 t=x[rd];x[1]=np;np=t;} else x[rd]+=x[rs2]; } }
    else if(f==6)S(c,x[2]+((h>>7&0x3c)|(h>>1&0xc0)),x[rs2],4);
    else if(f==1||f==5){u32 i=((h>>10&7)<<3)|((h>>5&3)<<1); if(f==1)x[b]=L16(c,x[a]+i); else S(c,x[a]+i,x[b],2);}
    else goto mau;
   }
  }else{ np=pc+4; u32 w=h|L16(c,pc+2)<<16,op=w&127,rd=w>>7&31,f=w>>12&7,r1=w>>15&31,r2=w>>20&31; i32 im=(i32)w>>20; u32 a=x[r1],b=x[r2],r=0;
   switch(op){
   case 0x37:x[rd]=w&0xfffff000;break; case 0x17:x[rd]=pc+(w&0xfffff000);break;
   case 0x6f:x[rd]=np;np=pc+SX((w>>11&0x100000)|(w&0xff000)|(w>>9&0x800)|(w>>20&0x7fe),21);break;
   case 0x67:np=(a+im)&~1;x[rd]=pc+4;break;
   case 0x63:{int t;switch(f){case 0:t=a==b;break;case 1:t=a!=b;break;case 4:t=(i32)a<(i32)b;break;case 5:t=(i32)a>=(i32)b;break;case 6:t=a<b;break;case 7:t=a>=b;break;default:goto mau;} if(t)np=pc+SX((w>>19&0x1000)|(w<<4&0x800)|(w>>20&0x7e0)|(w>>7&0x1e),13);break;}
   case 0x03:switch(f){case 0:r=SX(L8(a+im),8);break;case 1:r=SX(L16(c,a+im),16);break;case 2:r=L32(c,a+im);break;case 4:r=L8(a+im);break;case 5:r=L16(c,a+im);break;default:goto mau;}x[rd]=r;break;
   case 0x23:S(c,a+(((i32)w>>25<<5)|rd),b,1<<f);break;
   case 0x13:switch(f){case 0:r=a+im;break;case 1:r=a<<r2;break;case 2:r=(i32)a<im;break;case 3:r=a<(u32)im;break;case 4:r=a^im;break;case 5:r=w>>30&1?(u32)((i32)a>>r2):a>>r2;break;case 6:r=a|im;break;case 7:r=a&im;break;}x[rd]=r;break;
   case 0x33:if(w>>25==1){int64_t A=(i32)a,B=(i32)b;switch(f){case 0:r=a*b;break;case 1:r=A*B>>32;break;case 2:r=A*(int64_t)(uint64_t)b>>32;break;case 3:r=(uint64_t)a*b>>32;break;case 4:r=!b?-1:(a==0x80000000&&b==~0u)?a:(u32)((i32)a/(i32)b);break;case 5:r=b?a/b:~0u;break;case 6:r=!b?a:(a==0x80000000&&b==~0u)?0:(u32)((i32)a%(i32)b);break;case 7:r=b?a%b:a;break;}}
     else switch(f){case 0:r=w>>30&1?a-b:a+b;break;case 1:r=a<<(b&31);break;case 2:r=(i32)a<(i32)b;break;case 3:r=a<b;break;case 4:r=a^b;break;case 5:r=w>>30&1?(u32)((i32)a>>(b&31)):a>>(b&31);break;case 6:r=a|b;break;case 7:r=a&b;break;}x[rd]=r;break;
   case 0x73:if(f){x[rd]=0;}break; case 0x0f:break;
   default:goto mau;}
  }
  c->pc=np;x[0]=0;continue;
  mau:c->err=5;c->errpc=pc;return 2;
 }
 return 3;}
void marca(C*c,u32 a,u8 v){c->stub[a]=v;}
u32 reg(C*c,int i){return i==32?c->pc:c->x[i];}
void poe(C*c,int i,u32 v){if(i==32)c->pc=v;else c->x[i]=v;}
void info(C*c,u32*o){o[0]=c->err;o[1]=c->errpc;o[2]=c->errad;o[3]=c->minsp;o[4]=c->n;o[5]=c->n>>32;}
void zera(C*c){c->err=0;c->minsp=~0u;}
