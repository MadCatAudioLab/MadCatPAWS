#!/usr/bin/env python3
"""Porte automatico para firmwares ARM desta familia. So precisa de "pip install capstone unicorn --break-system-packages".
  python3 -B portar_arm.py oficial.bin saida.bin          acha os enderecos, encaixa as funcoes, TESTA e so entao grava saida.bin
  python3 -B portar_arm.py oficial.bin --mapa             so mostra o que achou
Na duvida ele recusa, diz o que faltou e nao gera arquivo. Nao contorne uma recusa: siga references/passo-a-passo.md para o item que faltou."""
import sys,struct,zlib,hashlib,os,re,json,collections
sys.dont_write_bytecode=True; D=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[D]
from achar import *
ASSETS=os.path.join(D,'..','..','assets'); LIMITE=0x28000; RAM_TAM=1400
class Recusa(Exception): pass
def quer(c,msg):
    if not c: raise Recusa(msg)
# ---------------- 1. enderecos
def mapa(b):
    """junta as amostras: cada simbolo vem da que tiver mais votos, e nenhuma pode discordar com forca"""
    C=None; E={}; falta={}
    votos=collections.defaultdict(list)
    for ass in assinaturas(ASSETS):
        C,r=acha(b,ass)
        for n,(x,f,c) in r.items(): votos[n].append((f,x,ass['amostra']))
    quer(C,'nao achei as assinaturas em assets/')
    for n,l in votos.items():
        bons=sorted((v for v in l if v[1]),reverse=True)
        if not bons: falta[n]='sem ancora'; continue
        if any(v[1]!=bons[0][1] and v[0]*2>bons[0][0] for v in bons): falta[n]='as amostras discordam'; continue
        E[n]=bons[0][1]
    return C,E,falta
def corpo(C,a,maximo=1500):
    """instrucoes da rotina, em ordem de endereco, ate a proxima rotina (pop ...pc seguido de push) """
    out=[]
    for _ in range(maximo):
        if a not in C.t: a+=2; continue
        z,m,o=C.t[a]
        if out and m.startswith('push') and 'lr' in o and out[-1][1] in('pop.w','pop','nop','b.w','bx','movs'): break
        out.append((a,m,o)); a+=z
    return out
def estrutura(C,E,falta):
    """o que se le pela funcao do trecho, e nao pela forma: a varredura muda de registrador a cada versao"""
    tem=lambda *n:all(x in E for x in n); R={}
    for n in('varredura','F_MT','aperta','solta','F_MOUSE','BANDEIRAS','ESTADO','MAPA','PERFIL','laco'): quer(n in E,f'faltou {n} ({falta.get(n)})')
    if 'partida' not in E:
        l=[a for a,(z,m,o) in C.t.items() if m=='ldr.w' and re.match(r'sp, \[pc, #0x',o) and C.t.get(a+z,(0,''))[1]=='bl']; quer(len(l)==1,'partida: nao achei onde a pilha e iniciada'); E['partida']=l[0]
    v=corpo(C,E['varredura']); pos={x[0]:i for i,x in enumerate(v)}; um=lambda l,msg:(quer(len(l)==1,f'varredura: {msg}: {len(l)} lugares'),l[0])[1]
    ch=lambda nome:[a for a,m,o in v if m=='bl' and o==f'#{E[nome]:#x}']
    E['h_mt']=um(ch('F_MT'),'chamada do MT'); E['h_tecla_aperta']=um(ch('aperta'),'chamada de apertar')
    s=ch('solta'); quer(1<=len(s)<=2,'varredura: chamadas de soltar'); E['h_tecla_solta']=s
    # estado, dados e modo
    k=[i for i,(a,m,o) in enumerate(v) if m=='it' and o=='ne' and v[i+1][1] in('mov','movne') and v[i+2][1]=='uxtb' and re.fullmatch(r'(r\d), \1',v[i+2][2]) and v[i+1][2].split(',')[0]==v[i+2][2].split(',')[0]]
    k=um(k,'modo com a camada ativa'); rm=v[k+1][2].split(',')[0]; ant=v[max(0,k-9):k]; quer(any(m=='cmp.w' and o.endswith(', #0') for _,m,o in ant[-3:]),'varredura: teste da camada ativa')
    rd=[re.match(rf'{rm}, \[(\w+), #0x11\]',o) for _,m,o in ant if m in('ldrb','ldrb.w')]; rd=[x[1] for x in rd if x]; quer(len(rd)==1,'varredura: registrador dos dados da tecla')
    rs=[re.fullmatch(r'\w+, \[(\w+)\]',o) for _,m,o in v[k:k+8] if m in('strb','strb.w')]; rs=[x[1] for x in rs if x]; quer(len(rs)==1,'varredura: registrador do estado')
    quer(not any('ip' in o for _,m,o in v[k:k+8]),'varredura: ip em uso'); E['h_modo']=v[k][0]; R.update(modo=rm,dados=rd[0],estado=rs[0])
    i=pos[E['h_mt']]; quer([f'mov r0, {rs[0]}']==[f'{m} {o}' for _,m,o in v[i-1:i]],'varredura: argumentos do MT')
    # passo do estado das teclas
    i=next((i for i,q in enumerate(v) if any(c[2]==E['ESTADO'] for c in constantes(v[max(0,i-1):i+1]))),None); quer(i is not None,'varredura: ESTADO')
    p=[num(o.split(',')[1]) for _,m,o in v[i:i+4] if m=='movw']; quer(len(p)==1 and p[0]%21==0 and 0x40<=p[0]//21<=0x60,'varredura: passo do estado'); E['LINHA_ESTADO']=p[0]; E['PASSO_ESTADO']=p[0]//21
    t=' '.join(m+' '+o+';' for _,m,o in v); quer('#0x3c6' in t and '#0x2e' in t,'varredura: medidas do mapa de teclas')
    t=' '.join(o+';' for _,m,o in corpo(C,E['F_MT'],130)); quer('#0x38]' in t and '#0x3c]' in t and '#9]' in t and '#0x22]' in t,'o MT de fabrica usa outros campos')
    # soltar a Fn: uxtb r1,codigo
    a=E.get('solta_fn'); q=re.fullmatch(r'uxtb r1, (r\d); cmp r1, #3',C.txt(a,2)) if a else None; quer(q,'varredura: trecho que solta a Fn'); R['codigo']=q[1]
    # o firmware guarda o passo em lr?
    lr=[num(o.split(',')[1]) for _,m,o in v if m=='mov.w' and o.startswith('lr, #')]; quer(len(set(lr))<=1,'varredura: lr'); R['lr']=lr[0] if lr else None
    return R,v,pos
def mouse(C,E,R,v,pos):
    ch=[a for a,m,o in v if m=='bl' and o==f"#{E['F_MOUSE']:#x}"]; quer(len(ch)==2,'mouse: esperava 2 chamadas'); E['h_mouse_aperta']=ch[0]
    i=pos[ch[1]]; quer(v[i-1][1:]==('mov',f"r0, {R['codigo']}"),'mouse: codigo da tecla segura')
    j=next((j for j in range(i,i-40,-1) if v[j][1] in('bne','bne.w') and v[j-1][1]=='cmp.w' and v[j-1][2].endswith('#0x4000')),None); quer(j,'mouse: inicio da tecla segura'); E['h_mouse_segura']=v[j+1][0]; E['segura_fim']=num(v[j][2])
    quer(v[i][0]-v[j+1][0]>=16,'mouse: sem espaco')
    sol=[]; lo=E['BANDEIRAS']&0xffff; fim=E['h_tecla_solta'][-1]+0x70
    for k,(a,m,o) in enumerate(v):
        if not(m=='movw' and o.endswith(f'#{lo:#x}')): continue
        q=re.match(rf"r\d, \[{R['estado']}\]",v[k+1][2])
        if not(q and v[k+1][1].startswith('ldrb')): continue
        w=[f'{m} {o}' for _,m,o in v[k:k+8]]
        if not any(x.startswith('and') and x.endswith('#0xfd') for x in w): continue
        for n in range(k+6,k+22):
            if v[n][1]=='b': volta=num(v[n][2]); break
            if v[n][1]=='cmp.w' and v[n][2].endswith('#0') and v[n+1][1]=='sub.w': volta=v[n][0]; break
        else: raise Recusa('mouse: fim do trecho de soltar')
        q=[(a,m,o) for a,m,o in v if m=='cmp.w' and a==volta]; quer(q,'mouse: volta do trecho de soltar'); quer(v[n][0]-a>=20,'mouse: sem espaco para soltar'); sol.append((a,volta))
    quer(len(sol)==len(E['h_tecla_solta'])==2,f'mouse: {len(sol)} trechos de soltar'); E['h_mouse_solta']=sol
    a=E.get('h_mouse_envia'); quer(a and C.txt(a,1)==f"bl #{E['F_FILA_USB']:#x}",'mouse: envio')
    t=corpo(C,E['F_MOUSE'],110); x=' '.join(o+';' for _,m,o in t); quer(all(f'#{n:#x}' in x for n in(0x4100,0x4600,0x4700,0x4800,0x4900,0x4a01,0x4b01,0x1f,0x20,0x21,0x22,0x23)),'mouse: formato do relatorio')
def luz(C,E):
    for n in('ZONA','h_luz_fn','h_luz_caps','h_luz_perfil','h_luz_roda','depois_fn','depois_caps','EVENTOS','AJUSTES_LUZ','F_MOTOR','F_QUADRO','VAR_EFEITOS'): quer(n in E,f'luz: faltou {n}')
    z=[C.u32(E['ZONA']+4*i) for i in range(12)]; quer(z[0]==0x60f,f'luz: a zona das teclas nao tem 15 x 6 LEDs ({z[0]:#x})'); quer(all(0x20000000<=x<0x20020000 for x in z[1:6]) and z[9] in(0x14,0x15),'luz: descricao da zona')
    E.update(QUADRO=z[1],PINTURA=z[2],MOSTRADO=z[4],LEDS=z[5],EFEITOS=z[8])
    ordem=ordena_efeitos(C,E['ZONA'],json.load(open(os.path.join(ASSETS,'efeitos-arm2.json')))); quer(None not in ordem[:16] and len(set(ordem[:16]))==16,f'luz: nao reconheci todos os efeitos L1 a L16: {ordem}'); usa=set(ordem[:16]); E['ordem_efeitos']=[0]+ordem[:16]+[x for x in range(z[9]) if x not in usa][:4]
    i=C.ins(E['h_luz_caps'],6); t='; '.join(m+' '+o for _,m,o in i); quer(re.fullmatch(rf"movw r0, #{E['ZONA']&0xffff:#x}; movt r0, #0x802; movs r1, #0; movs r2, #3; mov.w r3, #-1; bl #0x\w+",t),'luz: Caps em outra posicao ou outra cor: '+t); pinta=num(i[5][2]); quer(i[5][0]+4==E['depois_caps'],'luz: volta do Caps')
    q=C.ins(E['h_luz_caps']-14,5); c=constantes(q or []); quer(c and [x[1] for x in q[2:]]==['ldrb','lsls','bpl'],'luz: leitura do Caps Lock'); E['LED_CAPS']=c[0][2]
    f=corpo(C,E['h_luz_fn'],400); br=[k for k,(a,m,o) in enumerate(f) if m=='bl' and o==f'#{pinta:#x}' and a<E['h_luz_perfil']]; quer(len(br)==21 and all(any(x[1:]==('mov.w','r3, #-1') for x in f[k-4:k]) for k in br),'luz: a camada Fn nao e toda branca de fabrica')
    quer(any(num(o)==E['depois_fn'] for a,m,o in f if m=='beq.w'),'luz: volta da Fn')
    q=C.ins(E['h_luz_perfil'],1)[0]; quer(q[1]=='bl','luz: fim da pintura'); E['fim_pintura']=num(q[2])
    quer(C.txt(E['h_luz_roda'],1)==f"bl #{E['F_QUADRO']:#x}",'luz: chamada do quadro')
    p=[x for x in(C.txt(a,1) for a in range(E['depois_caps'],E['h_luz_fn'],2) if a in C.t) if x=='ldr r7, [sp]']; quer(len(p)==1,'luz: a hora nao esta em r7')
def comum(C,E):
    for n in('h_pre','h_drena','PENDENTE','h_valida','aceita','c0506','c0601','c0602','RX','TX_BASE','SALVAR','CAMADAS','REL','F_CARREGA','F_SALVA','F_FUNCAO','F_RELOGIO','F_FILA_USB'): quer(n in E,f'faltou {n}')
    E['QUANTAS']=E['PENDENTE']+8; E['TX']=E['TX_BASE']+0x10; E['PRONTO']=E['BANDEIRAS']+1
    quer(C.txt(E['h_pre'],1)==f"bl #{E['varredura']:#x}",'chamada da varredura'); quer(re.fullmatch(rf"movw r4, #{E['PENDENTE']&0xffff:#x}; movt r4, #0x2000; ldrb r0, \[r4\]; cbz r0, #0x\w+",C.txt(E['h_drena'],4)),'ponto antes do relatorio')
    m=C.ins(E['h_drena'],5)[4]; quer(m[1]=='bl','montagem do relatorio'); t='; '.join(x[1]+' '+x[2] for x in C.ins(num(m[2]),12)); quer('[r5, #8]' in t,'contagem de teclas apertadas')
    quer(re.fullmatch(r'sub\.w r6, ip, #1; cmp r6, #6; strb\.w ip, \[r0, #0x14\]; bhi #0x(\w+)',C.txt(E['h_valida'],4)) and num(C.ins(E['h_valida'],4)[3][2])==E['aceita'],'comando 06 02')
    quer(C.txt(E['aperta'],1)=='push.w {r4, r5, r6, r7, r8, sb, sl, lr}' and C.txt(E['solta'],1)=='push.w {r4, r5, r6, r7, r8, sb, sl, fp, lr}','comeco de apertar e soltar')
    quer(re.match(r'movw r0, #0x\w+; movt r0, #0x2000; ldr\.w r0, \[r0, #2\]',C.txt(E['c0506'],3)) and C.t[E['c0506']][1]=='movw','comando 05 06')
    # memoria: as chamadas que recebem cada tabela
    def chamadas(tab,rot,msg,n):
        l=[a for a,(z,m,o) in C.t.items() if m in('bl','b.w') and o==f'#{E[rot]:#x}' and any(c[2]==E[tab] for c in constantes([(x,)+C.t[x][1:] for x in range(a-24,a,2) if x in C.t and C.t[x][1] in('movw','movt') and C.t[x][2].startswith('r2,')][-2:]))]
        quer(len(l)==n,f'memoria: {msg}: {len(l)} chamadas, esperava {n}'); return l
    for n in('TAB_PERFIL_A','TAB_PERFIL_B','TAB_GLOBAL_A','TAB_GLOBAL_B','TAB_GLOBAL_C'): quer(n in E,f'faltou {n}')
    E['h_le_perfil']=chamadas('TAB_PERFIL_B','F_CARREGA','ler perfil',2); E['h_grava_perfil']=chamadas('TAB_PERFIL_B','F_SALVA','gravar perfil',1); E['h_le_global']=chamadas('TAB_GLOBAL_C','F_CARREGA','ler global',2); E['h_grava_global']=chamadas('TAB_GLOBAL_C','F_SALVA','gravar global',1)
    ids=[]
    for n in('TAB_PERFIL_A','TAB_PERFIL_B','TAB_GLOBAL_A','TAB_GLOBAL_B','TAB_GLOBAL_C'):
        a=E[n]
        for _ in range(200):
            i=C.u32(a+8)
            if i==0xffff: break
            ids.append(i); a+=16
        else: raise Recusa('memoria: tabela sem fim: '+n)
    quer(not any(0x8280<=i<=0x82ac for i in ids),'memoria: os numeros dos nossos ajustes ja estao em uso')
# ---------------- 2. montar
def elf(f):
    d=open(f,'rb').read(); so,=struct.unpack_from('<I',d,32); n,sx=struct.unpack_from('<2H',d,48); S=[struct.unpack_from('<10I',d,so+40*i) for i in range(n)]
    txt=lambda t,o:d[S[t][4]+o:].split(b'\0',1)[0].decode(); nome=[txt(sx,s[0]) for s in S]; st=next(i for i,s in enumerate(S) if s[1]==2)
    sim=[(txt(S[st][6],a),v,i,x) for a,v,_,i,_,x in(struct.unpack_from('<3I2BH',d,S[st][4]+16*k) for k in range(S[st][5]//16))]
    return d,S,nome,sim
def liga(obj,base,ext):
    """encaixa patch-arm.o no endereco dado, com os simbolos externos (s_*)"""
    d,S,nome,sim=elf(obj); it,ir=nome.index('.text'),nome.index('.rodata'); t=S[it]; r=S[ir]; ot=0; pr=(t[5]+3)&~3; img=bytearray(d[t[4]:t[4]+t[5]].ljust(pr,b'\0')+d[r[4]:r[4]+r[5]]); onde={it:base,ir:base+pr}
    def val(k):
        n,v,i,x=sim[k]
        if x in onde: return v+onde[x]
        if x==0xfff1: return v
        quer(n[2:] in ext,f'simbolo sem valor: {n}'); return ext[n[2:]]
    for sec,dst in((it,0),(ir,pr)):
        for s in S:
            if not(s[1]==9 and s[7]==sec): continue
            for o in range(s[4],s[4]+s[5],8):
                off,inf=struct.unpack_from('<2I',d,o); tp=inf&255; v=val(inf>>8); p=dst+off; w,=struct.unpack_from('<I',img,p)
                if tp==2: struct.pack_into('<I',img,p,(w+v)&0xffffffff)
                elif tp in(10,30): img[p:p+4]=salto(base+p,v&~1,tp==10)
                elif tp==47:
                    v&=0xffff; h1,h2=w&0xffff,w>>16; h1=h1&0xfbf0|v>>12|(v>>11&1)<<10; h2=h2&0x8f00|(v>>8&7)<<12|v&255; struct.pack_into('<2H',img,p,h1,h2)
                else: raise Recusa(f'relocacao {tp}')
    return bytes(img),{n:(v+onde[x])&~1 for n,v,i,x in sim if n and x in onde and i>>4}
def salto(a,alvo,liga=True):
    x=alvo-(a+4); quer(-(1<<24)<=x<1<<24 and x%2==0,'desvio longo demais'); s=x>>24&1; i1,i2=x>>23&1,x>>22&1; j1,j2=1^i1^s,1^i2^s
    return struct.pack('<2H',0xf000|s<<10|x>>12&0x3ff,(0xd000 if liga else 0x9000)|j1<<13|j2<<11|x>>1&0x7ff)
REG=lambda r:{'sb':9,'sl':10,'fp':11,'ip':12}.get(r) or int(r[1:])
mov=lambda d,s:struct.pack('<H',0x4600|(REG(d)&8)<<4|REG(s)<<3|REG(d)&7)
ldrb=lambda d,n,i:struct.pack('<2H',0xf890|REG(n),REG(d)<<12|i)
NOP=b'\x00\xbf'
def monta(b,E,R,func):
    d=bytearray(b); d+=b'\0'*(-len(d)%16); cod=CARGA+len(d)
    sp=E['partida']; lit=((sp+4)&~3)+num(re.search(r'#(0x\w+)\]',C_txt(b,sp))[1]); topo=struct.unpack_from('<I',b,CAB)[0]; quer(struct.unpack_from('<I',b,lit-CARGA)[0]==topo,'inicio da pilha')
    # a partida zera a RAM ate o topo da pilha? (tabela de regioes: origem, destino, tamanho, rotina)
    quer(any(x<topo<=x+n for x,n in(struct.unpack_from('<2I',b,o+4) for o in range(CAB,len(b)-15,4) if struct.unpack_from('<I',b,o+4)[0]>>17==0x20000000>>17 and struct.unpack_from('<I',b,o+4)[0]+struct.unpack_from('<I',b,o+8)[0]==topo)),'a partida nao zera a RAM ate o topo da pilha')
    ram=topo-RAM_TAM; quer(ram%8==0,'RAM desalinhada')
    ext={k:v for k,v in E.items() if isinstance(v,int)}
    for k in('F_RELOGIO','F_FUNCAO','F_MT','F_MOUSE','F_FILA_USB','F_CARREGA','F_SALVA','F_MOTOR','F_QUADRO'): ext[k]=E.get(k,0)|1
    ext.update(RAM=ram,FUNCOES=func,MOUSE_BIT=0x100 if func&4 else 0,volta_aperta=E['aperta']+4,volta_solta=E['solta']+4,volta_valida=E['h_valida']+6)
    for k in('QUADRO','PINTURA','MOSTRADO','LEDS','EFEITOS','AJUSTES_LUZ','EVENTOS','VAR_EFEITOS'): ext.setdefault(k,0)
    ext.setdefault('fim_pintura',cod)
    # rotinas de encaixe que dependem dos registradores deste firmware
    def g_modo(a,s):
        # Z aceso = camada 0. Fora dela o modo vira 0, menos na tecla que esta no meio do seu tap/hold avancado
        m,D_,S=R['modo'],R['dados'],R['estado']; n=REG(m); h=lambda v:struct.pack('<H',v); cmpi=struct.pack('<2H',0xf1bc,0x0fa5); cmp0=struct.pack('<2H',0xf1bc,0x0f00)
        # 0 beq fim; 2 cmp m,3; 4 bne zera; 6 ldrb ip,[dados,29]; 10 cmp ip,a5; 14 bne zera; 16 ldrb ip,[estado,3c]; 20 cmp ip,0; 24 bne fim; 26 zera: movs m,0; 28 fim: b.w
        o=h(0xd000|(28-4)//2)+h(0x2800|n<<8|3)+h(0xd100|(26-8)//2)+ldrb('ip',D_,0x29)+cmpi+h(0xd100|(26-18)//2)+ldrb('ip',S,0x3c)+cmp0+h(0xd100|(28-28)//2)+h(0x2000|n<<8); quer(len(o)==28,'g_modo'); return o+salto(a+28,E['h_modo']+4,False)
    def g_mt(a,s):
        # 0 push{r3,lr}; 2 bl mt; 6 cmp r0,0; 8 pop.w{r3,lr}; 12 bge 16; 14 bx lr; 16 mov codigo,r0; 18 b.w solta_fn
        return struct.pack('<H',0xb508)+salto(a+2,s['mt'])+struct.pack('<H',0x2800)+struct.pack('<2H',0xe8bd,0x4008)+struct.pack('<2H',0xda00,0x4770)+mov(R['codigo'],'r0')+salto(a+18,E['solta_fn'],False)
    ef=bytes(E.get('ordem_efeitos',[0]*21)).ljust(24,b'\0'); ext['EFMAPA']=cod; d+=ef; cod+=24
    img,sy=liga(os.path.join(ASSETS,'patch-arm.o'),cod,ext); d+=img
    for n,f in(('g_modo',g_modo),('g_mt',g_mt)):
        d+=b'\0'*(-len(d)%4); a=CARGA+len(d); sy[n]=a; d+=f(a,sy)
    d+=b'\0'*(-len(d)%8); quer(len(d)<=LIMITE,f'nao cabe: {len(d)} bytes para {LIMITE}')
    usados=[]
    def troca(a,novo):
        o=a-CARGA; quer(not any(x<o+len(novo) and o<y for x,y in usados),f'ganchos se sobrepoem em {a:#x}'); d[o:o+len(novo)]=novo; usados.append((o,o+len(novo)))
    def chama(a,nome):
        z,m,o=C_ins(b,a); quer(m in('bl','b.w') and z==4,f'{a:#x} nao e uma chamada'); troca(a,salto(a,sy[nome],m=='bl'))
    depois=(struct.pack('<2H',0xf04f,0x0e00|R['lr']) if R['lr'] is not None else b'')  # mov.w lr,#passo
    # tap/hold, sticky, comando e memoria
    troca(E['aperta'],salto(E['aperta'],sy['aperta'],False)); troca(E['solta'],salto(E['solta'],sy['solta'],False)); troca(E['h_drena'],salto(E['h_drena'],sy['g_drena'])); chama(E['h_mt'],'g_mt'); troca(E['h_modo'],salto(E['h_modo'],sy['g_modo'],False)); chama(E['h_pre'],'g_pre')
    troca(E['h_valida'],salto(E['h_valida'],sy['g_valida'],False)+NOP); troca(E['c0506'],salto(E['c0506'],sy['cmd0506'],False)); chama(E['h_tecla_aperta'],'tecla_aperta')
    for a in E['h_tecla_solta']: chama(a,'tecla_solta')
    for k,n in(('h_le_perfil','carrega_perfil'),('h_grava_perfil','salva_perfil'),('h_le_global','carrega_global'),('h_grava_global','salva_global')):
        for a in E[k]: chama(a,n)
    if func&4:
        chama(E['h_mouse_aperta'],'mouse_aperta'); chama(E['h_mouse_envia'],'mouse_envia')
        a=E['h_mouse_segura']; n=mov('r0',R['codigo'])+salto(a+2,sy['mouse_segura'])+depois; troca(a,n+salto(a+len(n),E['segura_fim'],False))
        for a,volta in E['h_mouse_solta']: n=mov('r1',R['estado'])+salto(a+2,sy['g_mouse_solta'])+depois; troca(a,n+salto(a+len(n),volta,False))
    if func&8:
        a=E['h_luz_fn']; troca(a,salto(a,sy['luz_fn'])+salto(a+4,E['depois_fn'],False)); a=E['h_luz_caps']; troca(a,salto(a,sy['luz_caps'])+salto(a+4,E['depois_caps'],False)); chama(E['h_luz_perfil'],'g_perfil'); chama(E['h_luz_roda'],'luz_roda')
    for a in(CARGA+CAB,lit): troca(a,struct.pack('<I',ram))
    struct.pack_into('<2I',d,12,len(d)-CAB,zlib.crc32(bytes(d[CAB:])))
    for i in range(CAB,len(b)): quer(d[i]==b[i] or any(x<=i<y for x,y in usados),f'byte fora dos ganchos: {i:#x}')
    E['RAM_NOVA']=ram; return bytes(d)
def C_ins(b,a):
    md=capstone.Cs(capstone.CS_ARCH_ARM,capstone.CS_MODE_THUMB|capstone.CS_MODE_MCLASS); return next(md.disasm_lite(b[a-CARGA:a-CARGA+4],a,1))[1:]
C_txt=lambda b,a:' '.join(C_ins(b,a)[1:])
def analisa(b,fala=print):
    quer(b[:4]==bytes.fromhex('a55aafbe'),'nao e um .bin Sparklink'); placa,ini,tam,crc=struct.unpack_from('<4I',b,4); quer(ini==CAB and tam==len(b)-CAB and crc==zlib.crc32(b[CAB:]),'arquivo cortado ou alterado: peca o oficial de novo')
    sp,rs=struct.unpack_from('<2I',b,CAB); quer(sp>>20==0x200 and rs&1 and CARGA+CAB<=rs<CARGA+len(b),'nao e ARM desta familia: siga references/passo-a-passo.md')
    C,E,falta=mapa(b); total=len(E)+len(falta); fala(f'busca automatica: {len(E)} de {total} enderecos'); R,v,pos=estrutura(C,E,falta); comum(C,E); func=3; fora=[]
    for bit,nome,f in((4,'teclas de mouse',lambda:mouse(C,E,R,v,pos)),(8,'luz do perfil, Caps e Fn',lambda:luz(C,E))):
        try: f(); func|=bit
        except Recusa as x: fora.append(f'{nome}: {x}')
    E['cmds']={'0601':E['c0601'],'0602':E['c0602'],'0506':E['c0506']}
    return E,R,func,fora,placa
if __name__=='__main__':
    if len(sys.argv)<3: raise SystemExit(__doc__)
    b=open(sys.argv[1],'rb').read(); print('SHA-256',hashlib.sha256(b).hexdigest(),len(b),'bytes')
    try:
        E,R,func,fora,placa=analisa(b); print('placa',hex(placa),'| funcoes',[n for k,n in((1,'tap/hold'),(2,'sticky keys'),(4,'teclas de mouse'),(8,'luz')) if func&k]); [print('DE FORA:',x) for x in fora]
        if sys.argv[2]=='--mapa':
            for k,v in E.items(): print(f'  {k:16}',hex(v) if isinstance(v,int) else v)
            print('  registradores',R); raise SystemExit
        n=monta(b,E,R,func)
    except Recusa as x: raise SystemExit(f'RECUSADO, nada foi gravado: {x}')
    sai=sys.argv[2]; tmp=sai+'.nao_testado'; open(tmp,'wb').write(n); json.dump({'E':E,'R':R,'func':func,'placa':placa},open(sai+'.mapa.json','w'))
    print('montado:',len(b),'->',len(n),'bytes. Testando no simulador (uns 5 minutos; pode pedir para rodar de novo)...',flush=True)
    if '--sem-teste' in sys.argv: raise SystemExit('ficou em '+tmp+' (NAO TESTADO: nao entregue)')
    import subprocess; r=subprocess.run([sys.executable,'-B',os.path.join(D,'testar_arm.py'),sys.argv[1],tmp,sai+'.mapa.json'])
    if r.returncode==3: raise SystemExit('AINDA NAO TERMINOU: rode de novo o MESMO comando; ele continua de onde parou')
    if r.returncode: raise SystemExit('RECUSADO: um teste falhou. Nao entregue '+tmp)
    os.replace(tmp,sai); print('OK: gravado',sai,'| SHA-256',hashlib.sha256(n).hexdigest(),'| CRC',f'{zlib.crc32(n[CAB:]):08x}')
