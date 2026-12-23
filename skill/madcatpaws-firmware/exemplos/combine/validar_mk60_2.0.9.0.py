"""python3 -B validar_mk60_2.0.9.0.py oficial.bin corrigido.bin   As quatro provas de references/combine.md, com a sequencia completa: apertar, montar, enviar.
Molde para outros ARM: troque E pelos enderecos achados no firmware da pessoa, com o oficial dela. Precisa de unicorn."""
import sys,struct,random
from unicorn import *; from unicorn.arm_const import *
E=dict(aperta=0x08017904,solta=0x080159fc,monta=0x08017dcc,envia=0x08019778,fila=0x0801ac70,usb=0x200096ec,nkro=0x20000690,comparar=((0x20000600,0x100),(0x200046f8,0x70)))
R=[UC_ARM_REG_R0,UC_ARM_REG_R1]; SALVOS=[UC_ARM_REG_R4,UC_ARM_REG_R5,UC_ARM_REG_R6,UC_ARM_REG_R7,UC_ARM_REG_R8,UC_ARM_REG_R9,UC_ARM_REG_R10,UC_ARM_REG_R11]; VOLTA=0x08001000; SP=0x2000f000
class Fw:
    def __init__(s,b):
        u=s.u=Uc(UC_ARCH_ARM,UC_MODE_THUMB|UC_MODE_MCLASS); u.mem_map(0x08000000,0x100000); u.mem_write(0x08009000,b[0x1000:]); u.mem_map(0x20000000,0x20000); u.mem_map(0xe0000000,0x100000)
        u.mem_write(0xe000ed88,b'\0\0\xf0\0'); u.mem_write(E['usb'],b'\0\2\0\0'); s.rel=[]
        def hk(u,a,z,_): s.rel.append((u.reg_read(R[0]),bytes(u.mem_read(u.reg_read(R[1]),17)))); u.reg_write(UC_ARM_REG_PC,u.reg_read(UC_ARM_REG_LR))
        u.hook_add(UC_HOOK_CODE,hk,None,E['fila'],E['fila'])
    def call(s,a,*args):
        u=s.u
        for r,v in zip(R,args): u.reg_write(r,v)
        for i,r in enumerate(SALVOS): u.reg_write(r,0x1111*(i+1))
        u.reg_write(UC_ARM_REG_SP,SP); u.reg_write(UC_ARM_REG_LR,VOLTA|1); u.emu_start(a|1,VOLTA,count=10**6)
        assert u.reg_read(UC_ARM_REG_PC)==VOLTA and u.reg_read(UC_ARM_REG_SP)==SP and all(u.reg_read(r)==0x1111*(i+1) for i,r in enumerate(SALVOS)),'nao voltou certo'
    def passo(s,ap=(),so=()):
        n=len(s.rel)
        for x in ap: s.call(E['aperta'],*x)
        for x in so: s.call(E['solta'],*x)
        s.call(E['monta']); s.call(E['envia']); return s.rel[n:]
def le(rel):
    """computador lendo do primeiro ao ultimo bit: ([(modificadores, tecla)], o que ficou preso)"""
    est=set(); ev=[]
    for q,r in rel:
        if q!=E['nkro']: continue
        for i in range(1,17):
            for k in range(8):
                x=(i,k)
                if not r[i]>>k&1: est.discard(x)
                elif x not in est:
                    est.add(x)
                    if i<16: ev.append((sum(1<<b for a,b in est if a==16),(i-1)*8+k+4))
    return ev,est
def resolve(b,mostra=''):
    certo=True
    for nome,c in(('Ctrl+C',0x1106),('Ctrl+Shift+Z',0x131d),('Win+D',0x1807)):
        f=Fw(b); r=f.passo([(c,7)]); f.passo((),[(c,7)]); ev,preso=le(f.rel); ok=ev==[(c>>8&15,c&255)] and not preso; certo&=ok
        if mostra: print(f'{mostra:9} {nome:13}',' | '.join(x[1].hex(' ') for x in r),'->','certo' if ok else 'ERRADO, o computador le (modificador, tecla) = %s'%ev)
    return certo
def nada_mais(a,b):
    random.seed(5); igual=extra=0
    for _ in range(40):
        p,q=Fw(a),Fw(b); ativos=[]
        def um(ap,so):
            nonlocal igual,extra; x,y=p.passo(ap,so),q.passo(ap,so)
            if x==y: igual+=1; return
            extra+=1; ant=[z for z in p.rel[:len(p.rel)-len(x)] if z[0]==E['nkro']]; ant=ant[-1][1] if ant else bytes(17); m=y[0][1]; f=y[-1][1]
            assert y[1:]==x and y[0][0]==E['nkro'] and m[:1]==f[:1] and m[1:16]==ant[1:16] and m[16]==ant[16]|(f[16]&~ant[16]),(x,y)
        for _ in range(60):
            if ativos and (len(ativos)>8 or random.random()<.45): x=ativos.pop(random.randrange(len(ativos))); um((),[x])
            else:
                dono=random.choice([d for d in range(1,60) if d not in [y[1] for y in ativos]]); x=(random.choice([random.randint(4,29),random.randint(0xe0,0xe7),0x1000|random.randint(1,15)<<8|random.randint(4,29)]),dono); ativos.append(x); um([x],())
        while ativos: um((),[ativos.pop()])
        assert not le(q.rel)[1],'tecla presa'
        for e,n in E['comparar']: assert p.u.mem_read(e,n)==q.u.mem_read(e,n),'memoria diferente'
    return igual,extra
if __name__=='__main__':
    if len(sys.argv)!=3: raise SystemExit(__doc__)
    a,b=(open(x,'rb').read() for x in sys.argv[1:])
    assert not resolve(a,'oficial'),'PROVA 1 FALHOU: o erro nao existe neste arquivo; nao corrija'; print('prova 1: o erro existe')
    assert resolve(b,'corrigido'),'PROVA 2 FALHOU'; print('prova 2: a correcao resolve')
    i,e=nada_mais(a,b); assert e; dif=[k for k in range(0x1000,len(a)) if a[k]!=b[k]]; assert 0<len(dif)<=4 and dif[-1]-dif[0]<4,'mudou byte fora da chamada'
    print(f'prova 3: {i} passos iguais, {e} so com o relatorio extra, nada preso, {len(dif)} bytes trocados')
    assert nada_mais(a,a)[1]==0; print('prova 4: com o oficial no lugar do corrigido, a prova 2 falha (visto acima) e nao ha relatorio extra'); print('TUDO CERTO')
