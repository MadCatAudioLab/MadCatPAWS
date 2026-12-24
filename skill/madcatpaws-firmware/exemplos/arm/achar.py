"""Acha, em outro firmware ARM desta familia, os enderecos do mapa. Cada simbolo tem ate 16 ancoras (trechos de 12 instrucoes, comparados pela forma); os votos precisam concordar."""
import sys,re,json,hashlib,collections,glob,os
sys.dont_write_bytecode=True
import capstone
CARGA=0x08008000; CAB=0x1000; N=12
norma=lambda m,o:m+' '+re.sub(r'#-?(0x[0-9a-f]+|\d+)','#',o)
num=lambda s:int(s.strip().lstrip('#'),0)
class Codigo:
    def __init__(s,b):
        s.b=b; md=capstone.Cs(capstone.CS_ARCH_ARM,capstone.CS_MODE_THUMB|capstone.CS_MODE_MCLASS); s.t={}
        for i in range(CAB,len(b)-3,2):
            x=next(md.disasm_lite(b[i:i+4],CARGA+i,1),None)
            if x: s.t[CARGA+i]=(x[1],x[2],x[3])
    def inicios(s): return s.t
    def ins(s,a,n):
        out=[]
        while len(out)<n:
            if a not in s.t: return None
            z,m,o=s.t[a]; out.append((a,m,o)); a+=z
        return out
    def janela(s,a):
        w=s.ins(a,N); return w and (w,hashlib.sha1('\n'.join(norma(m,o) for _,m,o in w).encode()).hexdigest()[:12])
    def txt(s,a,n): return '; '.join(m+(' '+o if o else '') for _,m,o in s.ins(a,n) or [])
    def u32(s,a): return int.from_bytes(s.b[a-CARGA:a-CARGA+4],'little')
def constantes(ins):
    """(indice do movw, indice do movt, valor)"""
    lo={}; r=[]
    for k,(a,m,o) in enumerate(ins):
        p=[x.strip() for x in o.split(',')]
        if m=='movw' and len(p)==2: lo[p[0]]=(k,num(p[1]))
        elif m=='movt' and p[0] in lo: r.append((lo[p[0]][0],k,num(p[1])<<16|lo[p[0]][1]))
    return r
def assinaturas(d): return [json.load(open(f)) for f in sorted(glob.glob(d+'/assinaturas-arm2-*.json'))]
def acha(b,ass):
    """{simbolo: (endereco ou None, votos a favor, votos contra)}"""
    C=Codigo(b); quer=collections.defaultdict(list)
    for nome,l in ass['simbolos'].items():
        for h,t,k in l: quer[h].append((nome,t,k))
    onde=collections.defaultdict(list)
    for a in C.t:
        w=C.janela(a)
        if w and w[1] in quer: onde[w[1]].append(w[0])
    votos=collections.defaultdict(collections.Counter)
    for h,l in onde.items():
        if len(l)!=1: continue   # so vale trecho que aparece uma vez
        ins=l[0]
        for nome,t,k in quer[h]:
            if t=='i': votos[nome][ins[k][0]]+=1
            elif t=='a': votos[nome][num(ins[k][2])]+=1
            else:
                for p,q,v in constantes(ins):
                    if (p,q)==(k//100,k%100): votos[nome][v]+=1
    r={}
    for nome in ass['simbolos']:
        c=votos[nome].most_common(2); f=c[0][1] if c else 0; contra=sum(votos[nome].values())-f
        r[nome]=(c[0][0] if f>=2 and contra*4<=f else None,f,contra)
    return C,r

def marcas_efeito(C,a):
    """trechos (hashes) da rotina de um efeito, ate a proxima rotina"""
    a&=~1; r=[]; i=a
    while i in C.t and i-a<6000:
        w=C.janela(i)
        if w: r.append(w[1])
        z,m,o=C.t[i]; i+=z
        if m in('b.w','bx') or (m in('pop.w','pop') and 'pc' in o): break
    return r
def tabela_efeitos(C,zona): t,n=C.u32(zona+32),C.u32(zona+36); return [C.u32(t+8*i+4) for i in range(n)]
def ordena_efeitos(C,zona,ref):
    """para cada efeito de referencia (1 = primeiro do MK60), a posicao na tabela deste firmware"""
    tem=[set(marcas_efeito(C,a)) for a in tabela_efeitos(C,zona)]; r=[]
    for formas in ref: p=sorted(((max(sum(h in t for h in q)/len(q) for q in formas),i) for i,t in enumerate(tem)),reverse=True); r.append(p[0][1] if p[0][0]>=.8 and p[1][0]<p[0][0]*.85 else None)
    return r
