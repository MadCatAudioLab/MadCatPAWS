#!/usr/bin/env python3
"""python3 desmontar.py arquivo.bin 0x08017b00 [quantas=40]   |   python3 desmontar.py arquivo.bin --refs 0x0801549c (quem chama) """
import sys,capstone
sys.dont_write_bytecode=True
from fw import *
if len(sys.argv)<3: raise SystemExit(__doc__)
b=open(sys.argv[1],'rb').read(); md=capstone.Cs(capstone.CS_ARCH_ARM,capstone.CS_MODE_THUMB|capstone.CS_MODE_MCLASS)
if sys.argv[2]=='--refs':
    alvo=int(sys.argv[3],0)&~1
    for i in range(CAB,len(b)-3,2):
        x=next(md.disasm_lite(b[i:i+4],CARGA+i-CAB,1),None)
        if x and x[2] in('bl','b.w','b') and x[3]==f'#{alvo:#x}': print(hex(x[0]),x[2],x[3])
        if i%4==0 and int.from_bytes(b[i:i+4],'little')&~1==alvo: print(hex(CARGA+i-CAB),'ponteiro')
else:
    a=int(sys.argv[2],0)&~1; n=int(sys.argv[3]) if len(sys.argv)>3 else 40
    for x in md.disasm(b[off(a):off(a)+n*4],a,n): print(f'{x.address:#x}  {x.bytes.hex():9} {x.mnemonic} {x.op_str}')
