"""python3 monta.py oficial.bin saida.bin   Compila o patch MadCatPAWS e encaixa no WIN 60 HE MAX 1.1.1 ou no WIN 68 HE MAX 1.1.1: o arquivo diz qual e. Precisa de clang, ld.lld, llvm-objcopy, llvm-nm."""
import sys,struct,hashlib,subprocess,os,re
S,O=sys.argv[1:3];B=0x4000;d=bytearray(open(S,'rb').read());orig=bytes(d)
MOD={'2b4b63e80b2a434505afe231af8788e40faa4f1474a50e24da532ae46ed6e426':60,'609a2a6f9f1af7773874ef4511d2357e0ae0385f9ce0e2136fae4fa8e139f76a':68}.get(hashlib.sha256(orig).hexdigest())
assert MOD and len(d)==101208,'nao e o oficial 1.1.1 do WIN 60 HE MAX nem o do WIN 68 HE MAX'
D=os.path.dirname(os.path.abspath(__file__));T='/tmp/w60';os.makedirs(T,exist_ok=True)
while len(d)%4:d.append(0)
COD=B+len(d)
# o que so servia ao Mac e vira espaco nosso: mapa de fabrica dele, troca de sistema, teclas F101 e F102, aviso luminoso e as duas mensagens
BURACOS=[('mapa',0x45b0,0x49a0),('f101',0x164d4,0x1659e),('f102',0x165a2,0x1666c),('troca',0x12cd6,0x12d52),('msg',0x1c628,0x1c6ca),('aviso',0x9244,0x926e),
 # 0x16db0: em que tecla esta um codigo (acha). 0x16fda: o estado de cada tecla para a varredura, refeito em patch.c (junta)
 # mensagens de depuracao da fabrica (rt_kprintf e o que so ela usa) e a subtracao float, que passa a usar a soma
 ('acha',0x16db0,0x16e96),('junta',0x16fda,0x17192),('subf',0x194a8,0x19824),('printf',0x1a2e0,0x1a31e),('formata',0x1a9ac,0x1afe2),
 # filtro antigo (g_fil passa por cima) e as outras mensagens de depuracao, que ninguem le: kprintf e puts viram ret
 ('fil',0x137ae,0x13802),('faixa',0x1b364,0x1b43c),('boot',0x1b998,0x1b9b6),('cifra',0x1b9d8,0x1ba26)]
cc='clang --target=riscv32 -march=rv32imac -mabi=ilp32 -Oz -ffreestanding -fno-builtin -ffunction-sections -msmall-data-limit=0 -fno-asynchronous-unwind-tables -fno-jump-tables -Wall -Werror=implicit-function-declaration -c'+(' -DWIN68' if MOD==68 else '')
tam={};sai=lambda c:subprocess.check_output(c,shell=True,text=True)
for f in('patch.c','ganchos.S'):
    subprocess.check_call(f'{cc} {D}/{f} -o {T}/{f}.o',shell=True)
    for l in sai(f'llvm-objdump -h {T}/{f}.o').split('\n'):
        p=l.split()
        if len(p)>3 and p[1].startswith('.text.'):tam[p[1]]=int(p[2],16)
        assert not(len(p)>3 and re.match(r'\.(s?bss|s?data|s?rodata)',p[1]) and int(p[2],16)),l
of=sorted(set(re.findall(r'of_([0-9a-f]+)',open(D+'/ganchos.S').read())))
usa={n:[] for n,_,_ in BURACOS}
def liga(usa):
    dentro={x for l in usa.values() for x in l};cauda=[x for x in tam if x not in dentro]
    m='MEMORY{ '+' '.join(f'{n} : ORIGIN = {a:#x}, LENGTH = {b-a}' for n,a,b in BURACOS)+f' cauda : ORIGIN = {COD:#x}, LENGTH = 0x4000 }}\n'
    q='SECTIONS{ '+' '.join(f'.{n} : {{ '+' '.join(f'*({x})' for x in usa[n])+f' }} > {n}' for n,_,_ in BURACOS if usa[n])+' .cauda : { '+' '.join(f'*({x})' for x in cauda)+' } > cauda /DISCARD/ : { *(.text) *(.comment*) *(.riscv*) *(.note*) *(.llvm*) } }'
    open(T+'/l.ld','w').write(m+q)
    r=subprocess.run(f'ld.lld -e {COD} -T {T}/l.ld '+' '.join(f'--defsym=of_{x}=0x{x}' for x in of)+f' {T}/patch.c.o {T}/ganchos.S.o -o {T}/p.elf',shell=True,capture_output=True,text=True)
    return r
def secoes():return {p[1][1:]:(int(p[2],16),int(p[3],16)) for l in sai(f'llvm-objdump -h {T}/p.elf').split('\n') for p in[l.split()] if len(p)>3 and p[1][1:] in [*usa,'cauda']}
# do maior para o menor, cada funcao no menor buraco em que o ligador aceita
livre={n:b-a for n,a,b in BURACOS}
for x in sorted(tam,key=tam.get,reverse=True):
    for n in sorted(livre,key=livre.get):
        if livre[n]<tam[x]*.7:continue
        usa[n].append(x)
        if liga(usa).returncode==0:livre[n]=next(b-a for m,a,b in BURACOS if m==n)-secoes()[n][0];break
        usa[n].pop()
r=liga(usa);assert r.returncode==0,r.stderr
sy={l.split()[2]:int(l.split()[0],16) for l in sai(f'llvm-nm {T}/p.elf').split('\n') if len(l.split())==3}
sc=secoes();tot=sum(t for t,_ in sc.values());usados=[]
for n,(t,a) in sc.items():
    subprocess.check_call(f'llvm-objcopy -O binary -j .{n} {T}/p.elf {T}/{n}.bin',shell=True);cod=open(f'{T}/{n}.bin','rb').read();assert len(cod)==t
    if n=='cauda':assert a==COD;d+=cod
    else:
        i,f=next((i,f) for m,i,f in BURACOS if m==n);assert i<=a and a+t<=f;d[i-B:f-B]=bytes(f-i);d[a-B:a-B+t]=cod
for n,i,f in BURACOS:usados.append((i-B,f-B))
while len(d)%4:d.append(0)
def jal(a,alvo,rd=1):
    x=alvo-a;assert -(1<<20)<=x<1<<20 and x%2==0;x&=0x1fffff
    return struct.pack('<I',(x>>20&1)<<31|(x>>1&0x3ff)<<21|(x>>11&1)<<20|(x>>12&0xff)<<12|rd<<7|0x6f)
def lui(rd,v,rs=None):hi=(v+0x800)>>12;lo=v-(hi<<12)&0xfff;return struct.pack('<2I',hi<<12|rd<<7|0x37,lo<<20|rd<<15|rd<<7|0x13)
NOP=b'\x01\x00'
def troca(a,velho,novo):
    o=a-B;velho=bytes.fromhex(velho);assert d[o:o+len(velho)]==velho,(hex(a),d[o:o+len(velho)].hex());assert len(velho)==len(novo);d[o:o+len(novo)]=novo;usados.append((o,o+len(novo)))
s=sy.__getitem__
troca(0x1949c,orig[0x1949c-B:0x194a8-B].hex(),bytes.fromhex('b7020080b3c55500')+jal(0x194a4,0x18ada,0)) # a - b = a + (-b)
troca(0x1a2de,orig[0x1a2de-B:0x1a2e0-B].hex(),b'\x82\x80') # ret
troca(0x1a422,orig[0x1a422-B:0x1a424-B].hex(),b'\x82\x80') # ret: puts, so usado em mensagens de depuracao
troca(0x14892,'375c0020',jal(0x14892,s('g_antes')))
troca(0x134c2,orig[0x134c2-B:0x134c8-B].hex(),jal(0x134c2,s('g_calma'),0)+NOP)
troca(0x137aa,'83d6e781',jal(0x137aa,s('g_fil'),0))
troca(0x135a2,'fe969622',jal(0x135a2,s('g_cur'),0))
troca(0x13864,'63fbe500',jal(0x13864,s('g_int'),0))
troca(0x1490c,'e2476247',jal(0x1490c,s('g_linha'),0))
troca(0x14962,'e3870438',jal(0x14962,s('g_tecla'),0))
troca(0x156a4,'0347f106',jal(0x156a4,s('g_fim')))
for a in(0xacfa,0x1102c,0x14314,0x14340,0x144e2,0x14858):troca(a,orig[a-B:a-B+4].hex(),jal(a,s('acha')))
troca(0x14704,orig[0x14704-B:0x14708-B].hex(),jal(0x14704,s('junta')))
troca(0x8b28,'efb0703b',jal(0x8b28,s('estados')))
troca(0x8e48,'13f70702',jal(0x8e48,s('g_mouse'),0))
troca(0xa90e,'6f202054',jal(0xa90e,s('g_cmd'),0))
troca(0x14332,'efb06f9b',jal(0x14332,s('caps')))
troca(0x115d0,'ce971376f60f9c43',jal(0x115d0,s('g_pixel'))+NOP*2)
troca(0x9452,'e364f5d0',jal(0x9452,s('g_quadro'),0))
troca(0x915a,'1545efe02fe6',jal(0x915a,s('dorme'))+NOP)
troca(0x945a,'269523a0a900',jal(0x945a,s('agenda'))+NOP)
troca(0x11500,'eff07fdf',jal(0x11500,s('enviou')))
troca(0x8cfa,d[0x8cfa-B:0x8cfe-B].hex(),jal(0x8cfa,s('g_folga')))
troca(0x1729e,d[0x1729e-B:0x172a2-B].hex(),jal(0x1729e,s('g_hora'),0))
troca(0x110b2,'efe08fd3',jal(0x110b2,s('passo')))
troca(0x9412,'13f71700',jal(0x9412,s('g_acesa')))
# Mac fora: o firmware responde sempre Windows; os comandos 48 e 49 do hub respondem que sim e nada muda; F101 e F102 nao fazem nada
half=lambda *h:struct.pack('<%dH'%len(h),*h)
troca(0x12d52,'b737002003c537e98280',half(0x4501,0x8082,1,1,1))
for a,c in((0xad4e,0x30),(0xad76,0x31)):o=a-B;v=d[o:o+10].hex();troca(a,v,struct.pack('<I',c<<20|12<<7|0x13)+half(0x4685)+jal(a+6,0xaa5a,0))
troca(0x164d0,'85476394',jal(0x164d0,0x15e3a,0));troca(0x1659e,'85476394',jal(0x1659e,0x15e3a,0))
troca(0x1b32c,'44920000',struct.pack('<I',0x926e))
for i in range(0x49a0-B,0x4d90-B,2): # as teclas F101 e F102 da Fn1 de fabrica, onde estiverem
    if d[i:i+2] in(b'\x01\xf1',b'\x02\xf1'):d[i:i+2]=bytes(2);usados.append((i,i+2))
# Rapid Trigger normal: o modo 3 tambem entra no RT (a conta olha so o bit 5), e g_rtn o termina acima do ponto
troca(0x138aa,'93f50403',struct.pack('<I',0x20<<20|9<<15|7<<12|11<<7|0x13))
troca(0x138c8,orig[0x138c8-B:0x138cc-B].hex(),jal(0x138c8,s('g_rtn'),0))
troca(0x13842,orig[0x13842-B:0x13848-B].hex(),jal(0x13842,s('g_rep'),0)+NOP) # o repouso segue a leitura, sem cair sozinho
# Rapid Trigger: o pico e o vale seguiam a leitura com media 3/4 + 1/4, que so atrasa depois do nosso filtro. Agora 1/2 + 1/2: 0x13916 vale (t5), 0x1393a pico (t6), sem gastar espaco. Direto, sem media, deu trocas falsas com ruido 6
troca(0x13916,'8d45330fbf02'+orig[0x1391c-B:0x13922-B].hex(),bytes.fromhex('369f135f1f40')+NOP*3)
troca(0x1393a,'8d45'+orig[0x1393c-B:0x13946-B].hex(),bytes.fromhex('b69f93df1f40')+NOP*3)
# RAM: a area de alocacao encolhe (0x20007800 -> 0x20007640) e o laco que zera a RAM ao ligar passa a cobrir a nossa
RAM,FIM=0x20007640,0x20007800
troca(0xa4d8,'b786002093860680',lui(13,RAM))
troca(0x97cc,'97e5ff1f9385c5dd',lui(11,FIM))
TETO=0x19e00 # o hub completa ate multiplo de 512. Da v9 a v12 dava 0x1a000 e a v12 travou na gravacao; 0x19e00 e o da v8, que gravou num teclado de verdade. Nao passar daqui
assert len(d)<=TETO,('passou do tamanho',len(d)-TETO)
for i in range(len(orig)):
    if d[i]!=orig[i]:assert any(a<=i<b for a,b in usados),hex(i)
open(O,'wb').write(d);print('codigo',tot,'buracos',{n:(sc.get(n,(0,))[0],f-i) for n,i,f in BURACOS},'\n','arquivo',len(orig),'->',len(d),'livres',TETO-len(d),'sha','WIN',MOD,hashlib.sha256(d).hexdigest())
if '-v' in sys.argv:print({k:hex(v) for k,v in sy.items() if not k.startswith('of_')})
