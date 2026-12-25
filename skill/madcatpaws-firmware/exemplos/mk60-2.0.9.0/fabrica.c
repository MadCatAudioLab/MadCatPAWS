typedef unsigned char u8; typedef unsigned short u16; typedef unsigned u32;
#define WIN ((const u16*)0x0802e450)
#define MAC ((const u16*)0x0802d290)
static const u16 V[4][6]={{1000,500,300,300,200,200},{1000,1000,400,400,0,0},{1000,500,100,100,0,0},{1000,1,1,1,0,0}};
__attribute__((section(".text.a"))) void fab(u32 p){
  ((void(*)(void*,u32))0x0800943f)((void*)0x20007004,0x16a4);
  u8*m=(u8*)0x20007004; volatile u8*e=(u8*)0x20004c94;
  for(u32 i=0;i<126;i++,m+=0x2e,e+=0x48){
    for(u32 l=0;l<4;l++){((u16*)m)[l]=WIN[l*126+i];((u16*)m)[l+4]=MAC[l*126+i];}
    *e&=0xef;
    if(p<4){m[0x10]=p!=0;for(u32 j=0;j<6;j++)((u16*)(m+0x12))[j]=V[p][j];}
  }
}
