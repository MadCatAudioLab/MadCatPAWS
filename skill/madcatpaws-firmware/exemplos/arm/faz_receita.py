"""python3 -B faz_receita.py oficial.bin aprovado_no_teste.bin saida.json "nome" "nome_do_arquivo"   Receita sem bytes do firmware: so as trocas e o codigo novo."""
import sys,json,base64,hashlib
o,n=[open(f,'rb').read() for f in sys.argv[1:3]]; h=lambda b:hashlib.sha256(b).hexdigest(); g=[]
for i in range(len(o)):
    if o[i]!=n[i]:
        if g and i==g[-1][1]: g[-1][1]=i+1
        else: g.append([i,i+1])
b=lambda x:base64.b64encode(x).decode()
json.dump({'nome':sys.argv[4]+' oficial','versao':'MadCatPAWS v10 (todas as funcoes)','saida':sys.argv[5],'estado':'EM TESTE: aprovado so no simulador, nunca gravado num teclado','sha256_oficial':h(o),'sha256_final':h(n),'trocas':[[x,b(n[x:y])] for x,y in g],'final':[['dados',b(n[len(o):])]]},open(sys.argv[3],'w'))
