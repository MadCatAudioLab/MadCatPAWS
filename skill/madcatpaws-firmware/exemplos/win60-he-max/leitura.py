"""Comando 62 (cores dos LEDs): python3 leitura.py saida.bin. Compara com o que o firmware mandou aos LEDs."""
import sys
src=open('luz.py').read();exec(src[:src.index("if __name__")],globals())
F=0
def ok(n,a,b):
    global F;F+=a!=b;print('ok   ' if a==b else 'FALHA',n,'' if a==b else (str(a)[:200],str(b)[:200]))
def le(k):
    """um pedido, uma resposta: (cores, bandeiras, brilho, numero, hora, idade)"""
    a=abre(k.manda(pac(62,[0,0])));assert a[0]==(62|128) and a[2] and len(a[1])==7+3*NL and a[1][-1]==0x4d,a;d=a[1]
    return [d[6+3*j]<<8|d[7+3*j]<<16|d[8+3*j] for j in range(NL)],d[1],d[2],d[0],d[3]|d[4]<<8,d[5]
def liga_leitura(k):le(k);k.quadro() # a copia so e feita enquanto alguem pergunta
ruim=[]
for e in range(1,22):
    k=L(PA,[aj(2,0xff102030)],e);le(k)
    for i in range(40):
        k.t+=17;k.quadro()
        if i%4==0:
            v=le(k)
            if v[0]!=k.led[-1][1] or v[5]!=0 or v[4]!=k.t&65535:ruim.append((e,i))
ok('21 efeitos: igual ao que foi para os LEDs',ruim,[])
# ler no meio nao muda nada
dif=[]
for e in range(1,22):
    if e in SORTE:continue
    a,b=L(PA,[],e),L(PA,[],e)
    for i in range(40):
        for q in(a,b):q.t+=17
        b.manda(pac(62,[0,0]))
        a.quadro();b.quadro()
    if [x for _,x in a.led]!=[x for _,x in b.led]:dif.append(e)
ok('ler nao muda o efeito',dif,[])
LED={k:v[0] for k,v in mapa().items()};z=[];n=0
for l in range(1,6):
    c=[l*21+x for x in range(NC) if MP[l]>>x&1];z+=c[::-1] if (l&1)!=W68 else c
ok('ordem em zigue-zague',[LED[k] for k in z],list(range(NL)))
for br in range(5):
    k=L(PA,[aj(3,0x01ff8000),(60,[1,0x80+20,1,0,0,255])]+sel([22]),1);k.w(0x20002e8c,[br]);k.manda(pac(60,[0,0x41,0,0,0,0]));liga_leitura(k);v=le(k);c=v[0][LED[22]];n=br*63/4 or 1
    ok(f'brilho {br} informado e cor certa',(v[2],round((c>>8&255)/n,1),round((c>>16&255)/n,1),c&255),(br,1.0 if br else 0.0,0.5 if br else 0.0,0))
k=L(PA,[],10);le(k)
for i in range(4):k.t+=20;k.laco()
a=le(k);k.w(0x20002e88,[k.r(0x20002e88,1)[0]&~1])
for i in range(6):k.t+=20;k.laco()
b=le(k);ok('luz desligada: tudo apagado e avisado',(any(a[0]),a[1]&1,any(b[0]),b[1]&1),(True,1,False,0))
# copia: so com pedido, some quando para de pedir, e o apagar geral nao deixa cor velha
k=L(PA,[],8);k.quadro();x=le(k)[5];k.quadro();y=le(k);ok('primeiro pedido: 255; depois do quadro seguinte, cores',(x,y[5],any(y[0])),(255,0,True))
k.t+=9;z=le(k);ok('idade e numero do quadro',(z[5],z[3]==y[3]),(9,True));k.quadro();ok('o numero anda',(le(k)[3]-z[3])&255,1)
k.chama(0x1140e);z=le(k);ok('apagar geral: nada de cor velha',(any(z[0]),z[5]),(False,255))
k.quadro();le(k)
for _ in range(60):k.quadro()
ok('sem pedido por 50 quadros: para de copiar',le(k)[5],255)
lim=0x20002470+24*105;ant=k.r(lim,64);k.quadro();le(k);ok('nada alem do buffer dos LEDs',k.r(lim,64)==ant,True)
# relogio
def hora(b,g,c):
    k.w32(k.gp-0x694,g);k.w(0x40000024,struct.pack('<H',c));k.ch=1
    X.marca(k.c,0x172d8,0);return k.chama(0x1729e),k.r32(k.gp-0x694)
ok('relogio: anda, da a volta',[hora(0,g,c)[0] for g,c in((5,9),(0x7ff0,3),(0x18005,0x7000),(0x18005,5))],[9,0x8003,0x1f000,0x18005])
# cores ao vivo do computador tambem aparecem
k=novo([],PA)
o=Tec(OF);r=o.manda(pac(62,[0,0]));ok('oficial recusa o 62',r[2]==(62|128),False)
i=(u32*6)();X.info(k.c,i);x=i[4];k.manda(pac(62,[0,0]));X.info(k.c,i);print('instrucoes por pedido',i[4]-x)
print('FALHAS',F)
