/* MonsGeek FUN60 Pro, modelo 2304, firmware 3.09 (so cabo). So enderecos. */
#define RADIO 0
#define PERFIL 0x20005ea8u
#define FN     0x20005cd0u
#define BAIXO  0x20005e3cu
#define LONGO  0x20005d2cu
#define PENDE  0x2000011cu
#define FILA   0x2000000cu
#define PAC    0x20006d14u
#define MAPARAM 0x20005f94u
#define FNRAM  0x20006794u
#define TECLAS 0x2000101cu
#define CURSOAGORA 0x200047b8u
#define TIQUE  0x200047d1u
#define CURVAS 0x08016274u
#define f_desbloq  0x08013d28
#define f_apaga    0x08013cfc
#define f_escreve  0x08013d64
#define f_bloq     0x08013adc
#define f_avisa    0x080112b4
#define f_espera   0x08013358
#define f_solta1   0x0800d238
#define f_solta2   0x08010f8c
#define f_evento   0x08010a44
#define f_antes    0x0800852c
#define f_executa  0x08010c24
#define f_passo    0x08007344
#define f_comando  0x08011bf8
#define f_liga     0x08010e54
#define f_padrao   0x08011144
#define f_funcao0a 0x08011554
#define f_simples  0x0800e26c
#define f_par      0x0800f1bc
#define f_mt       0x0800e130
#define f_tempo    0x0800fb40
#define f_copia    0x08005578        /* quadro pronto -> memoria que vai para os LEDs */
#define RATO   0x20000044u           /* relatorio do mouse: 6, botoes, x (2), y (2), roda */
#define f_rato     0x08010938
#define f_palavra  0x08013d40
#define QUADRO 0x200004acu           /* 61 luzes, 24 bytes cada (GRB; f0 = bit 1) */
#define CAPS   0x20007a0eu           /* luzes que o computador mandou: bit 1 = Caps */
#define FABRICA 0x0801c560u          /* mapa Fn de fabrica no programa: Windows, +0x400 Mac */
#define LUGAR_LED 1,7,13,19,25,31,37,43,49,55,61,67,73,79,80,74,68,62,56,50,44,38,32,26,20,14,8,2,3,9,15,21,27,33,39,45,51,57,63,69,81,76,70,64,58,52,46,40,34,28,22,16,4,5,17,23,41,65,71,77,83
