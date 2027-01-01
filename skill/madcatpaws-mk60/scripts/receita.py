#!/usr/bin/env python3
"""Aplica a receita MadCatPAWS no .bin oficial do MK60 2.0.9.0. So precisa do Python.
  python3 receita.py identificar arquivo.bin
  python3 receita.py aplicar oficial.bin saida.bin
So aceita o arquivo oficial exato, e so grava se o resultado for identico, byte a byte, ao que foi testado."""
import sys,os,json,base64,hashlib,zlib,struct
sha=lambda b:hashlib.sha256(b).hexdigest(); INICIO=0x1000; PLACA=0x150004
R=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','receita-mk60-2.0.9.0-v20.json')))
OUTROS={'730246b820ed16b0493bf6fa41145f7efb8d66ad8dd97fb7d6f0d1df03a87ae3':'MK60 com a MadCatPAWS v19','8daa2f78ade5703a897f541d0483770b2d7002e3f6bb9a668098a6122231c3ac':'MK60, reescrita igual a oficial, sem funcoes','7660ef42d3a733c540f88285ec80289b16602fa4d9cd8fb3dd712d95419ff212':'MK60 com a MadCatPAWS v18','cb07bf4c15f7ca3b0ea6bd927e4440d77c42830d8a081bce084d28ade398930f':'MK60, reescrita igual a oficial, sem funcoes'}
def problema(b):
    """None = arquivo Sparklink inteiro, do MK60"""
    if len(b)<INICIO+8 or b[:4]!=bytes.fromhex('a55aafbe'): return 'nao e um .bin de firmware do MK60'
    placa,ini,tam,crc=struct.unpack_from('<4I',b,4)
    if placa!=PLACA: return f'e de outro teclado (placa {placa:#x})'
    if ini!=INICIO or tam!=len(b)-INICIO: return 'esta cortado ou tem bytes a mais'
    if crc!=zlib.crc32(b[INICIO:]): return 'foi alterado ou esta corrompido'
def identifica(b):
    h=sha(b)
    if h==R['sha256_oficial']: return 'CONHECIDO','e o oficial 2.0.9.0 do MK60; receita '+R['versao']+' disponivel'
    if h==R['sha256_final']: return 'JA TEM',R['versao']
    if h in OUTROS: return 'OUTRA VERSAO NOSSA',OUTROS[h]+'. Peca o .bin oficial 2.0.9.0'
    p=problema(b)
    if p: return 'PROBLEMA','o arquivo '+p
    return 'OUTRA VERSAO','firmware do MK60, mas nao o oficial 2.0.9.0. Peca o .bin oficial 2.0.9.0, que esta no historico de versoes do hub'
def aplica(b):
    if sha(b)!=R['sha256_oficial']: raise SystemExit('RECUSADO: o arquivo nao e exatamente o '+R['nome'])
    o=bytearray(b)
    for onde,x in R['trocas']: x=base64.b64decode(x); o[onde:onde+len(x)]=x
    o=bytes(o)
    if sha(o)!=R['sha256_final'] or problema(o): raise SystemExit('ERRO: o resultado nao confere; nada foi gravado')
    return o
if __name__=='__main__':
    a=sys.argv
    if not (len(a)==3 and a[1]=='identificar' or len(a)==4 and a[1]=='aplicar'): raise SystemExit(__doc__)
    b=open(a[2],'rb').read(); print('SHA-256',sha(b),'|',len(b),'bytes'); print(*identifica(b),sep=': ')
    if a[1]=='aplicar':
        o=aplica(b); open(a[3],'wb').write(o); print('OK: gravado',a[3],'|',len(o),'bytes | CRC',f'{zlib.crc32(o[INICIO:]):08x}','| SHA-256',sha(o))
