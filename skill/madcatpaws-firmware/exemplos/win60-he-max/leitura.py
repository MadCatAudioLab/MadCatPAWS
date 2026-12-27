"""Comando 62 (cores dos LEDs): python3 leitura.py saida.bin. Compara com o que o firmware mandou aos LEDs."""
import sys
src=open('luz.py').read();exec(src[:src.index("if __name__")],globals())
F=0
def ok(n,a,b):
    global F;F+=a!=b;print('ok   ' if a==b else 'FALHA',n,'' if a==b else (str(a)[:200],str(b)[:200]))
def le(k):
    o=[]
    for i in(0,18,36,54):
        r=k.manda(pac(62,[i,0]));a=abre(r);assert a[0]==(62|128) and a[2],r.hex();d=a[1];assert d[0]==i and d[-1]==0x4d and len(d)==58,d
        o+=[d[3+3*j]<<8|d[4+3*j]<<16|d[5+3*j] for j in range(18)]
    return o,d[1],d[2]
ruim=[]
for e in range(1,22):
    k=L(PA,[aj(2,0xff102030)],e)
    for i in range(40):
        k.t+=17;k.quadro()
        if i%4==0:
            v=le(k)
            if v[0][:NL]!=k.led[-1][1] or any(v[0][NL:]):ruim.append((e,i))
ok('21 efeitos: igual ao que foi para os LEDs',ruim,[])
# ler no meio nao muda nada
dif=[]
for e in range(1,22):
    if e in SORTE:continue
    a,b=L(PA,[],e),L(PA,[],e)
    for i in range(40):
        for q in(a,b):q.t+=17
        for x in(0,18,36,54):b.manda(pac(62,[x,0]))
        a.quadro();b.quadro()
    if [x for _,x in a.led]!=[x for _,x in b.led]:dif.append(e)
ok('ler nao muda o efeito',dif,[])
LED={k:v[0] for k,v in mapa().items()};z=[];n=0
for l in range(1,6):
    c=[l*21+x for x in range(NC) if MP[l]>>x&1];z+=c[::-1] if (l&1)!=W68 else c
ok('ordem em zigue-zague',[LED[k] for k in z],list(range(NL)))
for br in range(5):
    k=L(PA,[aj(3,0x01ff8000),(60,[1,0x80+20,1,0,0,255])]+sel([22]),1);k.w(0x20002e8c,[br]);k.manda(pac(60,[0,0x41,0,0,0,0]));k.quadro();v=le(k);c=v[0][LED[22]];n=br*63/4 or 1
    ok(f'brilho {br} informado e cor certa',(v[2],round((c>>8&255)/n,1),round((c>>16&255)/n,1),c&255),(br,1.0 if br else 0.0,0.5 if br else 0.0,0))
k=L(PA,[],10)
for i in range(4):k.t+=20;k.laco()
a=le(k);k.w(0x20002e88,[k.r(0x20002e88,1)[0]&~1])
for i in range(6):k.t+=20;k.laco()
b=le(k);ok('luz desligada: tudo apagado e avisado',(any(a[0]),a[1]&1,any(b[0]),b[1]&1),(True,1,False,0))
m=[abre(k.manda(pac(62,[i,0]))) for i in(55,61,200,255)];ok('numero absurdo: so zeros, sem travar',[any(x[1][3+3*max(0,NL-i):-1]) for i,x in zip((55,61,200,255),m)],[False]*4)
# cores ao vivo do computador tambem aparecem
k=novo([],PA)
o=Tec(OF);r=o.manda(pac(62,[0,0]));ok('oficial recusa o 62',r[2]==(62|128),False)
i=(u32*6)();X.zera(k.c);k.manda(pac(62,[0,0]));X.info(k.c,i);print('instrucoes por pedido',i[4])
print('FALHAS',F)
