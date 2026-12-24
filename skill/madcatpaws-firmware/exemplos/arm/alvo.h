/* ARM: nenhum endereco fica no codigo compilado. Cada nome abaixo e preenchido por portar_arm.py com o que foi achado no firmware da pessoa. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define B8(p,o) (((volatile u8*)(p))[o])
#define H16(p,o) (*(volatile u16*)((u8*)(p)+(o)))
#define W32(a) (*(volatile u32*)(a))
#define S_(n) extern u8 s_##n[]
#define V_(n) ((u32)s_##n)
S_(RAM);S_(F_RELOGIO);S_(F_FUNCAO);S_(F_MT);S_(F_MOUSE);S_(F_FILA_USB);S_(F_CARREGA);S_(F_SALVA);S_(F_MOTOR);S_(F_QUADRO);
S_(BANDEIRAS);S_(SALVAR);S_(EVENTOS);S_(PENDENTE);S_(QUANTAS);S_(CAMADAS);S_(PERFIL);S_(ESTADO);S_(PASSO_ESTADO);S_(MAPA);S_(RX);S_(TX);S_(REL);
S_(AJUSTES_LUZ);S_(QUADRO);S_(LEDS);S_(EFEITOS);S_(PINTURA);S_(MOSTRADO);S_(VAR_EFEITOS);S_(TAB_PERFIL_A);S_(TAB_GLOBAL_A);S_(TAB_GLOBAL_B);S_(FUNCOES);S_(MOUSE_BIT);S_(EFMAPA);
/* RAM propria, 1400 bytes tirados do topo da pilha: a partida do firmware zera essa area */
#define FILA (V_(RAM)+0)
#define PALAVRAS (V_(RAM)+96)
#define STICKY_RAM (V_(RAM)+280)
#define MOUSE_RAM (V_(RAM)+328)
#define LUZ_RAM (V_(RAM)+400)
#define COPIA (V_(RAM)+424)
#define TROCA (V_(RAM)+472)
#define QUADRO2 (V_(RAM)+488)
#define ESTADO2 (V_(RAM)+848)
#define FIM_RAM (V_(RAM)+1400)
#define F_RELOGIO V_(F_RELOGIO)
#define F_FUNCAO V_(F_FUNCAO)
#define F_MT V_(F_MT)
#define F_MOUSE V_(F_MOUSE)
#define F_FILA_USB V_(F_FILA_USB)
#define F_CARREGA V_(F_CARREGA)
#define F_SALVA V_(F_SALVA)
#define F_MOTOR V_(F_MOTOR)
#define F_QUADRO V_(F_QUADRO)
#define BANDEIRAS V_(BANDEIRAS)
#define SALVAR V_(SALVAR)
#define EVENTOS V_(EVENTOS)
#define PENDENTE V_(PENDENTE)
#define QUANTAS V_(QUANTAS)
#define CAMADAS V_(CAMADAS)
#define PERFIL V_(PERFIL)
#define ESTADO V_(ESTADO)
#define PASSO_ESTADO V_(PASSO_ESTADO)
#define MAPA V_(MAPA)
#define RX V_(RX)
#define TX V_(TX)
#define REL V_(REL)
#define AJUSTES_LUZ V_(AJUSTES_LUZ)
#define QUADRO V_(QUADRO)
#define LEDS V_(LEDS)
#define EFEITOS V_(EFEITOS)
#define PINTURA V_(PINTURA)
#define MOSTRADO V_(MOSTRADO)
#define VAR_EFEITOS V_(VAR_EFEITOS)
#define TAB_PERFIL_A V_(TAB_PERFIL_A)
#define TAB_GLOBAL_A V_(TAB_GLOBAL_A)
#define TAB_GLOBAL_B V_(TAB_GLOBAL_B)
#define LINHAS 6
#define COLUNAS 21
#define COL_LED 15
#define VERSAO 10
#define FUNCOES V_(FUNCOES)
#define BIT_MOUSE V_(MOUSE_BIT)   /* 0x100, ou 0 se as teclas de mouse nao foram portadas */
/* de fabrica, a camada Fn pinta de branco toda tecla com funcao */
#define CORES_FN E(1,0x8282,0xffffffff),E(2,0x8284,0xffffffff),E(3,0x8286,0xffffffff),E(4,0x8288,0xffffffff),E(5,0x828a,0xffffffff),E(6,0x828c,0xffffffff),E(7,0x828e,0),
#define RESTO i=2
#define MACRO_LARANJA 0
#define NUM_EFEITOS 0x15
#define EFEITO(n) B8(V_(EFMAPA),n)  /* a ordem dos efeitos muda entre teclados: portar_arm.py reconhece cada um */
#define SALVA_OUTRAS_GLOBAIS(a,n) SALVA(a,n,(void*)TAB_GLOBAL_B); SALVA(a,n,(void*)TAB_GLOBAL_A)
#define W ((volatile u32*)PALAVRAS)
#define TICK() ((u32(*)(void))F_RELOGIO)()
