# bootloader do proprio arquivo recebendo a nossa imagem, pelo caminho do app
from lab import *
import io,contextlib
class Bo(Fw):
    def gr(s,u,off,n,v,base):
        with contextlib.redirect_stdout(io.StringIO()):return Fw.gr(s,u,off,n,v,base)
for of,no in(('2304_v309','pro_v2'),('2307_v306','ultra_v2')):
    if not quais(no):continue
    b=Bo(FB+of+'.bin',0,0);u=b.u;S=0x200004f4;sp=struct.unpack('<I',b.D[:4])[0]
    novo=open(FB+no+'.bin','rb').read();im=novo[0x5000:];pk=(len(im)+63)//64;al=im.ljust(pk*64,b'\xff')
    def env(p):
        u.mem_write(S+0x60,bytes(p).ljust(64,b'\0'));u.mem_write(S+2,b'\1');u.reg_write(UC_ARM_REG_SP,sp);u.reg_write(UC_ARM_REG_LR,0x1ffff001);u.emu_start(0x80007f1,0x1ffff000,0,3000000);assert u.reg_read(UC_ARM_REG_PC)==0x1ffff000;return bytes(u.mem_read(S+0x20,8)).hex()
    u.mem_write(S,b'\0'*0x200);u.mem_write(0x20000008,struct.pack('<I',0x8005000))
    print(no,'inicio',env([0xba,0xc0,*struct.pack('<H',pk),*struct.pack('<I',len(im))[:3]]))
    for i in range(pk):env(al[i*64:i*64+64])
    print('   fim',env([0xba,0xc2,*struct.pack('<H',pk),*struct.pack('<I',sum(al)),*struct.pack('<I',len(im))]))
    g=bytes(u.mem_read(0x08000000,0x28000));print('   gravado igual',g[0x5000:0x5000+len(im)]==im,'bootloader intacto',g[:0x5000]==b.D[:0x5000],'pacotes',pk)
