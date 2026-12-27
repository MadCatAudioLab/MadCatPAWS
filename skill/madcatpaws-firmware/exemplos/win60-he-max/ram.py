"""A sobra de RAM em 0x20007386 a 0x20007400 fica intocada pelo firmware oficial, com luz, teclas e funcoes avancadas (menos SOCD e RS, que o patch substitui): python3 ram.py saida.bin"""
import sys
src=open('luz.py').read();exec(src[:src.index("if __name__")],globals())
import pesado as pe
F=0;pad=bytes((i*7+3)&255 for i in range(0x7a))
for sem in range(3):
    k=novo([x for x in pe.AV if x[0] not in(44,45)],OF);k.w(0x20007386,pad);k.roda(*pe.sorteia(random.Random(sem),200,pe.TODAS));k.chama(0x1328a,1);k.manda(pac(0,[112,1,255,255]));F+=k.r(0x20007386,0x7a)!=pad
for e in range(1,22):
    k=L(OF,efeito=e);k.w(0x20007386,pad)
    for i in range(60):k.t+=17;k.quadro()
    F+=k.r(0x20007386,0x7a)!=pad
print('FALHAS',F)
