"""python3 monta.py 2304|2307 oficial.bin saida.bin"""
import subprocess,struct,hashlib,sys,re,os,zlib
os.chdir(os.path.dirname(os.path.abspath(__file__)))
B=0x08000000
AL={'2304':dict(sha='237bbe74f2f718a08bf2b8bb9caf6ca026b86817b6baae6130e0a7794d72a6ac',fn=0x0801c560,ralt=65,base=0x0801F230,vazio=0x0801F22F,g=[
 (0x08010a84,0x0800852c,'st_evento',1),(0x08010aa0,0x0800759c,'procura',1),(0x08010d78,0x08011554,'funcao0a',0),
 (0x0801423a,0x08011bf8,'comando',1),(0x08014262,0x08007344,'passo',1),(0x08013c66,0x08010e54,'liga',1),
 (0x08013b74,0x08013d28,'padrao_ligar',1),(0x0800752e,0x08011144,'padrao_comando',1),
 (0x0800e886,0x0800f1bc,'tecla_par',0),(0x0800e8aa,0x0800e130,'tecla_mt',0),(0x0800648e,0x0800fb40,'tempo',0),(0x080142b2,0x08005578,'quadro',1),(0x08010c7e,0x08010938,'rato',0)]),
'2307':dict(sha='9b5e50c59b6453c634ed7d2db69b2a3dec129f41f604ad5e760d9c5a0c3ddff8',fn=0x080186b8,ralt=59,base=0x0801B390,vazio=0x0801B38E,g=[
 (0x08010ede,0x080112e4,'st_evento',1),(0x08010f26,0x08007514,'procura',1),(0x08011ad8,None,'st_fn',0),
 (0x08014c1a,0x0801236c,'comando',1),(0x08015c0c,0x0801236c,'comando',0),(0x08014c4a,0x08007258,'passo',1),(0x0801449a,0x08011374,'liga',1),
 (0x080143a8,0x0801455c,'padrao_ligar',1),(0x080074a6,0x08011680,'padrao_comando',1),
 (0x0800eaa8,0x0800f3dc,'tecla_par',0),(0x0800eacc,0x0800e330,'tecla_mt',0),(0x08006384,0x0800fd60,'tempo',0),(0x08014caa,0x08005580,'quadro',1),(0x08011106,0x08010d80,'rato',0)])}
def salto(a,t,link):
    o=t-(a+4);s=o<0;i1=o>>23&1;i2=o>>22&1
    return struct.pack('<HH',0xf000|s<<10|o>>12&0x3ff,(0xd000 if link else 0x9000)|(1-(i1^s))<<13|(1-(i2^s))<<11|o>>1&0x7ff)
def monta(mod,ofi,sai):
    A=AL[mod];of=open(ofi,'rb').read()
    if hashlib.sha256(of).hexdigest()!=A['sha']:sys.exit('PARE: este nao e o firmware oficial esperado para o modelo '+mod)
    r=lambda *a:subprocess.run(a,check=True,capture_output=True,text=True).stdout;e=f'fun60-{mod}.elf'
    lacre=zlib.crc32(b''.join(open(x,'rb').read() for x in('comum.h','camadas.c','avancadas.c','luz.c','rato.c','fun60.c',f'alvo-{mod}.h')))|1 # muda a cada versao: toda versao nova passa pela partida em teste
    r('arm-none-eabi-gcc',f'-DLACRE={lacre:#x}u','-mcpu=cortex-m4','-mthumb','-Os','-ffreestanding','-fno-builtin','-fno-tree-loop-distribute-patterns','-nostdlib','-Wall','-Werror','-Wno-array-bounds','-Wno-misleading-indentation',f'-DALVO="alvo-{mod}.h"','-Wl,-Ttext=%#x'%A['base'],'-Wl,-e,comando','-o',e,'fun60.c')
    assert not re.search(r'\.(data|bss)\s+[1-9]',r('arm-none-eabi-size','-A',e)),'variavel fora do lugar'
    r('arm-none-eabi-objcopy','-O','binary',e,e[:-3]+'code');c=open(e[:-3]+'code','rb').read()
    Y={l.split()[2]:int(l.split()[0],16) for l in r('arm-none-eabi-nm',e).splitlines()}
    d=bytearray(of);assert len(d)<=A['base']-B
    for a,velho,novo,link in A['g']:
        k=a-B
        if velho is not None:assert d[k:k+4]==salto(a,velho,link),('gancho',hex(a),d[k:k+4].hex())
        else:assert d[k:k+8].hex()=='ab48027861f34102',hex(a)
        d[k:k+4]=salto(a,Y[novo],link)
    for t in(A['fn'],A['fn']+0x400): # o mapa de fabrica da Fn1, Windows e Mac: Fn + R-Alt ("trocar Fn1/Fn2") fica livre
        k=t-B+A['ralt']*4;assert d[k:k+4]==b'\x0a\x0b\0\0' and d[t-B+33*4:][:4]==b'\x08\0\4\0';d[k:k+4]=bytes(4)
    d+=b'\xff'*(A['base']-B-len(d))+c
    while len(d)%4:d+=b'\xff'
    assert len(d)<=0x28000,'nao cabe'
    assert d[A['vazio']-B]==0xff,'o firmware de fabrica le este byte, fora da tabela dele, e conta com ele vazio: sem isso uma tecla fica apagada em Cor por tecla'
    open(sai,'wb').write(d);print(mod,'codigo',len(c),'imagem',len(d),'livre',0x28000-len(d),hashlib.sha256(d).hexdigest());return Y
if __name__=='__main__':monta(*sys.argv[1:4])
