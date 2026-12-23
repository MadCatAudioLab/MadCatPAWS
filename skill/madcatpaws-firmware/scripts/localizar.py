#!/usr/bin/env python3
"""Procura, em outro firmware, as rotinas que o patch usa. So le; nao altera nada.
  python3 localizar.py outro.bin [--json saida.json]
Compara a FORMA das instrucoes (sem enderecos nem numeros), por hash. n = quantas instrucoes seguidas bateram.
EXATO = 1 lugar com 24+; PROVAVEL = 1 lugar com 10 a 23; AMBIGUO = varios; AUSENTE = nenhum. Tudo precisa ser conferido na desmontagem."""
import sys,json,os,re,hashlib,capstone
sys.dont_write_bytecode=True
from fw import *
NIV=(40,24,16,10)
def decodifica(b):
    md=capstone.Cs(capstone.CS_ARCH_ARM,capstone.CS_MODE_THUMB|capstone.CS_MODE_MCLASS); d=b[CAB:]; t={}
    for i in range(0,len(d)-3,2):
        x=next(md.disasm_lite(d[i:i+4],CARGA+i,1),None)
        if x: t[CARGA+i]=(x[1],x[2],x[3])
    return t
norma=lambda m,o:m+' '+re.sub(r'#-?(0x[0-9a-f]+|\d+)','#',o)
def janela(t,a,n):
    out=[]
    while len(out)<n:
        if a not in t: return None
        z,m,o=t[a]; out.append((a,m,o)); a+=z
    return out
hx=lambda w:hashlib.sha256('\n'.join(norma(m,o) for _,m,o in w).encode()).hexdigest()[:16]
def constantes(w):
    """valores montados com movw+movt, na ordem"""
    lo={}; r=[]
    for _,m,o in w:
        p=o.split(', #')
        if len(p)==2 and m=='movw': lo[p[0]]=int(p[1],0)
        elif len(p)==2 and m=='movt' and p[0] in lo: r.append(int(p[1],0)<<16|lo[p[0]])
    return r
def procura(b,ass):
    t=decodifica(b); quer={}
    for k,s in ass.items():
        for n,h in s['h'].items(): quer.setdefault(int(n),{}).setdefault(h,[]).append(k)
    ach={k:{} for k in ass}
    for n,m in quer.items():
        for a in t:
            w=janela(t,a,n)
            if w:
                for k in m.get(hx(w),()): ach[k].setdefault(n,[]).append(a)
    res={}
    for k,s in ass.items():
        n=next((n for n in NIV if ach[k].get(n)),0); l=ach[k].get(n,[])
        st='AUSENTE' if not l else 'AMBIGUO' if len(l)>1 else 'EXATO' if n>=24 else 'PROVAVEL'
        r=res[k]={'estado':st,'n':n,'em_2.0.5.0':s['end'],'aqui':[hex(a) for a in l[:8]],'papel':s['papel'],'grupo':s['grupo']}
        if len(l)==1:
            c=constantes(janela(t,l[0],n)); v=s['const'][:len(c)]
            r['constantes']=[f'{x}->{y:#x}' for x,y in zip(v,c)]
    return res
if __name__=='__main__':
    if len(sys.argv)<2: raise SystemExit(__doc__)
    b=open(sys.argv[1],'rb').read(); placa,e=cabecalho(b)
    if e: raise SystemExit('PROBLEMA: '+'; '.join(e))
    ass=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','assinaturas-mk60-2.0.5.0.json')))
    r=procura(b,ass)
    for k,x in r.items(): print(f"{x['estado']:9}n={x['n']:<3}{x['grupo']:9}{k:18}{x['em_2.0.5.0']} -> {', '.join(x['aqui']) or '-'}  {x['papel']}"+('\n'+' '*13+'  '.join(x['constantes']) if x.get('constantes') else ''))
    c={}
    for x in r.values(): c[x['estado']]=c.get(x['estado'],0)+1
    print('RESUMO',c)
    if '--json' in sys.argv: json.dump(r,open(sys.argv[sys.argv.index('--json')+1],'w'),indent=1)
