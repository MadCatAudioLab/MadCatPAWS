"""O app no Chrome contra o .bin da v4 rodando no emulador (FUN60 Pro e Ultra).
Antes: provas/provar.py uma vez; os .bin numa pasta com os nomes 2304_v309, pro_v4, 2307_v306, ultra_v4; em app/: npx vite --port 5199. pip install unicorn capstone playwright.
FUN60_PASTA=pasta FUN60_MODELO=2304 python3 -B tools/fun60-app-no-firmware.py"""
import os,sys,json,re
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../skill/madcatpaws-firmware/exemplos/fun60/provas'))
from lab import *
from playwright.sync_api import sync_playwright
Lab.semradio=True
m=SO;no={'2304':'pro_v4','2307':'ultra_v4'}[m];FN=71 if m=='2304' else 65
FALSO='''(()=>{class Dev extends EventTarget{constructor(u){super();this.vendorId=0x3151;this.productId=0x5030;this.productName='MonsGeek Keyboard';this.opened=false;this.collections=[{usagePage:0xffff,usage:u,featureReports:u===2?[{reportId:0}]:[]}]}
async open(){this.opened=true}async close(){this.opened=false}
async sendFeatureReport(n,p){await window.fw([...p].map(x=>x.toString(16).padStart(2,'0')).join(''))}
async receiveFeatureReport(){const h=await window.fw('le');return new DataView(Uint8Array.from(h.match(/../g).map(x=>parseInt(x,16))).buffer)}}
const ds=[new Dev(1),new Dev(2)],hid=new EventTarget();hid.getDevices=async()=>ds;hid.requestDevice=async()=>ds;Object.defineProperty(navigator,'hid',{value:hid});})()'''
X=P(no);ok=mau=0
def fw(l):
    if l=='le':X.f.voltas(4);return X.f.le_().hex()
    X.f.manda(H(l));return ''
def ve(n,v,c):
    global ok,mau
    if v==c:ok+=1
    else:mau+=1;print('FALHA',n,'\n  veio',str(v)[:300],'\n  quer',str(c)[:300])
def toca(k):a=X.ev(k,1);X.ev(k,0);return a[0][0] if a else None
S=lambda p,f3=0:0x08038000+p*0x800+(0x4800 if f3 else 0)
g=lambda a:X.m_(a,4).hex()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=b.new_context(viewport={'width':1536,'height':820},accept_downloads=True);p=c.new_page();er=[];dl=[]
    p.on('pageerror',lambda e:er.append(str(e)));p.on('dialog',lambda d:(dl.append(d.message),d.accept()));c.expose_function('fw',fw);p.add_init_script(FALSO)
    def abre():
        p.goto('http://127.0.0.1:5199/');p.wait_for_timeout(1500)
        if not p.locator('.v3-topo [data-rc="3-1"]').count():p.locator('button',has_text=re.compile('^\\s*Conectar')).first.click()
        p.wait_for_selector('.v3-topo [data-rc="3-1"]',timeout=120000);livre()
    def livre():p.wait_for_timeout(120);p.wait_for_function("()=>{const a=document.querySelector('.v3-casca');return a&&!a.inert}",timeout=90000);p.wait_for_timeout(200)
    def bt(s):p.locator(s).first.click();p.wait_for_timeout(200)
    tec=lambda k:(p.locator(f'.v3-topo [data-rc="{k%6}-{k//6}"]').first.click(),p.wait_for_timeout(120))
    txt=lambda k:p.locator(f'.v3-topo [data-rc="{k%6}-{k//6}"]').inner_text().split('\n')
    def poe(k,v):tec(k);p.locator(f'.content [data-v="{v}"]').first.click();livre();tec(k)
    modo=lambda x:(p.locator(f'input[name=modo-fn-v3][value="{x}"]').click(),livre())
    Q,W_,E_,CAPS,CTRL,A_,Z=8,14,20,3,5,9,10
    abre()
    ve('selo',p.locator('.selo-madcat').count(),1);ve('menu',[x.inner_text() for x in p.locator('.menu-item').all()],['Teclas','Iluminação RGB','Mais'])
    ve('categorias',[x.inner_text() for x in p.locator('.subtabs button').all()],['Predefinições','Básico','Especial','Caracteres','Mídia','Iluminação','Controle']+(['Conexão'] if m=='2307' else [])+['Mouse','Macros','Combine']);ve('abre em Basico',p.locator('.subtabs button.on').inner_text(),'Básico')
    ve('camadas',[x.inner_text() for x in p.locator('[data-camada]').all()],['Camada principal','Camada Fn1','Camada Fn2','Camada Fn3']);ve('Fn e a Fn1',[x for x in txt(FN) if x],['Fn1','Momentary'])
    bt('[data-id=especial]');ve('Especial',[x.get_attribute('data-v') for x in p.locator('.content [data-v]').all()],['00000000','0a010000','0a010100','0a010200'])
    ve('nao sobrou nada velho',[w for w in('de fábrica','Trocar Fn','comum','própria') if w in p.inner_text('body')],[])
    # modo da propria tecla Fn
    bt('[data-camada="1"]');ve('quadro aceso em momentary',(p.locator('input[name=modo-fn-v3]').first.is_disabled(),p.locator('input[name=modo-fn-v3]:checked').get_attribute('value')),(False,'0'))
    X.ev(FN,1);ve('Fn+1 = F1',toca(7),'00003a00');X.ev(FN,0);ve('solta',toca(7),'00001e00')
    modo(1);toca(FN);ve('one-shot',[toca(7),toca(7)],['00003a00','00001e00'])
    modo(2);toca(FN);r=[toca(7),toca(13)];toca(FN);ve('toggle',r+[toca(7)],['00003a00','00003b00','00001e00']);ve('etiqueta off',[x for x in txt(FN) if x],['Fn1','Toggle','off'])
    bt('[data-camada="0"]');ve('etiqueta on',[x for x in txt(FN) if x],['Fn1','Toggle','on']);bt('[data-camada="1"]');tec(FN);ve('a volta nao se edita','é a volta' in p.locator('.content').inner_text(),True);tec(FN);modo(0)
    # Fn2 e Fn3
    bt('[data-camada="2"]');ve('Fn2 sem tecla: apagado e com aviso',(p.locator('input[name=modo-fn-v3]').first.is_disabled(),'Nenhuma tecla abre a Fn2' in p.locator('.modo-fn-caixa').inner_text()),(True,True));bt('[data-ir-principal]')
    bt('[data-id=especial]');poe(CAPS,'0a010100');poe(CTRL,'0a010200')
    bt('[data-camada="2"]');bt('[data-id=midia]');poe(Q,'0300e200');ve('Fn2+Q gravada',g(S(0)+0x200+Q*4),'0300e200');X.ev(CAPS,1);ve('Fn2+Q',[toca(Q),toca(W_)],['0300e200','00001a00']);X.ev(CAPS,0)
    bt('[data-camada="3"]');bt('[data-id=mouse]');poe(Q,'0100f000');ve('Fn3+Q gravada',g(S(0,1)+Q*4),'0100f000');X.ev(CTRL,1);ve('Fn3+Q',toca(Q),'0100f000');X.ev(CTRL,0);modo(2);toca(CTRL);r=toca(Q);toca(CTRL);ve('Fn3 toggle',[r,toca(Q)],['0100f000','00001400'])
    bt('[data-id=combo]');tec(W_);p.locator('.content [data-code="5"]').first.click();livre();tec(W_);ve('Basico',g(S(0,1)+W_*4),'00000500')
    bt('[data-id=combine]');tec(W_);p.locator('.content button',has_text='Ctrl').first.click();p.locator('.content [data-code="6"]').first.click();livre();tec(W_);ve('Combine',g(S(0,1)+W_*4),'00e00600')
    bt('[data-id=combo]');tec(E_);p.locator('.content [data-code="7"]').first.click();livre();tec(E_);ve('Basico depois do Combine: sem Ctrl',g(S(0,1)+E_*4),'00000700')
    p.locator('.content input[type=text]').fill('mudo');p.wait_for_timeout(200);ve('busca',[x.inner_text() for x in p.locator('.content .keybtn').all()],['Mudo']);p.locator('.content input[type=text]').fill('')
    ve('so o perfil 1 mudou',[X.m_(S(q)+0x7fc,4)==b'1FPM' for q in range(4)],[True,False,False,False])
    # Mac
    bt('[data-sistema=MAC]');livre();bt('[data-id=midia]');poe(Q,'0300cd00');ve('Fn3 do Mac',g(S(0,1)+0x400+Q*4),'0300cd00');bt('[data-sistema=WIN]');livre()
    # Caps
    bt('[data-pagina=luz]');bt('[data-id=caps]');p.locator('.v3-lado .toggle').first.click();livre();p.locator('[data-hex="#00ff00"]').click();livre();p.wait_for_timeout(300)
    ve('cor no firmware',g(0x0803c000+1344),'0100ff00');X.w(X.A.CAPS,2);X.f.voltas(300);d=X.m_(X.A.QUADRO+28*24,24);ve('Caps verde nos LEDs',[sum((d[j*8+k]==0xf0)<<7-k for k in range(8)) for j in range(3)],[169,0,0]);X.w(X.A.CAPS,0)
    # MT com Fn3 toggle no toque e Fn2 no segurar
    bt('[data-pagina=teclas]');bt('[data-grupo="Teclas avançadas"]');bt('[data-id=MT]');tec(A_)
    for i,v in((0,'0a010202'),(1,'0a010100')):
        p.locator('.slot button').nth(i).click();p.wait_for_timeout(200);p.locator('dialog[open] button',has_text='Especial').click();p.wait_for_timeout(100);p.locator(f'dialog[open] [data-v="{v}"]').click();p.wait_for_timeout(200)
    p.locator('.adv-form button',has_text='Salvar').click();livre();ve('MT',[g(X.A.MAPARAM+A_*4),g(X.A.MAPARAM+512+A_*4)],['0a010100','0a010202'])
    # exportar, importar no 3, restaurar so o 1
    bt('.config-btn')
    with p.expect_download() as dw:p.locator('[data-perfil="0"] button',has_text='Exportar').last.click()
    dw.value.save_as(FB+f'{m}.json');livre();j=json.load(open(FB+f'{m}.json'));ve('arquivo',(j['paws']['camadas'],len(j['paws']['fns']),j['paws']['fns'][4][Q],j['paws']['caps']),(3,6,[1,0,240,0],[1,0,255,0]))
    def importa(arq,n):
        with p.expect_file_chooser() as fc:p.locator(f'.cfg-item[data-perfil="{n}"] button',has_text='Importar').click()
        fc.value.set_files(arq);p.wait_for_timeout(1500);livre();p.wait_for_function("()=>!document.querySelector('dialog[open]')",timeout=120000);livre()
    importa(FB+f'{m}.json',2)
    ve('perfil 3 igual ao 1',(X.m_(S(2),0x7f8)==X.m_(S(0),0x7f8),X.m_(S(2,1),0x5f8)==X.m_(S(0,1),0x5f8),g(0x0803c000+1344+8)),(True,True,'0100ff00'))
    # arquivo antigo (v3): 1 = Fn1, 2 = Fn2
    v=json.load(open(FB+f'{m}.json'));pw_=v['paws'];del pw_['camadas'];del pw_['caps'];pw_['propria']=True;pw_['fns']=pw_['fns'][:4];v['base'][CAPS]=[10,1,1,0];v['base'][CTRL]=[10,1,2,1];v['base'][FN]=[10,1,0,0];v['sub'][1][A_]=[10,1,2,2];json.dump(v,open(FB+'velho.json','w'))
    importa(FB+'velho.json',1);X.man(4,1,v=60);ve('arquivo da v3 convertido',[g(X.A.MAPARAM+k*4) for k in(CAPS,CTRL,FN)]+[g(X.A.MAPARAM+512+A_*4)],['0a010000','0a010101','0a010000','0a010102']);X.man(4,0,v=60)
    abre();bt('[data-camada="2"]');ve('releu',[x for x in txt(Q) if x],['Mudo','Q'] if txt(Q)[0]=='Mudo' else ['Q','Mudo'])
    s3=X.m_(S(2),0x800);bt('[data-restaurar]');livre();p.wait_for_timeout(500);livre()
    ve('restaurado',(X.m_(S(0),4).hex(),X.m_(S(0,1),4).hex(),g(X.A.MAPARAM+CAPS*4),g(X.A.MAPARAM+CTRL*4),X.m_(S(2),0x800)==s3),('ffffffff','ffffffff','00003900','0000e000',True));ve('tela depois',[x for x in txt(Q) if x],['Q'])
    ve('MT ficou',g(X.A.MAPARAM+A_*4),'0a010100')
    # predefinicoes: olhar nao muda nada; carregar muda so este perfil
    RALT,APP,RC,G_=(65,77,83,33) if m=='2304' else (59,71,77,33);seg=lambda k,l:(X.ev(k,1),[toca(x) for x in l],X.ev(k,0))[1]
    bt('[data-camada="0"]');fl=X.m_(0x08028000,0x18000);bt('[data-id=presets]');ve('dois cartoes',[x.inner_text() for x in p.locator('.presets-teclas h3').all()],['QWERTY','Colemak-DH']);X.f.voltas(100);ve('so olhar nao grava nada',X.m_(0x08028000,0x18000)==fl,True)
    X.man(0xd7,2,0,4,Q,1,d=H('0100f000'));X.f.voltas(60);outros=[X.m_(S(q),0x800) for q in(1,2,3)]
    bt('[data-preset="colemak-dh"]');livre();p.wait_for_timeout(800);livre();X.f.voltas(100)
    ve('Colemak na fileira de cima',[toca(2+6*c) for c in range(1,11)],['0000%02x00'%x for x in(20,26,9,19,5,13,15,24,28,51)]);ve('fileira de baixo',[toca(4+6*c) for c in range(2,10)],['0000%02x00'%x for x in(27,6,7,25,29,14,11,54)]);ve('teclas de baixo pelo nome',[toca(RALT),toca(APP),toca(RC)],['0000e600','00006500','0000e400'])
    ve('Caps: tap/hold',[g(X.A.MAPARAM+CAPS*4),g(X.A.MAPARAM+512+CAPS*4)],['0a010000','00003900'])
    X.at.clear();X.dp.clear();X.pega();X.ap(CAPS,2);X.so(CAPS,40);ve('tocar o Caps',[c for c,s_ in X.pega() if s_],['00003900']);X.ap(CAPS,60);X.pega();r=[toca(2+6*8),toca(3+6*7),toca(3+6*8),toca(3+6*9),toca(4+6*4),toca(4+6*3)];ve('setas, Ctrl+C e Ctrl+X',r,['00005200','00005000','00005100','00004f00','00e00600','00e01b00']);X.so(CAPS,5);X.pega()
    ve('Fn2 na tecla Fn',seg(FN,[2+6*13,4+6*10,RALT]),['0a090000','0300e900','0300b600'])
    if m=='2307':ve('Bluetooth e cabo na Fn2',seg(FN,[20,26,32,38,44,41]),['0e000000','0e000100','0e000200','0e000500','0e000600','0a080000'])
    ve('perfis em 1 a 4',seg(FN,[7]),['08000400']);ve('perfil 2 gravado no 2',g(S(0)+0x200+13*4),'08000401')
    X.man(4,0,v=60);ve('Mac com Command',g(S(0)+0x400+(4+6*4)*4),'00e30600');ve('Fn3 ficou',g(S(0,1)+Q*4),'0100f000');ve('A com tap/hold ficou',g(X.A.MAPARAM+A_*4),'0a010100');ve('outros perfis iguais',[X.m_(S(q),0x800) for q in(1,2,3)]==outros,True)
    bt('[data-preset=qwerty]');livre();p.wait_for_timeout(800);livre();ve('QWERTY',[toca(2+6*c) for c in range(1,11)],['0000%02x00'%x for x in(20,26,8,21,23,28,24,12,18,19)])
    bt('[data-restaurar]');livre();p.wait_for_timeout(500);livre();ve('Restaurar tira tudo',[toca(CAPS),X.b(X.A.TECLAS+CAPS)&7,g(X.A.MAPARAM+FN*4),X.m_(S(0),4).hex()],['00003900',0,'0a010000','ffffffff'])
    log=p.evaluate("document.getElementById('log').textContent");ve('sem falha no log',[l for l in log.split('\n') if '✗' in l],[]);ve('sem erro',er,[])
    b.close()
print(m,'app contra o .bin: certos',ok,'errados',mau,'| dialogos',len(dl))
