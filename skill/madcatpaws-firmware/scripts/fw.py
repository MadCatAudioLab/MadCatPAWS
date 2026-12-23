"""Base comum: cabecalho do .bin da Sparklink, enderecos e desmontagem normalizada."""
import struct,zlib,hashlib
CARGA=0x08009000; CAB=0x1000; LIMITE=0x28000; MAGIA=bytes.fromhex('a55aafbe')
off=lambda a:a-CARGA+CAB
sha=lambda b:hashlib.sha256(b).hexdigest()
def cabecalho(b):
    """Devolve (placa, erros). Erros vazio = arquivo integro."""
    if len(b)<CAB+8 or b[:4]!=MAGIA: return None,['nao comeca com a5 5a af be: nao e um .bin de firmware Sparklink conhecido']
    placa,ini,tam,crc=struct.unpack_from('<4I',b,4); e=[]
    if ini!=CAB: e.append(f'inicio dos dados {ini:#x}, esperado {CAB:#x}')
    if tam!=len(b)-CAB: e.append(f'tamanho no cabecalho {tam}, real {len(b)-CAB} (arquivo cortado ou alterado)')
    if crc!=zlib.crc32(b[CAB:]): e.append('CRC32 nao confere (arquivo alterado ou corrompido)')
    if len(b)>LIMITE: e.append(f'{len(b)} bytes passa do limite medido no MK60 ({LIMITE})')
    sp,rst=struct.unpack_from('<2I',b,CAB)
    if sp&0xfff==0x197: e.append('processador RISC-V, nao ARM: o arquivo pode estar perfeito, mas nao ha patch pronto; use mapear.py')
    elif sp>>20!=0x200 or not CARGA<=rst<CARGA+len(b): e.append(f'vetor inicial estranho (pilha {sp:#x}, inicio {rst:#x}): criptografado ou outro endereco de carga')
    return placa,e
def fecha(img):
    """Refaz tamanho e CRC32 depois de editar."""
    img=bytearray(img); struct.pack_into('<2I',img,12,len(img)-CAB,zlib.crc32(bytes(img[CAB:]))); return bytes(img)
