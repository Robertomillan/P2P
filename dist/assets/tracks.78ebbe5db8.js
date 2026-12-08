'use strict';
/* Track sheets: geometry, banking and look of every oval, shared by 3D, light mode and race logic.
   Stylized arcade versions inspired by real circuits, not surveyed replicas. */
const OvalTracks=(()=>{
const definitions={
 neon:{name:'NEON STRIP',label:'Neon Strip · Las Vegas',length:5100,start:240,banked:false,time:'night',kind:'road',urban:true,grid:20,rollSpeed:110,help:'Las Vegas · circuito fictício de 5,1 km e 12 curvas. Strip com Bellagio, Paris e Venetian estilizados. Box antes da Strip; freie nas curvas de 90 graus.',
 path:{corners:[[700,-700],[700,1700],[150,1700],[150,1400],[-350,1400],[-350,1000],[-650,1000],[-650,200],[-350,200],[-350,-250],[150,-250],[150,-700]],radii:[65,75,55,65,55,65,80,65,65,65,70,65],banks:[0,0,0,0,0,0,0,0,0,0,0,0],straightBank:0,transition:30}},
 portazur:{name:'PORT AZUR',label:'Port Azur',hill:[[760,0],[1280,36],[1920,0]],length:3800,start:220,banked:false,time:'day',kind:'road',urban:true,grid:12,rollSpeed:100,help:'Urbano inspirado em Mônaco · interpretação original de 3,8 km, sem reprodução exata · 12 carros, subida de 36 m, descida, hairpin, túnel e porto. Freie antes das curvas fechadas.',
 path:{corners:[[650,-400],[650,900],[130,1000],[-80,700],[-240,800],[-340,810],[-110,500],[-420,200],[-420,-180],[-60,-180],[10,-290],[190,-180]],radii:[80,65,60,40,24,22,45,80,65,35,28,40],banks:[0,0,0,0,0,0,0,0,0,0,0,0],straightBank:0,transition:30}},
 // Bonus: beach straight, switchbacks, lookout, tunnel, viaduct, chicane and a narrow village. Distances are raw metres.
 serramar:{name:'SERRA DO MAR',label:'Serra do Mar · BÔNUS',length:5200,start:200,banked:false,time:'day',kind:'road',rollSpeed:120,help:'Pista bônus de 5,2 km, estreita e técnica: cotovelos na serra, mirante, túnel, viaduto, chicane e vila de pedra. Freie cedo; o muro está perto.',
  hill:[[960,0],[1650,26],[1900,22],[2700,60],[2950,60],[3500,26],[3620,30],[3800,30],[4250,0]],
  half:11,narrows:[[3200,3330,9],[3640,3780,9],[4240,4460,10],[4580,4950,9]],tunnel:[3200,3330],bridge:[3640,3780],village:[4580,4950],
  path:{corners:[[500,-500],[500,800],[250,980],[0,1130],[0,680],[-170,680],[-170,1110],[-440,1170],[-540,900],[-820,840],[-830,380],[-570,230],[-620,-80],[-850,-220],[-780,-560],[-520,-600],[-455,-520],[-350,-520],[-270,-640],[-40,-650]],radii:[90,50,70,50,42,42,45,70,55,80,110,55,60,45,90,32,32,32,45,80],banks:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],straightBank:0,transition:40}},
 valeverde:{name:'VALE VERDE',label:'Vale Verde Circuit',length:4200,start:200,banked:false,time:'day',kind:'road',rollSpeed:130,help:'Circuito misto original · 4,2 km · curvas para os dois lados, frenagens fortes e áreas de escape. Use o freio mesmo com aceleração automática.',
  path:{corners:[[500,-300],[500,900],[0,1050],[-180,650],[80,430],[-400,200],[-550,-300]],radii:[130,100,90,70,65,110,130],banks:[0,0,0,0,0,0,0],straightBank:0,transition:40}},
 indianapolis:{name:'CROSSROADS',label:'Crossroads Speedway',length:3200,start:350,straight:700,radius:1800/(Math.PI*2),banked:false,time:'day',help:'Oval plano de 3,2 km, retas longas e curvas sem inclinação · o traçado original do jogo.'},
 daytona:{name:'SEABREEZE',label:'Seabreeze International',length:4023.36,start:0,straight:1000,radius:320,banked:true,time:'night',help:'Trioval de 4 km com 31° nas curvas e lago no gramado · vácuo e pelotão, à noite.'},
 milwaukee:{name:'LAKESIDE MILE',label:'Lakeside Mile',length:1633.49,start:240,straight:480,radius:(1633.49-960)/(Math.PI*2),banked:true,time:'day',pit:'short',help:'Oval curto de 1,63 km · alivie antes das curvas e acelere na saída.'},
 pocono:{name:'PINE RIDGE',label:'Pine Ridge Raceway',length:4023.36,start:350,banked:true,time:'dusk',help:'Três curvas diferentes entre montanhas · cada uma pede um acerto.'},
 // Fillet ovals: corners in counter-clockwise order, first edge is the front stretch; radii in metres before scaling.
 talladega:{name:'RED CLAY',label:'Red Clay Superspeedway',length:4281,start:300,banked:true,time:'day',help:'Superoval de 4,3 km com 33° nas curvas · corrida em pelotão, o vácuo decide.',
  path:{corners:[[500,-700],[640,400],[500,1500],[-500,1500],[-500,-700]],radii:[520,1400,460,460,520],banks:[33,16.5,33,33,33],straightBank:2,transition:140}},
 bristol:{name:'STEEL BOWL',label:'Steel Bowl',length:858,start:80,banked:true,time:'night',pit:'short',rollSpeed:140,help:'Oval de 858 m em concreto, 26° nas curvas · volta de 16 s, tráfego sem trégua.',
  path:{corners:[[100,-190],[100,190],[-100,190],[-100,-190]],radii:[95,95,95,95],banks:[26,26,26,26],straightBank:7,transition:30}},
 phoenix:{name:'SAGUARO',label:'Saguaro Raceway',length:1640,start:120,banked:true,time:'dusk',pit:'short',rollSpeed:170,help:'Oval de 1,6 km no deserto · curvas de raios diferentes e uma dobra na reta oposta.',
  path:{corners:[[180,-250],[180,330],[-170,330],[-230,60],[-170,-250]],radii:[190,140,140,220,190],banks:[11,10,10,9,11],straightBank:3,transition:50}},
 darlington:{name:'BLACKWOOD',label:'Blackwood Speedway',length:2200,start:200,banked:true,time:'day',pit:'short',rollSpeed:170,help:'Oval em forma de ovo, 2,2 km · uma ponta mais fechada que a outra e o muro cobra caro.',
  path:{corners:[[260,-420],[300,560],[-300,560],[-200,-420]],radii:[170,260,260,170],banks:[23,25,25,23],straightBank:6,transition:70}},
 // Egg with a tight, flat turn 1-2 and a wide turn 3-4 (inspired by Gateway); night race under a lit arch.
 gateway:{name:'RIVER BEND',label:'River Bend Raceway',length:2012,start:150,banked:true,time:'night',pit:'short',rollSpeed:170,help:'Oval de 2 km em forma de ovo: curvas 1-2 fechadas, 3-4 abertas · noite com o arco da cidade ao fundo.',
  path:{corners:[[250,-380],[210,520],[-210,520],[-250,-380]],radii:[230,130,130,230],banks:[9,11,11,9],straightBank:3,transition:60}},
 // Wide D-shaped superspeedway with a front-stretch kink (inspired by Michigan): flat out, five abreast.
 michigan:{name:'GREAT LAKES',label:'Great Lakes Speedway',length:3219,start:300,banked:true,time:'day',help:'Oval em D de 3,2 km, largo e rápido · pé embaixo, cinco carros lado a lado.',
  path:{corners:[[450,-600],[530,200],[450,1000],[-450,1000],[-450,-600]],radii:[450,1600,420,420,450],banks:[18,12,18,18,18],straightBank:5,transition:150}}
};
// Stylized architecture and scenery.
const DEFAULT_WALL=[[16,'#303e47'],[80,'#e2e1d7']];
const architectures={
 serramar:{rows:5,rise:1.2,depth:2.5,base:1.8,sections:[[100,330]],seats:['#e0a23c','#e8e4d4','#2a8f9a'],wall:'#e7ddc6',roof:'#c2643f',glass:'#2d5866',garageHeight:4.2,garageStep:34,garageLength:30,towerHeight:16,roofed:true,hilly:true,
  ground:'#5c8a46',groundStripe:'#5c8a46',gantry:'#146c7a',garageRoof:'pitched',startLine:'checker',surface:'#656b6e',wallColors:[[32,'#e8e4d8'],[32,'#2a8f9a']],
  backdrop:[{type:'ridge',r:420,sector:[.2,.8],h:[50,120],color:'#3f6b4a'},{type:'peaks',r:1100,sector:[.18,.82],h:[160,380],color:'#5d7590'}]},
 neon:{rows:6,rise:1.2,depth:2.4,base:2,sections:[[100,580],[2100,2400]],seats:['#a25192','#d9caaf'],wall:'#bcb9c7',roof:'#27344d',glass:'#354b69',garageHeight:5,garageStep:34,garageLength:30,towerHeight:22,roofed:true,ground:'#49434c',groundStripe:'#49434c',gantry:'#713d89',garageRoof:'flat',startLine:'checker',surface:'#62616b',wallColors:[[40,'#d5ccdb'],[24,'#553974']],backdrop:[{type:'peaks',r:1200,h:[100,220],color:'#322e49'}]},
 portazur:{rows:5,rise:1.2,depth:2.4,base:1.8,sections:[[60,620]],seats:['#dddcce','#527c89'],wall:'#e1d9c9',roof:'#b26f53',glass:'#426473',garageHeight:4.2,garageStep:34,garageLength:30,towerHeight:18,roofed:false,ground:'#a39c8e',groundStripe:'#a39c8e',gantry:'#205d72',garageRoof:'flat',startLine:'checker',surface:'#747775',wallColors:[[40,'#ebe6d9'],[24,'#b34438']],backdrop:[{type:'ridge',r:700,h:[160,300],color:'#7c8e83'},{type:'city',r:350,sector:[.35,.9],h:[25,60],color:'#c3b6a2'}]},
 valeverde:{rows:6,rise:1.3,depth:2.7,base:2,sections:[[80,640]],seats:['#247b60','#e5e2d4'],wall:'#c6ceca',roof:'#286153',glass:'#264e57',garageHeight:4.4,garageStep:34,garageLength:30,towerHeight:18,roofed:true,ground:'#427747',groundStripe:'#497f4d',gantry:'#205c4b',garageRoof:'pitched',startLine:'checker',surface:'#636b6c',wallColors:[[32,'#286153'],[64,'#e3e5dd']],backdrop:[{type:'trees',r:230,h:[16,28],color:'#294e36'},{type:'ridge',r:900,h:[90,180],color:'#54745e'}]},
 indianapolis:{rows:7,rise:1.45,depth:2.8,base:2,sections:[[0,650],[1700,2350]],seats:['#778b96'],wall:'#bbc1c3',roof:'#657787',glass:'#294350',garageHeight:4.6,garageStep:30,garageLength:26,towerHeight:33,roofed:true,
  ground:'#287c39',groundStripe:'#2f8a42',gantry:'#244839',garageRoof:'flat',startLine:'bricks',seatTone:['#a6b4bc','#becbd0'],canopy:'#4d5c66',
  backdrop:[{type:'trees',r:260,h:[14,26],color:'#2c4a33'},{type:'city',r:900,sector:[.58,.72],h:[40,160],color:'#607085'}]},
 daytona:{rows:14,rise:1.55,depth:2.5,base:3,sections:[[40,970]],seats:['#376790','#d6d8da','#bb5147'],wall:'#dedbd4',roof:'#dfe7ea',glass:'#23516e',garageHeight:6,garageStep:44,garageLength:40,towerHeight:24,roofed:false,
  ground:'#43874a',groundStripe:'#4b9453',gantry:'#17527f',garageRoof:'deck',startLine:'checker',tier:{row:7,add:4},suites:true,seatsPerBay:4,wallColors:[[32,'#235d96'],[32,'#e8e4d8'],[32,'#c7503c']],
  backdrop:[{type:'trees',r:220,h:[10,20],color:'#2d4d34'},{type:'city',r:700,sector:[.08,.2],h:[25,70],color:'#6d7a8a'}]},
 milwaukee:{rows:5,rise:1.1,depth:2.6,base:1.5,sections:[[48,448]],seats:['#aaa89a','#c7beaa'],wall:'#a76b50',roof:'#6c3435',glass:'#344650',garageHeight:3.2,garageStep:24,garageLength:20,towerHeight:10,roofed:true,
  ground:'#287c39',groundStripe:'#2f8a42',gantry:'#244839',garageRoof:'pitched',startLine:'checker',
  backdrop:[{type:'trees',r:200,h:[12,24],color:'#2c4a33'},{type:'city',r:650,sector:[.1,.32],h:[30,130],color:'#5f6d80'}]},
 pocono:{rows:8,rise:.8,depth:3.2,base:1.4,sections:[[80,920]],seats:['#b7bdc0','#9faeb2'],wall:'#d4d6c9',roof:'#315c54',glass:'#314c53',garageHeight:3.5,garageStep:54,garageLength:43,towerHeight:12,roofed:false,
  ground:'#287c39',groundStripe:'#2f8a42',gantry:'#244839',garageRoof:'pitched',startLine:'checker',
  backdrop:[{type:'trees',r:220,h:[16,30],color:'#26442d'},{type:'ridge',r:800,h:[90,200],color:'#4b6a5c'}]},
 talladega:{rows:16,rise:1.5,depth:2.4,base:3,sections:[[30,960]],seats:['#c43a2f','#e2dfd4','#2f5f9e'],wall:'#d8d4ca',roof:'#e8ecef',glass:'#27506c',garageHeight:5,garageStep:48,garageLength:40,towerHeight:30,roofed:false,
  ground:'#3f7f3a',groundStripe:'#468a41',gantry:'#1f4f8f',garageRoof:'deck',startLine:'checker',tier:{row:8,add:5},suites:true,seatsPerBay:4,wallColors:[[48,'#e4e2d8'],[48,'#1f4f8f']],
  backdrop:[{type:'trees',r:260,h:[18,32],color:'#264a2e'},{type:'ridge',r:900,h:[60,120],color:'#4a6653'}]},
 bristol:{rows:13,rise:1.9,depth:2.2,base:2.5,sections:[[0,858]],seats:['#2c5aa0','#b83232','#d9d6cc'],wall:'#cfd2d4',roof:'#46505c',glass:'#2d4458',garageHeight:3.4,garageStep:30,garageLength:24,towerHeight:14,roofed:false,
  ground:'#2f7d3b',groundStripe:'#36893f',gantry:'#8c1f24',garageRoof:'flat',startLine:'checker',suites:true,surface:'#a2a5a0',wallColors:[[16,'#1b2230'],[80,'#e9e9e4']],
  backdrop:[{type:'ridge',r:280,h:[50,120],color:'#2f4d36'},{type:'ridge',r:900,h:[130,260],color:'#4f647d'}]},
 phoenix:{rows:9,rise:1.2,depth:2.6,base:1.8,sections:[[20,470]],seats:['#c9824a','#e1d3b5','#6b8fb3'],wall:'#d9c7a6',roof:'#a45a34',glass:'#355467',garageHeight:3.6,garageStep:40,garageLength:34,towerHeight:14,roofed:true,
  ground:'#b39a6a',groundStripe:'#a88f60',gantry:'#a45a34',garageRoof:'pitched',startLine:'checker',wallColors:[[16,'#7a3b24'],[80,'#e6dcc8']],
  backdrop:[{type:'ridge',r:320,h:[18,55],color:'#9b7b5b'},{type:'peaks',r:1000,h:[180,440],color:'#7a5f6e'}]},
 darlington:{rows:8,rise:1.1,depth:2.5,base:1.6,sections:[[30,450],[1240,1640]],seats:['#8d9aa3','#b9bfc2'],wall:'#e8e6df',roof:'#6b2a2e',glass:'#33444f',garageHeight:3.2,garageStep:28,garageLength:22,towerHeight:12,roofed:true,
  ground:'#3a7f3c',groundStripe:'#41893f',gantry:'#9e2b2f',garageRoof:'pitched',startLine:'checker',surface:'#5c6367',wallColors:[[24,'#9e2b2f'],[72,'#ecebe4']],
  backdrop:[{type:'trees',r:220,h:[18,30],color:'#2a472f'},{type:'ridge',r:850,h:[40,80],color:'#4d6758'}]},
 gateway:{rows:10,rise:1.3,depth:2.5,base:2,sections:[[20,440]],seats:['#b0302e','#e6e2d8','#2c4f86'],wall:'#d9d6cd',roof:'#2c4f86',glass:'#2b4a63',garageHeight:4,garageStep:34,garageLength:28,towerHeight:16,roofed:false,
  ground:'#2f7a3a',groundStripe:'#36863f',gantry:'#2c4f86',garageRoof:'flat',startLine:'checker',wallColors:[[20,'#2c4f86'],[76,'#e6e4dc']],
  backdrop:[{type:'trees',r:200,h:[12,24],color:'#29452f'},{type:'city',r:760,sector:[.68,.82],h:[60,210],color:'#56657a'}]},
 michigan:{rows:15,rise:1.4,depth:2.5,base:2.5,sections:[[30,900]],seats:['#2f6b3f','#e3e0d6','#c9a13a'],wall:'#dcdcd2',roof:'#e4e8ea',glass:'#2a4c62',garageHeight:4.6,garageStep:46,garageLength:38,towerHeight:26,roofed:false,seatsPerBay:4,
  ground:'#35803b',groundStripe:'#3c8b42',gantry:'#2f6b3f',garageRoof:'deck',startLine:'checker',suites:true,wallColors:[[32,'#2f6b3f'],[64,'#e6e4dc']],
  backdrop:[{type:'trees',r:240,h:[16,30],color:'#27472f'},{type:'ridge',r:700,h:[40,95],color:'#4d6a55'}]}
};
// Palette and vegetation are for scenery only; metres, boundaries and banking live above.
const sceneryProfiles={
 serramar:{plant:'pine',height:13,spacing:90,foliage:['#2f6140','#4f8148'],verge:'#c9b682',dust:.045},
 neon:{plant:'palm',height:11,spacing:96,foliage:['#3a6758','#57826b'],verge:'#887b79',dust:.024},
 portazur:{plant:'cypress',height:13,spacing:92,foliage:['#365746','#5a7553'],verge:'#beb29a',dust:.031},
 valeverde:{plant:'oak',height:13,spacing:83,foliage:['#285c39','#54844b'],verge:'#63804a',dust:.045},
 indianapolis:{plant:'oak',height:13,spacing:113,foliage:['#385e40','#6a824a'],verge:'#637b49',dust:.048},
 daytona:{plant:'palm',height:15,spacing:129,foliage:['#337365','#6d8a59'],verge:'#899474',dust:.073},
 milwaukee:{plant:'birch',height:14,spacing:84,foliage:['#446043','#8b995e'],verge:'#718044',dust:.044},
 pocono:{plant:'pine',height:19,spacing:85,foliage:['#294938','#4b6851'],verge:'#738068',dust:.042},
 talladega:{plant:'oak',height:18,spacing:124,foliage:['#3d6236','#766e37'],verge:'#997454',dust:.080},
 bristol:{plant:'pine',height:24,spacing:92,foliage:['#305043','#556f56'],verge:'#798477',dust:.053},
 phoenix:{plant:'stone',height:2.5,spacing:67,foliage:['#9a7151','#ba936e'],verge:'#b29366',dust:.126},
 darlington:{plant:'oak',height:16,spacing:103,foliage:['#2e4b34','#65754b'],verge:'#727753',dust:.051},
 gateway:{plant:'birch',height:14,spacing:110,foliage:['#3e5a44','#608574'],verge:'#788879',dust:.043},
 michigan:{plant:'pine',height:18,spacing:106,foliage:['#2f513b','#658264'],verge:'#728355',dust:.047}
};
function scenery(id=trackId){return sceneryProfiles[id]||sceneryProfiles.indianapolis;}
function architecture(id=trackId){const a=architectures[id]||architectures.indianapolis;a.wallColors??=DEFAULT_WALL;return a;}
function hasStand(d,id=trackId){return architecture(id).sections.some(([a,b])=>d>=a&&d<b);}
const defaultPit={entry:80,admitEnd:130,paveStart:72,paveEnd:680,approach:65,wallStart:153,wallEnd:570,wallLateral:-18,wallWidth:.55,player:180,first:200,spacing:10,merge:570,end:660};
const shortPit={entry:24,admitEnd:55,paveStart:16,paveEnd:472,approach:60,wallStart:92,wallEnd:420,wallLateral:-18,wallWidth:.55,player:110,first:127,spacing:8.5,merge:420,end:465};
function pit(id=trackId){return definitions[id]?.pit==='short'?shortPit:defaultPit;}
// Sampled centre line: [x, y, z, tangent-x, tangent-z, bank] every few metres.
let pathPts=[];
function buildTriangle(){
 const corners=[[440,-350],[440,1200],[-620,440]],cuts=[260,330,300],banks=[6,14,8];
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),unit=(a,b)=>{const h=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/h,(b[1]-a[1])/h]};
 const entries=[],exits=[];
 for(let i=0;i<3;i++){const c=corners[i],incoming=unit(c,corners[(i+2)%3]),out=unit(c,corners[(i+1)%3]);entries.push(c.map((v,j)=>v+incoming[j]*cuts[i]));exits.push(c.map((v,j)=>v+out[j]*cuts[i]));}
 pathPts=[];let len=0,prev;
 function add(p,tangent,bank){if(prev)len+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);const n=Math.hypot(...tangent);pathPts.push({len,p:[p[0],0,p[1],tangent[0]/n,tangent[1]/n,bank]});prev=p;}
 for(let i=0;i<3;i++){const next=(i+1)%3,a=exits[i],b=entries[next],c=corners[next],end=exits[next];for(let j=0;j<256;j++)add(lerp(a,b,j/256),unit(a,b),0);for(let j=0;j<256;j++){const t=j/256,u=1-t;const pos=[0,1].map(k=>u*u*b[k]+2*u*t*c[k]+t*t*end[k]),tan=[0,1].map(k=>2*u*(c[k]-b[k])+2*t*(end[k]-c[k]));const edge=Math.min(1,t*8,(1-t)*8),blend=edge*edge*(3-2*edge);add(pos,tan,banks[next]*Math.PI/180*blend);}}
 add(exits[0],unit(exits[0],entries[1]),0);const scale=4023.36/len;for(const v of pathPts){v.len*=scale;v.p[0]*=scale;v.p[2]*=scale;}
}
// Polygon with circular fillets: constant-radius corners, straights between them, banking ramps across a transition.
function buildPath(spec,length){
 const C=spec.corners,n=C.length,unit=(a,b)=>{const h=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/h,(b[1]-a[1])/h];};
 const arcs=C.map((c,i)=>{const u=unit(C[(i+n-1)%n],c),v=unit(c,C[(i+1)%n]),turn=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]),r=spec.radii[i],t=r*Math.tan(Math.abs(turn)/2),s=Math.sign(turn)||1;
  const entry=[c[0]-u[0]*t,c[1]-u[1]*t],exit=[c[0]+v[0]*t,c[1]+v[1]*t],center=[entry[0]-u[1]*r*s,entry[1]+u[0]*r*s];
  return {entry,exit,center,r,turn,s,start:Math.atan2(entry[1]-center[1],entry[0]-center[0]),bank:spec.banks[i]};});
 const pts=[],ranges=[];let len=0,prev=null;
 const add=(x,z,tx,tz)=>{if(prev)len+=Math.hypot(x-prev[0],z-prev[1]);pts.push({len,p:[x,0,z,tx,tz,0]});prev=[x,z];};
 for(let k=0;k<n;k++){
  const a=arcs[k],b=arcs[(k+1)%n],seg=Math.hypot(b.entry[0]-a.exit[0],b.entry[1]-a.exit[1]);
  if(seg>.5){const u=unit(a.exit,b.entry),steps=Math.ceil(seg/4);for(let j=0;j<steps;j++){const t=j/steps;add(a.exit[0]+(b.entry[0]-a.exit[0])*t,a.exit[1]+(b.entry[1]-a.exit[1])*t,u[0],u[1]);}}
  const steps=Math.max(4,Math.ceil(b.r*Math.abs(b.turn)/4));let s0=null;
  for(let j=0;j<steps;j++){const ang=b.start+b.turn*j/steps;add(b.center[0]+b.r*Math.cos(ang),b.center[1]+b.r*Math.sin(ang),-Math.sin(ang)*b.s,Math.cos(ang)*b.s);if(s0===null)s0=len;}
  ranges.push({s0,s1:len+b.r*Math.abs(b.turn)/steps,bank:b.bank});
 }
 const first=pts[0].p;add(first[0],first[2],first[3],first[4]);
 const scale=length/len,T=spec.transition,flat=spec.straightBank*Math.PI/180;
 for(const v of pts){v.len*=scale;v.p[0]*=scale;v.p[2]*=scale;}
 for(const r of ranges){r.s0*=scale;r.s1*=scale;}
 for(const v of pts){let bank=flat;for(const r of ranges){const dist=x=>x<r.s0?r.s0-x:x>r.s1?x-r.s1:0,gap=Math.min(dist(v.len),dist(v.len+length),dist(v.len-length));const w=Math.max(0,1-gap/T),smooth=w*w*(3-2*w);bank=Math.max(bank,flat+(r.bank*Math.PI/180-flat)*smooth);}v.p[5]=bank;}
 return pts;
}
function pathPoint(d){d=((d%TOTAL)+TOTAL)%TOTAL;let lo=0,hi=pathPts.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(pathPts[m].len<=d)lo=m;else hi=m;}const a=pathPts[lo],b=pathPts[hi],t=(d-a.len)/((b.len-a.len)||1);const p=a.p.map((v,i)=>v+(b.p[i]-v)*t),n=Math.hypot(p[3],p[4]);p[3]/=n;p[4]/=n;return p;}
 let R=1800/(Math.PI*2),S=700,TOTAL=3200,trackId='indianapolis',samples=[];
 function setTrack(id){trackId=definitions[id]?id:'indianapolis';const config=definitions[trackId];TOTAL=config.length;S=config.straight||0;R=config.radius||0;samples=[];pathPts=[];
 if(config.path){pathPts=buildPath(config.path,config.length);return;}
 if(trackId==='pocono'){buildTriangle();return;}
 if(trackId==='daytona'){const rawTotal=2*S+2*Math.PI*R;let sum=0,prev;for(let i=0;i<=2048;i++){const u=i/2048*rawTotal,p=basePoint(u);if(prev)sum+=Math.hypot(p[0]-prev[0],p[2]-prev[2]);samples.push({u,len:sum});prev=p;}for(const p of samples)p.len*=TOTAL/sum;}}
 function rawDistance(d){if(!samples.length)return d;let lo=0,hi=samples.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(samples[m].len<=d)lo=m;else hi=m;}const a=samples[lo],b=samples[hi];return a.u+(b.u-a.u)*(d-a.len)/(b.len-a.len);}
 function trackBank(d){if(pathPts.length)return pathPoint(d)[5];if(trackId==='milwaukee'){const p=((d%TOTAL)+TOTAL)%TOTAL,turn=(p>=S&&p<S+Math.PI*R)||(p>=2*S+Math.PI*R);const edge=Math.min(Math.abs(p-S),Math.abs(p-S-Math.PI*R),Math.abs(p-2*S-Math.PI*R),p,TOTAL-p);const t=Math.min(1,edge/24);return (2.5+(turn?6.75:0)*t*t*(3-2*t))*Math.PI/180;}if(trackId!=='daytona')return 0;const u=rawDistance(((d%TOTAL)+TOTAL)%TOTAL),end=S+Math.PI*R;const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};const rawTotal=2*S+2*Math.PI*R;const weight=center=>{const delta=((u-center+rawTotal/2)%rawTotal+rawTotal)%rawTotal-rawTotal/2;return 1-smooth((Math.abs(delta)-Math.PI*R/2+70)/140);};const turn=Math.max(weight(S+Math.PI*R/2),weight(2*S+1.5*Math.PI*R));return (8+23*turn)*Math.PI/180;}
 // Authored surface profiles, not laser-surveyed replicas. Heights in metres.
 const surfaceProfiles={
  serramar:{spacing:224,joint:.007,rough:.16,bumps:[[640,64,.024],[1500,40,.03],[2420,48,.03],[3560,40,.04],[4620,24,.03],[4690,24,.034],[4760,24,.03],[4830,24,.034],[4900,24,.03]]},
 neon:{spacing:160,joint:.007,rough:.16,bumps:[[900,48,.018],[2350,60,.022],[3700,48,.02]]},
  indianapolis:{spacing:128,joint:.012,rough:.12,bumps:[[400,64,.035],[1568,80,.028],[2464,64,.032]]},
  daytona:{spacing:256,joint:.006,rough:.08,bumps:[[720,112,.018],[2152,128,.022],[3360,96,.016]]},
  milwaukee:{spacing:128,joint:.009,rough:.18,bumps:[[352,48,.025],[1000,64,.028]]},
  pocono:{spacing:192,joint:.009,rough:.16,bumps:[[960,80,.03],[2224,64,.034],[3264,96,.024]]},
  talladega:{spacing:256,joint:.005,rough:.07,bumps:[[1160,144,.018],[3016,128,.02]]},
  bristol:{spacing:64,joint:.012,rough:.24,bumps:[[224,40,.018],[616,40,.022]]},
  phoenix:{spacing:160,joint:.008,rough:.16,bumps:[[416,48,.026],[1088,64,.022]]},
  darlington:{spacing:128,joint:.011,rough:.23,bumps:[[520,56,.032],[1408,64,.036]]},
  gateway:{spacing:160,joint:.008,rough:.15,bumps:[[456,64,.026],[1400,72,.024]]},
  michigan:{spacing:256,joint:.006,rough:.09,bumps:[[896,112,.02],[2320,128,.018]]},
  valeverde:{spacing:256,joint:.007,rough:.17,bumps:[[608,48,.028],[1760,64,.032],[3080,56,.026]]},
  portazur:{spacing:160,joint:.01,rough:.25,bumps:[[864,32,.025],[1600,40,.03],[2584,40,.024],[3240,32,.028]]}
 };
 function surfaceProfile(){return surfaceProfiles[trackId];}
 function surfaceWidth(d){const def=definitions[trackId];return def.urban||def.half?boundary(d):18;}
 function surfaceHeight(d,lateral=0){
  const profile=surfaceProfile(),width=surfaceWidth(d);
  if(!profile||lateral<=-width||lateral>=width)return 0;
  d=((d%TOTAL)+TOTAL)%TOTAL;
  const knot=x=>{x=((x%TOTAL)+TOTAL)%TOTAL;let y=0;
   for(const [center,width,height] of profile.bumps){
    const delta=Math.min(Math.abs(x-center),TOTAL-Math.abs(x-center));
    if(delta<width)y+=height*(1+Math.cos(Math.PI*delta/width))*.5;
   }
   const seam=Math.abs(((x+profile.spacing/2)%profile.spacing)-profile.spacing/2);
   y+=profile.joint*Math.max(0,1-seam/8);return y;
  };
  // Match the pavement's final, possibly shorter segment as well as its 8 m vertices.
  const a=Math.floor(d/8)*8,b=Math.min(TOTAL,a+8),t=(d-a)/(b-a),edge=Math.min(1,(width-Math.abs(lateral))/2);
  return (knot(a)*(1-t)+knot(b)*t)*Math.max(0,edge);
 }
 function surfaceSample(d,lateral=0){
  const raw=d+startLine(),wrapped=((raw%TOTAL)+TOTAL)%TOTAL,profile=surfaceProfile(),width=surfaceWidth(raw);
  return {height:surfaceHeight(raw,lateral),front:surfaceHeight(raw+1.42,lateral),rear:surfaceHeight(raw-1.34,lateral),
   enabled:!!profile&&Math.abs(lateral)<width,
   joint:Math.floor(raw/TOTAL)*Math.ceil(TOTAL/profile.spacing)+Math.floor(wrapped/profile.spacing),
   jointVolume:profile.joint/.012,roughness:Math.abs(lateral)>width-4?.65:profile.rough};
 }
 // Authored hills: smooth ramps between [raw metres, height] knots; flat outside them (pits stay level).
 function elevation(d){
  const k=definitions[trackId].hill;if(!k)return 0;
  d=((d%TOTAL)+TOTAL)%TOTAL;
  for(let i=0;i<k.length-1;i++){const [a,ha]=k[i],[b,hb]=k[i+1];if(d>=a&&d<b)return ha+(hb-ha)*(1-Math.cos(Math.PI*(d-a)/(b-a)))*.5;}
  return 0;
 }
 function grade(d){return (elevation(d+2)-elevation(d-2))/4;}
 function slopeAcceleration(d){const g=grade(d+startLine());return -9.81*g/Math.sqrt(1+g*g)*3.6;}
 function trackPoint(d,lateral=0){d=((d%TOTAL)+TOTAL)%TOTAL;const p=pathPts.length?pathPoint(d):basePoint(rawDistance(d)),a=trackBank(d);let height=0,slope=0;if(definitions[trackId].banked){const rise=Math.tan(a);if(lateral>-18){height=(lateral+23)*rise;slope=a;}else if(lateral>-20){height=(lateral+20)*2.5*rise;slope=Math.atan(2.5*rise);}}return [p[0]+p[4]*lateral,height+elevation(d)+surfaceHeight(d,lateral),p[2]-p[3]*lateral,p[3],p[4],slope,grade(d)];}
 // Main straight retains close barriers and pit infrastructure; the rest has real runoff.
 function boundary(d){if(trackId==='neon')return 18;const def=definitions[trackId];
  // Narrow tracks keep the full width around the pits and the grid.
  if(def.half){d=((d%TOTAL)+TOTAL)%TOTAL;let w=def.half;for(const [a,b,h] of def.narrows||[]){const out=Math.max(0,a-d,d-b);w=Math.min(w,h+(def.half-h)*Math.min(1,out/40));}
   const k=Math.max(0,Math.min(1,(d-720)/100,(TOTAL-150-d)/100));return 18+(w-18)*k*k*(3-2*k);}
  if(definitions[trackId].kind!=='road')return 18;d=((d%TOTAL)+TOTAL)%TOTAL;const t=Math.max(0,Math.min(1,(d-720)/100,(TOTAL-d)/100));return 18+(definitions[trackId].urban?-8:14)*t*t*(3-2*t);}
 function startLine(){return definitions[trackId].start;}
 function point(d,lateral=0){return trackPoint(d+startLine(),lateral);}
 function bank(d){return trackBank(d+startLine());}
 function curvature(d){const a=point(d-2),b=point(d+2);let angle=Math.atan2(b[3],b[4])-Math.atan2(a[3],a[4]);angle=Math.atan2(Math.sin(angle),Math.cos(angle));return angle/4;}
 function basePoint(d){let px,pz,tx,tz;

  if(d<S){const bulge=trackId==='daytona'?100:0;px=R+bulge*Math.sin(Math.PI*d/S)**2;pz=d;tx=bulge*Math.PI/S*Math.sin(2*Math.PI*d/S);tz=1;const n=Math.hypot(tx,tz);tx/=n;tz/=n;}
  else if(d<S+Math.PI*R){const a=(d-S)/R;px=R*Math.cos(a);pz=S+R*Math.sin(a);tx=-Math.sin(a);tz=Math.cos(a);}
  else if(d<2*S+Math.PI*R){px=-R;pz=S-(d-S-Math.PI*R);tx=0;tz=-1;}
  else{const a=Math.PI+(d-2*S-Math.PI*R)/R;px=R*Math.cos(a);pz=R*Math.sin(a);tx=-Math.sin(a);tz=Math.cos(a);}
  return [px,0,pz,tx,tz];
 }
// Plan-view outline of any track for menus (same geometry as the 3D road), without disturbing the active track.
 const outlines={};
 function outline(id,n=180){if(!definitions[id])return null;if(outlines[id])return outlines[id];const prev=trackId;setTrack(id);const L=definitions[id].length,pts=[];
  for(let i=0;i<=n;i++){const p=point(i/n*L);pts.push([p[2],p[0]]);}
  const a=point(0),b=point(L*.012);outlines[id]={pts,start:[a[2],a[0]],dir:[b[2]-a[2],b[0]-a[0]],arrow:(()=>{const c=point(L*.09),e=point(L*.09+12);return {at:[c[2],c[0]],dir:[e[2]-c[2],e[0]-c[0]]};})()};
  setTrack(prev);return outlines[id];}
 return {elevation,grade,slopeAcceleration,surfaceProfile,surfaceWidth,surfaceHeight,surfaceSample,definitions,architecture,scenery,hasStand,pit,boundary,setTrack,point,trackPoint,bank,curvature,startLine,outline};
})();
