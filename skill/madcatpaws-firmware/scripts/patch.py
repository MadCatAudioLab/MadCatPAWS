#!/usr/bin/env python3
"""Identifica um .bin e aplica o patch MadCatPAWS so se for uma versao conhecida.
  python3 patch.py identificar arquivo.bin
  python3 patch.py aplicar oficial.bin saida.bin"""
import sys,json,base64,glob,os
sys.dont_write_bytecode=True
from fw import *
def receitas():
    d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
    return [json.load(open(f)) for f in sorted(glob.glob(d+'/patch-*.json'))]
def aplica(b,r):
    if sha(b)!=r['sha256_oficial']: raise SystemExit('RECUSADO: o arquivo nao e exatamente '+r['nome'])
    o=bytearray(b)
    for pos,x in r['trocas']: x=base64.b64decode(x); o[pos:pos+len(x)]=x
    for op in r['final']: o+=b[op[1]:op[1]+op[2]] if op[0]=='copia' else base64.b64decode(op[1])
    o=bytes(o)
    if sha(o)!=r['sha256_final'] or cabecalho(o)[1]: raise SystemExit('ERRO: o resultado nao confere; nada foi gravado')
    return o
if __name__=='__main__':
    if len(sys.argv)<3 or sys.argv[1] not in('identificar','aplicar') or (sys.argv[1]=='aplicar' and len(sys.argv)!=4): raise SystemExit(__doc__)
    b=open(sys.argv[2],'rb').read(); placa,e=cabecalho(b); h=sha(b)
    print('SHA-256',h,'|',len(b),'bytes | placa',hex(placa) if placa is not None else '-')
    for x in e: print('PROBLEMA:',x)
    rs=receitas(); r=next((r for r in rs if r['sha256_oficial']==h),None); f=next((r for r in rs if r['sha256_final']==h),None)
    velho=next((r for r in rs if h in r.get('antigos',())),None)
    if velho: print('PATCH ANTIGO:',velho['nome'],'com uma versao anterior e incompleta. Peca o .bin oficial e aplique a atual.')
    elif f: print('JA TEM O PATCH:',f['nome'],f['versao'])
    elif r: print('CONHECIDO:',r['nome'],'-> patch',r['versao'],'disponivel'); print('ESTADO:',r.get('estado','aprovado num teclado de verdade'))
    else: print('DESCONHECIDO: nao ha patch pronto.',('Mesma placa do MK60, outra versao.' if placa==0x150004 else 'Outra placa.')+' Proximo passo: mapear.py e combine.py procurar' if not e else 'Leia as linhas PROBLEMA acima.')
    if sys.argv[1]=='aplicar':
        if not r: raise SystemExit('RECUSADO: nada foi gravado')
        o=aplica(b,r); open(sys.argv[3],'wb').write(o); print('OK: gravado',sys.argv[3],len(o),'bytes, SHA-256',sha(o))
