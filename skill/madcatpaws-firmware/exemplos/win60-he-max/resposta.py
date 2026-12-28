"""Do toque ao relatorio pronto, com a luz rodando junto e o teclado ja usado: python3 resposta.py a.bin [b.bin ...]
A tecla desce e sobe 3,4 mm no tempo dado (3 ms = o dedo mais rapido); o atraso conta do instante em que ela passa mesmo no ponto (0,3 ou 1,2 mm) ate o relatorio pronto. cpi = ciclos por instrucao, suposicao."""
import sys,random,os;ARQS=sys.argv[1:];sys.argv=['x',ARQS[0]]
_s=open('junto.py').read();exec(_s[:_s.index("if __name__=='__main__'")],globals())
class R(J):
    def usb(s):
        s.saidas.append(s.c1/120000+(s.n()-s.a0)*s.cpi/120000);super().usb()
    def teclas(s,ap,cmd):s.a0=s.n();s.c1=s.cic;return super().teclas(ap,cmd)
PONTOS=(1200,300)
class M(R):
    """o sensor segue a posicao da tecla no instante de cada leitura"""
    pos=None
    def teclas(s,ap,cmd):
        w0=s.w
        if s.pos:
            t=s.cic/120000;v={k:SE.inv(p,2500,1000) for k,p in s.pos(t).items() if p>0}
            def w(a,b):
                if a==SE.RAW:b=b''.join(struct.pack('<H',max(0,int(v.get(k,2500)+s.g.gauss(0,1.5)))) if k in KSS else b'\xff\xff' for k in range(126))
                w0(a,b)
            s.w=w
        try:return super().teclas(ap,cmd)
        finally:s.w=w0
for ponto in PONTOS:
  for desce in(3,8):
    for cpi in(1.6,2.2,3):
      for f in ARQS:
        b=open(f,'rb').read();k=M(b,efeito=8);k.saidas=[];k.comeca(cpi);k.w(SE.U+0x1fa,struct.pack('<126H',*[ponto]*126));g=random.Random(5)
        k.corre(20*len(KS)+30,lambda m:[KS[int(m/20)%len(KS)]] if m%20<12 else [])
        N=60;ini=k.cic/120000+30;P=2*desce+30;ev=[ini+P*i+g.uniform(0,1) for i in range(N)];tc=[g.choice(KS[14:56]) for _ in ev]
        def pos(t):
            i=int((t-ini)//P)
            if not 0<=i<N:return {}
            x=t-ev[i];return {tc[i]:min(3400,max(0,3400*x/desce if x<desce+12 else 3400*(1-(x-desce-12)/desce)))}
        k.pos=pos;k.saidas.clear();k.corre(30+P*N,lambda m:[]);d=[]
        for e in ev:
            c=e+desce*ponto/3400;q=[y for y in k.saidas if e<=y<e+desce+8]
            if q:d.append(q[0]-c)
        d.sort();n=len(d);print(f'ponto {ponto/1000} mm, desce em {desce} ms, cpi {cpi:<4}{f:12} {n}/{N} toques  media {sum(d)/n:.2f} ms  95% ate {d[int(n*.95)]:.2f}  maior {d[-1]:.2f}  menor {d[0]:.2f}',flush=True)
