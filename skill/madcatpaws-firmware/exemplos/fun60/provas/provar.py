"""python3 -B provar.py 2304|2307 oficial(.pacote ou .bin) [saida.bin]
Monta o patch do FUN60 em C a partir do oficial e roda todas as provas no simulador. Precisa de arm-none-eabi-gcc e de: pip install unicorn capstone. Uns 4 minutos."""
import sys,os,subprocess,zlib,shutil,tempfile
aqui=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(aqui,'..'))
if len(sys.argv)<3:raise SystemExit(__doc__)
m=sys.argv[1];b=open(sys.argv[2],'rb').read()
if b[0x5000:0x5008]!=b'AT32F405':b=zlib.decompress(b,-15)
d=tempfile.mkdtemp();of,no={'2304':('2304_v309','pro_v5'),'2307':('2307_v306','ultra_v5')}[m];open(f'{d}/{of}.bin','wb').write(b)
import monta;fim=os.path.abspath(sys.argv[3]) if len(sys.argv)>3 else None;monta.monta(m,f'{d}/{of}.bin',f'{d}/{no}.bin')
ruim=0
for t in('igual','igual_curso','camadas','camadas_avancadas','comandos_e_custo','socd','taphold_sticky','sorteio','bootloader','luz','rato'):
    r=subprocess.run([sys.executable,'-B',os.path.join(aqui,t+'.py')],env={**os.environ,'FUN60_PASTA':d,'FUN60_MODELO':m},capture_output=True,text=True)
    s=r.stdout.strip();mau=r.returncode or 'FALHA' in s or 'errados 0' not in s and 'errados' in s or 'erros 0' not in s and 'erros' in s;ruim+=bool(mau);print('##',t,'REPROVOU' if mau else 'ok');print(s or r.stderr[-600:])
if ruim:raise SystemExit(f'NAO ENTREGUE: {ruim} prova(s) reprovada(s)')
if fim:shutil.copy(f'{d}/{no}.bin',fim)
print('OK: todas as provas passaram.')
