// Passa o gravador da v1 (app/src/v1gravador.js) por uma captura de verdade do hub: compara cada pacote e responde com o que o teclado respondeu.
// node tools/conferir-captura-v1.mjs captura.json firmware-oficial.bin   (a captura e o .bin são da pessoa: nunca no repositório)
import fs from 'fs';
const [,,CAPTURA,FIRMWARE]=process.argv;
const g=await import('../app/src/v1gravador.js');const {soma}=await import('../app/src/v1.js');
const L=JSON.parse(fs.readFileSync(CAPTURA)).log;
const H=x=>Uint8Array.from(Buffer.from(x,'hex'));
// somas de todas as respostas
let ruins=0,tot=0;for(const e of L)if(e.dir=='IN'){const b=H(e.data);tot++;if(b[3]!==soma(b[1],b[2],b[3+b[1]]))ruins++;}
console.log('respostas',tot,'soma errada',ruins);
// roteiro: OUTs em ordem com as respostas que vieram depois; só até a identificação final
const at=L.filter(e=>e.data&&e.t<62890);const outs=at.filter(e=>e.dir=='OUT');
const ident=L.find(e=>e.dir=='IN'&&e.t>62880).data;
let k=0,dif=0,env=0,extra=[];const lis=new Set();
const mk=(nome)=>({productName:nome,vendorId:7330,productId:6401,opened:false,collections:[{usagePage:0xffa0,usage:1}],async open(){this.opened=true},async close(){this.opened=false},addEventListener(_,f){lis.add(f)},removeEventListener(_,f){lis.delete(f)},
 async sendReport(id,d){const h=Buffer.from(d).toString('hex');env++;
  if(d[0]==0x5c&&d[2]==1&&(k==0)){return resp(ident)} // o hub identificou antes de a captura começar
  const e=outs[k++];if(!e||e.data!==h){dif++;extra.push([k,h,e?.data])}
  const i=at.indexOf(e);for(let j=i+1;j<at.length&&at[j].dir=='IN';j++)resp(at[j].data);}});
const resp=h=>setTimeout(()=>{const b=H(h);for(const f of lis)f({data:new DataView(b.buffer)})},0);
const normal=mk('WIN 68 HE MAX'),iap=mk('Spark IAP Device');let esc=0;
const hid={async getDevices(){ return (k>=12)?[iap]:[normal]}};
const passos=[];
try{const r=await g.gravarV1({hid,dev:normal,bin:new Uint8Array(fs.readFileSync(FIRMWARE)),passo:(p)=>{if(passos.at(-1)!==p)passos.push(p)},escolher:async()=>esc++});console.log('fim',r.versao,r.placa,r.gravando)}catch(e){console.log('ERRO',e.etapa,e.message)}
console.log({env,k,outs:outs.length,dif,passos});console.log(extra.slice(0,4));
