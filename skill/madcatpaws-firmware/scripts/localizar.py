#!/usr/bin/env python3
"""Procura, em outro firmware, as rotinas que o patch usa. So le; nao altera nada.
  python3 localizar.py outro.bin [--json saida.json]
ARM usa as formas do MK60 2.0.5.0; RISC-V, as do AE64 Pro V0.0.5.0. Compara a FORMA das instrucoes (sem enderecos nem numeros), por hash. n = quantas instrucoes seguidas bateram.
EXATO = 1 lugar com 24+; PROVAVEL = 1 lugar com 10 a 23; AMBIGUO = varios; AUSENTE = nenhum. Tudo precisa ser conferido na desmontagem."""
import sys,json,os,re,hashlib,capstone
sys.dont_write_bytecode=True
from fw import *
NIV=(40,24,16,10)
import mapear
RV=[None]  # RISC-V: valor do gp
def decodifica(b):
    if mapear.processador(b)=='riscv':
        ini=mapear.carga(b,mapear.ponteiros(b,'riscv'))[0][0]+CAB; d=b[CAB:]; t={}
        md=capstone.Cs(capstone.CS_ARCH_RISCV,capstone.CS_MODE_RISCV32|capstone.CS_MODE_RISCVC)
        for i in range(0,len(d)-3,2):
            x=next(md.disasm_lite(d[i:i+4],ini+i,1),None)
            if x: t[ini+i]=(x[1],x[2],x[3])
        w=[int.from_bytes(d[k:k+4],'little') for k in(0,4)]; RV[0]=(ini+(w[0]&0xfffff000)+mapear.s12(w[1]>>20))&0xffffffff  # auipc gp; addi gp,gp
        return t
    RV[0]=None; md=capstone.Cs(capstone.CS_ARCH_ARM,capstone.CS_MODE_THUMB|capstone.CS_MODE_MCLASS); d=b[CAB:]; t={}
    for i in range(0,len(d)-3,2):
        x=next(md.disasm_lite(d[i:i+4],CARGA+i,1),None)
        if x: t[CARGA+i]=(x[1],x[2],x[3])
    return t
norma=lambda m,o:m+' '+(re.sub(r'(?<!\w)-?(0x[0-9a-f]+|\d+)','#',o) if RV[0] else re.sub(r'#-?(0x[0-9a-f]+|\d+)','#',o))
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
    if RV[0]: # lui + addi, ou lui/gp + leitura e escrita: cada endereco, na ordem
        lo={'gp':RV[0]}
        for _,m,o in w:
            c=m[2:] if m[:2]=='c.' else m; p=[x.strip() for x in o.split(',')]; q=re.match(r'(-?\w+)\((\w+)\)$',p[-1])
            if c=='lui': lo[p[0]]=int(p[1],0)<<12&0xffffffff; continue
            v=None
            if q and q[2] in lo: v=lo[q[2]]+int(q[1],0)
            elif c=='addi' and p[-2] in lo and re.match(r'-?(0x)?[0-9a-f]+$',p[-1]): v=lo[p[-2]]+int(p[-1],0)
            if v is not None and v&0xffffffff>=0x1000: r.append(v&0xffffffff)
            if c[0]!='s' and p[0]!='gp' and c[0]!='b':
                lo.pop(p[0],None)
                if c=='addi' and v is not None: lo[p[0]]=v&0xffffffff
            if c in('jal','jalr'): lo={k:x for k,x in lo.items() if k[0]=='s' or k=='gp'}
        return r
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
        r=res[k]={'estado':st,'n':n,'na_amostra':s['end'],'aqui':[hex(a) for a in l[:8]],'papel':s['papel'],'grupo':s['grupo']}
        if len(l)==1:
            c=constantes(janela(t,l[0],n)); v=s['const'][:len(c)]
            r['constantes']=[f'{x}->{y:#x}' for x,y in zip(v,c)]
    return res
if __name__=='__main__':
    if len(sys.argv)<2: raise SystemExit(__doc__)
    b=open(sys.argv[1],'rb').read(); placa,e=cabecalho(b)
    if e: raise SystemExit('PROBLEMA: '+'; '.join(e))
    ass=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','assinaturas-ae64pro-0.0.5.0.json' if mapear.processador(b)=='riscv' else 'assinaturas-mk60-2.0.5.0.json')))
    r=procura(b,ass)
    for k,x in r.items(): print(f"{x['estado']:9}n={x['n']:<3}{x['grupo']:9}{k:18}{x['na_amostra']} -> {', '.join(x['aqui']) or '-'}  {x['papel']}"+('\n'+' '*13+'  '.join(x['constantes']) if x.get('constantes') else ''))
    c={}
    for x in r.values(): c[x['estado']]=c.get(x['estado'],0)+1
    print('RESUMO',c)
    if '--json' in sys.argv: json.dump(r,open(sys.argv[sys.argv.index('--json')+1],'w'),indent=1)
