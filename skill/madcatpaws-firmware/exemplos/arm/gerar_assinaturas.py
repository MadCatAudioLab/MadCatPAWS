"""python3 -B gerar_assinaturas.py amostra.bin mapa.py saida.json [nome]   Transforma o mapa de uma amostra em assinaturas (so hashes da forma do codigo, nada do firmware)."""
import sys,json,os,importlib.util,hashlib,collections
sys.dont_write_bytecode=True; D=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[D,D+'/../../scripts']
from achar import *
if __name__=='__main__':
    binf,mapa,saida=sys.argv[1:4]; b=open(binf,'rb').read(); sp=importlib.util.spec_from_file_location('mapa',mapa); M=importlib.util.module_from_spec(sp); sp.loader.exec_module(M)
    assert hashlib.sha256(b).hexdigest()==M.SHA,'nao e a amostra do mapa'
    C=Codigo(b); ini=C.inicios(); j={a:C.janela(a) for a in ini}; conta=collections.Counter(w[1] for w in j.values() if w); unico={a:w for a,w in j.items() if w and conta[w[1]]==1}
    def escolhe(l,quantos):
        l=sorted(set(l)); return l if len(l)<=quantos else [l[i*len(l)//quantos] for i in range(quantos)]
    ass={}
    for nome,x in M.CODIGO.items():
        dentro=[]; alvo=[]
        for a,(ins,h) in unico.items():
            for k,(e,m,o) in enumerate(ins):
                if e==x: dentro.append((h,'i',k))
                if m in('bl','b.w','b') and o==f'#{x:#x}': alvo.append((h,'a',k))
        ass[nome]=escolhe(dentro,8)+escolhe(alvo,8)
    for nome,x in M.DADOS.items():
        l=[]
        for a,(ins,h) in unico.items():
            for k,q,v in constantes(ins):
                if v==x: l.append((h,'c',k*100+q))
        ass[nome]=escolhe(l,14)
    pobre=[n for n,l in ass.items() if len(l)<2]; print('simbolos',len(ass),'com menos de 2 ancoras:',pobre)
    json.dump({'amostra':sys.argv[4] if len(sys.argv)>4 else M.SHA[:8],'janela':N,'simbolos':ass},open(saida,'w'),separators=(',',':')); print('gravado',saida,os.path.getsize(saida))
