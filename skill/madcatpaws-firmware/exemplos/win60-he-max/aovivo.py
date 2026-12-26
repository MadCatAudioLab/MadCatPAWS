"""Comando 61 (cores ao vivo): python3 aovivo.py saida.bin"""
import sys
src=open('luz.py').read();exec(src[:src.index('def cor(q)')],globals())
F=0;pal=lambda i,v:(60,[1,0x80+i]+[v>>s&255 for s in(0,8,16,24)])
def ok(n,a,b):
    global F;F+=a!=b;print('ok   ' if a==b else 'FALHA',n,'' if a==b else (a,b))
p=lambda i,l,n=None:pac(61,[i,n if n is not None else len(l)]+[c for x in l for c in x]);M=pac(61,[255,0,0])
Q=lambda k,i:k.r32(0x200020e8+4*i)
k=novo([],PA);ant=k.r(0x200020e8-64,64);dep=k.r(0x200020e8+504,64)
ok('resposta',abre(k.manda(p(22,[(1,2,3)]*19))),(61|128,[0x4d],True));ok('cores na ordem R G B',(Q(k,22),Q(k,40),Q(k,41)),(0xff010203,0xff010203,0))
k.manda(p(120,[(9,9,9)]*19));ok('fim da tabela: nada fora do quadro',(Q(k,125),k.r(0x200020e8-64,64)==ant,k.r(0x200020e8+504,64)==dep),(0xff090909,True,True))
k.manda(p(126,[(9,9,9)]*19));k.manda(p(200,[(7,7,7)]*19));k.manda(p(30,[(1,1,1)]*19,255));ok('indice e quantidade absurdos',(k.r(0x200020e8-64,64)==ant,k.r(0x200020e8+504,64)==dep,Q(k,48),Q(k,49)),(True,True,0xff010101,0))
# luz do perfil por cima, nas teclas escolhidas
def vai(prep,liga=1,passos=60):
    k=L(PA,prep,8,liga=liga);v=[]
    for i in range(passos):
        k.t+=5
        if i%5==0:
            for q in range(4):k.manda(p(21*(1+q),[(200,0,0)]*14))
            k.manda(M)
        x=k.laco()
        if x:v.append(x)
    return v[-1]
a=vai([]);b=vai([aj(3,0x0300ff00),pal(20,1)]+[aj(5,1<<22)]);ok('luz do perfil continua valendo na tecla dela',sum(x!=y for x,y in zip(a,b)),1)
ok('RGB desligado: acende do mesmo jeito',vai([],0)==a,True)
# troca de perfil e gravacao de ajustes no meio do envio
k=novo([],PA);k.manda(p(22,[(5,5,5)]*19));k.roda([],700);k.manda(pac(0,[112,1,255,255]));k.manda(p(22,[(5,5,5)]*19));k.roda([(5,A,1),(20,A,0)],60);ok('perfil troca e a tecla sai',(k.r(k.gp-0x6d8,1)[0],len(k.log)>0),(1,True))
# o comando 61 no oficial: recusado sem efeito
for n,x in(('oficial',OF),):
    k=Tec(x);q=k.r(0x200020e8,504);r=k.manda(p(22,[(1,2,3)]*19));print('  ',n,'responde',r[:8].hex() if r else None,'quadro igual',k.r(0x200020e8,504)==q)
print('FALHAS',F)
