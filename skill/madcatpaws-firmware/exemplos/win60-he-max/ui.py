"""Tela do app contra o firmware no simulador (WIN 60 ou WIN 68): OFICIAL=... python3 ui.py firmware.bin   (vite na porta 4179)"""
import sys,time;FW=sys.argv[1];sys.argv=['x',FW]
src=open('luz.py').read();exec(src[:src.index("if __name__")],globals())
from playwright.sync_api import sync_playwright as PW
B=open(FW,'rb').read();T=type('T',(),{})();cmds=[]
def nova(flash=None):
    k=L(B,efeito=8)
    if flash:k.w(0x8020000,flash);k.perfil(0)
    return k
T.f=nova();T.t=time.time()
def fw(h):
    b=bytes.fromhex(h);f=T.f;cmds.append(b[2]);ag=time.time();f.t+=max(1,int((ag-T.t)*1000));T.t=ag
    if b[2]==0 and b[4]==112 and b[5]<4:
        for _ in range(130):f.t+=5;f.volta()
    if b[2]==62 and b[4]==0:f.laco()
    try:r=f.manda(b)
    except Erro as e:print('EMU',h[:30],e);r=f.resp
    n=(r[1]+4+63)//64 if r else 0
    return {'r':[r[i*64:i*64+64].hex() for i in range(n)]}
FAKE='''(()=>{const hid=new EventTarget();const bin=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
class D extends EventTarget{vendorId=0x1ca2;productId=%d;productName='%s';collections=[{usagePage:0xffa0,usage:1}];opened=false;
async open(){this.opened=true}async close(){this.opened=false}
async sendReport(_,p){const o=await window.fw([...new Uint8Array(p)].map(x=>x.toString(16).padStart(2,'0')).join(''));
for(const x of o.r)setTimeout(()=>{const e=new Event('inputreport');e.data=new DataView(bin(x).buffer);e.reportId=0;this.dispatchEvent(e)},0)}}
let dev=new D();hid.getDevices=async()=>[dev];hid.requestDevice=hid.getDevices;Object.defineProperty(Navigator.prototype,'hid',{get:()=>hid,configurable:true})})()'''%((0x1901,'WIN 68 HE MAX') if W68 else (0x1902,'WIN 60 HE MAX'))
P=lambda l,c:struct.unpack('<H',T.f.r(0x2000441c+0x1f8+0xfc*l+2*(c[0]*21+c[1]),2))[0]
falhas=0
def ok(n,a,b):
    global falhas;c=a==b;falhas+=not c;print('ok   ' if c else 'FALHA',n,'' if c else f'\n   veio {a}\n   quis {b}',flush=True)
LUG=[(l,c) for l in range(1,6) for c in range(21) if struct.unpack('<H',OF[0x49a0-0x4000+2*(l*21+c):][:2])[0]]
with PW() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':1920,'height':960},accept_downloads=True);g=c.new_page()
  er=[];dl=[];g.on('pageerror',lambda x:er.append(str(x)));g.on('dialog',lambda x:(dl.append(x.message[:200]),x.accept()))
  g.expose_function('fw',fw);g.add_init_script(FAKE)
  def abre():
      g.goto('http://localhost:'+__import__('os').environ.get('PORTA','4179')+'/');g.click('.big-btn');g.wait_for_selector('.v1-casca',timeout=60000);g.wait_for_timeout(600)
  w=g.wait_for_timeout;pag=lambda n:(g.click(f'.menu-item[data-pagina="{n}"]'),w(300));lista=lambda n:(g.click(f'.subtabs button[data-lista="{n}"]'),w(300));aba=lambda n:(g.click(f'.v3-abas button[data-id="{n}"]'),w(300))
  rc=lambda k:g.locator(f'.v3-topo .key[data-rc="{k[0]}-{k[1]}"]');cl=lambda k:(rc(k).click(),w(150));NM=T.f.le(0,[38]+[255]*6)[1];foto=lambda n:g.screenshot(path=f'/tmp/u{NL}_{n}.png')
  abre();ok('nome, teclas e tag',(g.locator('.v3-topo .key').count(),g.locator('.selo-madcat').count(),'WIN %d HE MAX MadCat'%(68 if W68 else 60) in g.locator('body').inner_text(),g.locator('.page > .warn').count()),(NL,1,True,0))
  bordas=g.evaluate("(()=>{const m={};document.querySelectorAll('.v3-topo .key').forEach(e=>{const r=e.dataset.rc.split('-')[0];m[r]=Math.max(m[r]||0,Math.round(e.offsetLeft+e.offsetWidth))});return Object.values(m)})()");ok('todas as fileiras acabam na mesma borda',len(set(bordas)),1)
  # Rapid Trigger
  pag('performance');aba('rt');A_=(3,1);modo=lambda:T.f.r(0x20004a04+A_[0]*21+A_[1],1)[0]&0x3f
  cl(A_);tg=lambda t:g.locator(f'label.toggle:has-text("{t}")').last
  tg('Rapid Trigger nas teclas').click();w(700);ok('ligar o RT entra no continuo',modo(),0x20)
  tg('Rapid Trigger contínuo').click();w(700);ok('desligar o continuo: normal',modo(),0x30);foto('rt')
  T.f.t+=600;[T.f.volta() for _ in range(700) if [setattr(T.f,"t",T.f.t+1)]];abre();pag('performance');aba('rt');cl(A_);w(200);ok('volta normal depois de recarregar',(tg('Rapid Trigger nas teclas').locator('input').is_checked(),tg('Rapid Trigger contínuo').locator('input').is_checked()),(True,False))
  # luz: o desenho e o que os LEDs mostram, tecla por tecla
  LED={k:v[0] for k,v in mapa().items()}
  pag('luz');w(700)
  def cores():return {tuple(map(int,k.split('-'))):v for k,v in g.evaluate("Object.fromEntries([...document.querySelectorAll('.v3-topo .key')].map(e=>[e.dataset.rc,e.style.background]))").items()}
  T.f.manda(pac(60,[1,0x80+20,1,0,0,30]));T.f.manda(pac(60,[1,3,0,0,255,3])) # luz do perfil: vermelho parado, manter
  T.f.w(0x20002e88,[T.f.r(0x20002e88,1)[0]&~1]) # RGB desligado: so a luz do perfil
  ruim=[]
  for k in [(1,0),(1,NC-1),(2,5),(3,13),(4,0),(5,6),(5,NC-1 if W68 else 12),(4,12)]:
      i=k[0]*21+k[1]
      for j in range(4):T.f.manda(pac(60,[1,5+j]+list(struct.pack('<I',(1<<(i&31)) if i>>5==j else 0))))
      w(500);x=cores();v=[q for q,s in x.items() if s in('rgb(255, 0, 0)','rgb(251, 0, 0)','rgb(247, 0, 0)','rgb(243, 0, 0)','rgb(190, 0, 0)') or (s.startswith('rgb(') and s.endswith(', 0, 0)') and s!='rgb(0, 0, 0)')]
      if v!=[k]:ruim.append((k,v[:4],x[k]))
  ok('LED certo na tecla certa',ruim,[])
  for j in range(4):T.f.manda(pac(60,[1,5+j,0,0,0,0]))
  T.f.w(0x20002e88,[T.f.r(0x20002e88,1)[0]|1])
  # troca de perfil pela tecla: indicacao aparece durante a releitura, em efeito dinamico e em cor por tecla
  for nome in('efeito','cor por tecla'):
      if nome=='cor por tecla':
          for pf in(1,0):
              T.f.manda(pac(0,[112,pf,255,255]));T.f.roda([],50);r=T.f.le(24,[0]+[0]*14)[1];r[0]=1;r[39]=21;T.f.manda(pac(24,r[:43]));T.f.manda(pac(42,[1]+[x for k in(4,5,6) for x in(k,0,0,200)]));[T.f.volta() or setattr(T.f,'t',T.f.t+5) for _ in range(200)]
          abre();pag('luz');w(500)
      for pf in(1,0): # vermelho piscando 1 a 1,5 s na tecla do numero do perfil
          T.f.manda(pac(0,[112,pf,255,255]));T.f.manda(pac(60,[1,3,0,0,255,1]));T.f.manda(pac(60,[1,4,2,60,20,0]));T.f.manda(pac(60,[1,0x94,0,0,0,0]));i=22+0
          T.f.manda(pac(60,[1,5]+list(struct.pack('<I',1<<(22+pf)))))
      w(2500);T.f.t+=1000
      for _ in range(150):T.f.t+=5;T.f.volta()
      antes=g.locator('.config-btn small').inner_text();T.f.manda(pac(0,[112,1,255,255]));t0=time.time();v=[]
      while time.time()-t0<3.2:
          v.append((round(time.time()-t0,2),cores().get((1,2)),g.locator('.config-btn small').inner_text() if g.locator('.config-btn small').count() else ''));w(60)
      foto('troca_'+nome.split()[0]);ac=[t for t,s,_ in v if s and s.startswith('rgb(') and s.endswith(', 0, 0)')];ok(f'{nome}: a indicacao aparece na tecla 2 e o app acompanha o perfil ({antes} -> {v[-1][2]}; acesa de {ac[0] if ac else "-"} a {ac[-1] if ac else "-"} s, {len(ac)} quadros)',(len(ac)>5 and ac[0]<0.6 and ac[-1]>1.2,v[-1][2],len(ac)<len(v)),(True,'Perfil 2',True))
      T.f.manda(pac(0,[112,0,255,255]));w(2500)
  # predefinicoes e restaurar
  fab=lambda l,k:struct.unpack('<H',OF[0x49a0-0x4000+2*(l*126+k[0]*21+k[1]):][:2])[0]
  pag('teclas');lista('Predefinições');foto('pre');g.click('[data-preset=colemak-dh]');w(6000);FN=(5,10) if W68 else (5,12)
  ok('Colemak: letras, Caps e Fn2',([tn(P(0,(2,i))) for i in range(1,10)],P(0,(3,0)),P(0,FN)),(list('qwfpbjluy'),0xf001,0xf002))
  if W68:
      ex=[(1,14),(2,14),(3,14),(4,13),(4,14),(5,12),(5,13),(5,14)];ok('Colemak: setas e coluna da direita como de fabrica',([P(0,k) for k in ex],[P(1,k) for k in ex]),([fab(0,k) for k in ex],[fab(1,k) for k in ex]));ok('Fn2 nas setas: voltar, tocar, avancar',[hex(P(2,(5,x))) for x in(12,13,14)],['0x10b6','0x10cd','0x10b5'])
  for _ in range(150):T.f.t+=5;T.f.volta()
  g.click('[data-restaurar]');w(6000);d=[(l,k,hex(P(l,k)),hex(fab(l,k))) for l in range(4) for k in LUG if P(l,k)!=(0 if fab(l,k) in(0xf101,0xf102) else fab(l,k))];ok('Restaurar volta as teclas de fabrica nas 4 camadas',d,[])
  g.locator('.v1-camadas button',has_text='Fn1').click();w(300);foto('fn1')
  g.click('.config-btn');w(400)
  with g.expect_download() as x:g.click('button:has-text("Exportar")')
  x.value.save_as(f'/tmp/p{NL}.json');T.f=nova();abre();g.click('.config-btn');w(400)
  with g.expect_file_chooser() as fc:g.click('button:has-text("Importar")')
  fc.value.set_files(f'/tmp/p{NL}.json');w(9000);ok('importar leva o RT normal',modo(),0x30)
  pag('config');foto('config');ok('tela de gravar firmware presente',g.locator('.painel-fw').count(),1)
  g.click('.idioma');w(400);foto('en');print('erros',er,'\navisos',dl);falhas+=len(er);print('FALHAS',falhas);b.close()
