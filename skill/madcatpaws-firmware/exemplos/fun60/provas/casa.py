import capstone as C,re,struct,sys
B=0x08000000
A=open('2307_v306.bin','rb').read();P=open('2304_v309.bin','rb').read()
def MD():
    m=C.Cs(C.CS_ARCH_ARM,C.CS_MODE_THUMB|C.CS_MODE_MCLASS);m.skipdata=True;return m
def lista(D):
    o=[]
    for i in MD().disasm(D[0x5200:],B+0x5200):
        s=i.op_str;lit=None;alvo=None
        m=re.search(r'\[pc, #(\w+)\]',s)
        if m and i.mnemonic.startswith('ldr'):
            k=(i.address-B+4&~3)+int(m[1],0)
            if k+4<=len(D):lit=struct.unpack('<I',D[k:k+4])[0]
            s=s.split('[pc')[0]+'LIT'
        elif re.match(r'^(bl|b\w*|b\.w|cbz|cbnz)(\.w)?$',i.mnemonic) and '#0x' in s:
            alvo=int(s.split('#')[-1],16);s=s.split('#')[0]+'ALVO'
        o.append((i.address,i.mnemonic+' '+s,lit,alvo))
    return o
LA,LP=lista(A),lista(P);IA={x[0]:n for n,x in enumerate(LA)};IP={x[0]:n for n,x in enumerate(LP)}
from collections import defaultdict
K=6;idx=defaultdict(list)
for n in range(len(LP)-K):idx[tuple(x[1] for x in LP[n:n+K])].append(n)
def acha(a,maxn=60):
    """melhor lugar no Pro para a instrucao em a (usa contexto dos dois lados)"""
    n=IA[a];best=[]
    votos=defaultdict(int)
    for d in range(-25,maxn):
        if 0<=n+d<len(LA)-K:
            c=idx.get(tuple(x[1] for x in LA[n+d:n+d+K]),())
            if len(c)<=6:
                for q in c:votos[q-d]+=1.0/len(c)
    return sorted(((round(v,1),hex(LP[q][0]),LP[q][1]) for q,v in votos.items() if 0<=q<len(LP)),reverse=True)[:3]
# mapa de literais (RAM) por alinhamento de blocos
def ram():
    from difflib import SequenceMatcher
    v=defaultdict(lambda:defaultdict(int))
    m=SequenceMatcher(None,[x[1] for x in LA],[x[1] for x in LP],autojunk=False)
    return m,v
if __name__=='__main__':
    for x in sys.argv[1:]:
        a=int(x,16);print(x,LA[IA[a]][1] if a in IA else 'SEM INSTR',acha(a) if a in IA else '')
