/* MonsGeek FUN60 Ultra, modelo 2307, firmware 3.06 (tres modos). So enderecos. */
#define RADIO 1
#define PERFIL 0x2000dfb4u           /* +4 bits 1-2 = sistema; +5 bit 0 = Fn ativa */
#define FN     0x2000dddcu           /* bit 1 = Fn segura; +8+fileira*4 = marca por coluna */
#define BAIXO  0x2000de38u           /* por coluna, bit = fileira; +0x15 por mapa */
#define LONGO  0x2000dea4u
#define PENDE  0x20008130u           /* bit 4 = Fn por salvar */
#define FILA   0x2000801cu           /* bit 4 = aviso ao radio; bits 0, 5 e 6 = relatorio por enviar */
#define MODO   0x2000849cu
#define PAC    0x2000ee20u
#define MAPARAM 0x2000e0a0u          /* 4 mapas de 512 bytes do perfil em uso */
#define FNRAM  0x2000e8a0u
#define TECLAS 0x20009050u           /* modo, curso, pares e ajustes por tecla */
#define CURSOAGORA 0x2000c7ecu       /* curso da tecla que esta sendo lida */
#define TIQUE  0x2000c805u           /* 1 a cada 5 ms */
#define CURVAS 0x2000000cu           /* 4 KB por tipo de switch; +0xffc = curso total */
#define OCUPADO 0x2000dc8du
#define f_desbloq  0x0801455c
#define f_apaga    0x08014530
#define f_escreve  0x08014598
#define f_bloq     0x08014310
#define f_avisa    0x080117f0
#define f_espera   0x08013ae4
#define f_solta1   0x0800d43c
#define f_solta2   0x080114c8
#define f_evento   0x08010e8c
#define f_antes    0x080112e4        /* chamada que st_evento substitui */
#define f_executa  0x080110ac
#define f_passo    0x08007258
#define f_comando  0x0801236c
#define f_liga     0x08011374
#define f_padrao   0x08011680
#define f_simples  0x0800e46c
#define f_par      0x0800f3dc
#define f_mt       0x0800e330
#define f_tempo    0x0800fd60
