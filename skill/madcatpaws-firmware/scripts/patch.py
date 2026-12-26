#!/usr/bin/env python3
"""Identifica um .bin e aplica o patch MadCatPAWS so se for uma versao conhecida.
  python3 patch.py identificar arquivo.bin
  python3 patch.py aplicar oficial.bin saida.bin           etapa 1: o patch de sempre. No fim diz o espaco livre e se cabe a etapa 2
  python3 patch.py aplicar oficial.bin saida.bin --fn      etapa 2: o mesmo, mais os modos da Fn (so depois do sim da pessoa)
  python3 patch.py aplicar oficial.bin saida.bin --luz     etapa 3: o mesmo, mais o padrao de luz capturado do EchoRGB (so MK60 2.0.9.0, so se a pessoa pedir)"""
import sys,json,base64,glob,os
sys.dont_write_bytecode=True
from fw import *
MODOS=520 # bytes que os modos da Fn ocuparam no MK60 2.0.9.0; em RISC-V a conta e outra: medir
VELHOS={'e232a0fcd632a286e1fe8bd59e02bb8d68ff952cbb6bdebedafd22b0ddcde6ea':'MK60 2.0.5.0 oficial','901f9ce6d2737a0dc631f78b37754a0852338c94cdaed778cf3d1af48daedb47':'MK60 2.0.5.0 com o patch v9','c4ebec35cff78ec0d4d8d13fb5663a1d3d106fa2e970e0c76c2eb7be2bf1523b':'MK60 2.0.5.0 com o patch v10'}
def limite(b,r=None): return r['limite'] if r and 'limite' in r else 0x40000 if int.from_bytes(b[CAB:CAB+4],'little')&0xfff==0x197 else LIMITE
def receitas():
    d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
    return [json.load(open(f)) for f in sorted(glob.glob(d+'/patch-*.json'))]
def aplica(b,r):
    if sha(b)!=r['sha256_oficial']: raise SystemExit('RECUSADO: o arquivo nao e exatamente '+r['nome'])
    o=bytearray(b)
    for pos,x in r['trocas']: x=base64.b64decode(x); o[pos:pos+len(x)]=x
    for op in r['final']: o+=b[op[1]:op[1]+op[2]] if op[0]=='copia' else base64.b64decode(op[1])
    o=bytes(o)
    if sha(o)!=r['sha256_final'] or (not r.get('sem_cabecalho') and cabecalho(o)[1]): raise SystemExit('ERRO: o resultado nao confere; nada foi gravado')
    return o
if __name__=='__main__':
    fn='--fn' in sys.argv; luz='--luz' in sys.argv; sys.argv=[x for x in sys.argv if x not in('--fn','--luz')]
    if len(sys.argv)<3 or sys.argv[1] not in('identificar','aplicar') or (sys.argv[1]=='aplicar' and len(sys.argv)!=4): raise SystemExit(__doc__)
    b=open(sys.argv[2],'rb').read(); h=sha(b); rs=receitas()
    if b[:2]==b'MZ': raise SystemExit('PROGRAMA .EXE, nao .bin: o firmware esta dentro dele. Extraia antes: references/win60-he-max.md')
    # a familia antiga (v1, como o WIN 60 HE MAX) nao tem cabecalho com placa e CRC: so a soma do arquivo inteiro diz o que ele e
    seca=any(r.get('sem_cabecalho') and h in(r['sha256_oficial'],r['sha256_final'],*r.get('antigos',())) for r in rs)
    placa,e=(None,[]) if seca else cabecalho(b)
    print('SHA-256',h,'|',len(b),'bytes | placa',hex(placa) if placa is not None else '-')
    for x in e: print('PROBLEMA:',x)
    todas=[r for r in rs if r['sha256_oficial']==h]; r=next((r for r in todas if r.get('etapa',1)==1),None); r2=next((r for r in todas if r.get('etapa')==2),None); r3=next((r for r in todas if r.get('etapa')==3),None); f=next((r for r in rs if r['sha256_final']==h),None)
    velho=next((r for r in rs if h in r.get('antigos',())),None)
    if h in VELHOS: print('VERSAO ANTIGA:',VELHOS[h]+'. O patch do MK60 agora e feito so sobre a 2.0.9.0, em C, com as mesmas funcoes. Peca o oficial 2.0.9.0, que esta no historico de versoes do hub.')
    elif velho: print('PATCH ANTIGO:',velho['nome'],'com uma versao anterior. Peca o .bin oficial e aplique a atual.')
    elif f: print('JA TEM O PATCH:',f['nome'],f['versao'])
    elif r: print('CONHECIDO:',r['nome'],'-> patch',r['versao'],'disponivel'); print('ESTADO:',r.get('estado','aprovado num teclado de verdade'))
    else: print('DESCONHECIDO: nao ha patch pronto.',('Mesma placa do MK60, outra versao.' if placa==0x150004 else 'Outra placa.')+' Proximo passo: mapear.py e combine.py procurar' if not e else 'Leia as linhas PROBLEMA acima.')
    if sys.argv[1]=='aplicar':
        if fn and not r2: raise SystemExit('RECUSADO: nao ha receita dos modos da Fn para este firmware; veja references/modos-fn.md')
        if fn: r=r2; print('ESTADO:',r.get('estado','aprovado num teclado de verdade'))
        if luz and not r3: raise SystemExit('RECUSADO: o padrao de luz capturado so existe para o MK60 2.0.9.0')
        if luz: r=r3; print('ESTADO:',r.get('estado','aprovado num teclado de verdade'))
        if not r: raise SystemExit('RECUSADO: nada foi gravado')
        o=aplica(b,r); open(sys.argv[3],'wb').write(o); print('OK: gravado',sys.argv[3],len(o),'bytes, SHA-256',sha(o))
        m=limite(o,r); livre=m-len(o); print('ESPACO LIVRE:',livre,'bytes de',m,*(['| mais',r['livre_dentro'],'dentro do arquivo, em dois trechos: references/patch-em-c.md'] if 'livre_dentro' in r else []))
        if luz: print('COMPLETO: ja traz os modos da Fn e o padrao de luz; nao ha outra etapa')
        elif r.get('modos_fn') and r.get('etapa',1)==1: print('ETAPA 2: nao ha; os modos da Fn ja estao neste arquivo')
        elif not fn: print('ETAPA 2 (modos da Fn):',('CABE, receita pronta: diga o espaco e pergunte se prossegue' if r2 else 'pode caber, sem receita pronta: diga o espaco e pergunte se prossegue') if livre>=MODOS else 'NAO CABE: nao ofereca')
