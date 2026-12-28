"""python3 gemeo.py antes.bin depois.bin [leituras]: a leitura dos sensores das duas versoes da EXATAMENTE a mesma memoria, leitura por leitura: repouso com ruido, toques, picos, Rapid Trigger dos tres modos, sensor sumido, calibracao e ajuste do repouso"""
import sys;ARQ1,ARQ2=sys.argv[1:3];NV=int(sys.argv[3]) if len(sys.argv)>3 else 3000;sys.argv=["x",ARQ1]
exec(open('sensor.py').read().split("if __name__")[0].split("\ndef ruido")[0])
import random
def mem(q): # fora: a copia da leitura filtrada (0x20003d96), que o atalho da tecla parada deixa de atualizar (menos de 4 contagens do repouso)
    m=bytearray(q.r(0x20000000,0x7800));m[0x3d96:0x3e92]=bytes(252);return bytes(m)
KS=[l*21+c for l,c in MP_];FA=0;tot=0;prontas=0
for z in range(16):
    g=random.Random(z);ax,bx=(Se(open(f,'rb').read(),rt=(40,100,250)[z%3],at=(300,1200)[z&1]) for f in(ARQ1,ARQ2))
    md=bytes(g.choice((0,0,3,0x10,0x20,0x23,0x30,0x33)) for _ in range(126))
    sig=[0,.4,1,2.5,6][z%5];y={k:2500. for k in KS};alvo=dict(y);vel={k:0 for k in KS}
    if z>7:
        for q in(ax,bx):q.w(0x20004a04,md)
    for i in range(NV):
        if z%8==7:
            for a,f in((0x6bc,'<B'),(0x6b4,'<H'),(0x748,'<B')):
                if g.random()<.004:
                    v=g.choice((0,0,1));[q.w(q.gp-a,struct.pack(f,v)) for q in(ax,bx)]
        for k in KS:
            if g.random()<(.004 if z%4 else .0008):alvo[k]=g.choice((2500,2500,1000,g.uniform(1000,2560)));vel[k]=g.choice((3,15,60,250))
            d=alvo[k]-y[k];y[k]+=max(-vel[k],min(vel[k],d))
        v={k:y[k]+g.gauss(0,sig)+(g.choice((-300,-60,60,300)) if g.random()<.001 else 0) for k in KS}
        if g.random()<.01:v[g.choice(KS)]=g.choice((0,4095))
        ax.passo(v);bx.passo(v);tot+=1
        if mem(ax)!=mem(bx):
            p,q=mem(ax),mem(bx);print('DIFERENTE',z,i,[(hex(0x20000000+j),p[j],q[j]) for j in range(len(p)) if p[j]!=q[j]][:8]);FA+=1;break
print('leituras do teclado inteiro',tot,'FALHAS',FA)
