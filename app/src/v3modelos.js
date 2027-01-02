// Teclados do qmk.top (GearHub, fabricante RongYuan) que falam pela interface FFFF: VID: PIDs, lidos das listas públicas do site em 23/12/2026.
// Só os marcados como teclado; mouses e receptores ficam de fora. O mesmo VID:PID serve a vários modelos: quem diz qual é, é o número que o teclado responde (v3nomes.json).
const MODELOS = {
  '046a': '012d',
  '05ac': '024f',
  '0db0': '32c0 ebbe',
  '145f': '0379 038e 03b3 03b4',
  '14a5': 'c046',
  '25a7': '2422',
  '25aa': '2005 2006 2007 8002',
  '2ea8': '2124',
  '3121': '502d',
  '3151': '4003 4007 4008 4010 4015 4018 401b 401e 4022 402f 4035 403a 403c 5002 5009 500a 5021 5025 5029 502c 502d 502e 502f 5030 5033 5041 504c 504f 5054 5056 506a 506c 5074',
  '315f': '502f',
  '3299': '273f',
  '331a': '3010 5023 5042',
  '342d': 'e3d7 e3d8 e3d9 e3da e3db e3dc e3dd e3de e3df e3ec e3ed e3ee e3ef e3f0 e3f1 e3f2 e3f3 e3f4',
  '374a': 'a204 a213 a216 a219 a222 a225 a228 a231 a232 a233 a236 a242 a250 a260 a262 a264 a267 a270',
  '3794': 'b310 b311 b312 b313 b315 b317 b319 b31a b31b b330 b331 b332 b333 b335 b337 b339 b33a b33b',
  '379a': '1803 1806 1809',
  '38a9': '0006 0015 0017 0023 0024 0025',
  '38ee': '0001 0003 0009 000a 0040 0046',
  '391d': '2001 200d 200f 2016 201f 2023',
  '3984': '03e9 03ea 03eb 03ec 03ed',
  '39ab': '9007 9008 9013 9016',
  '54ab': 'd022',
  'b310': '3794',
};
export const paresV3 = Object.entries(MODELOS).flatMap(([vid, pids]) => pids.split(' ').map((pid) => [parseInt(vid, 16), parseInt(pid, 16)]));
