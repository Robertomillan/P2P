// Pista bonus: relevo, box plano, volta sem cruzamento, terreno abaixo do asfalto e Port Azur inalterado.
const fs=require('fs'),assert=require('assert');
const T=new Function(fs.readFileSync('dist/tracks.js','utf8')+';return OvalTracks;')();
T.setTrack('portazur');
for(const [d,h] of [[0,0],[760,0],[1020,18],[1280,36],[1600,18],[1920,0],[3000,0]])assert(Math.abs(T.elevation(d)-h)<1e-9,'portazur '+d);
T.setTrack('serramar');
const L=T.definitions.serramar.length,pit=T.pit('serramar');
for(let d=0;d<=pit.paveEnd+50;d+=10)assert.strictEqual(T.elevation(d),0);
let top=0,steep=0;for(let d=0;d<L;d+=5){top=Math.max(top,T.elevation(d));steep=Math.max(steep,Math.abs(T.grade(d)));}
assert(top===60&&steep>.07&&steep<.11,'relevo '+top+' '+steep);
const P=[];for(let d=0;d<L;d+=10)P.push(T.trackPoint(d));
for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)if(Math.min(j-i,P.length-j+i)>28)assert(Math.hypot(P[i][0]-P[j][0],P[i][2]-P[j][2])>100,'trechos proximos '+i+' '+j);
// Terreno: interpolado na grade, nunca passa por cima da pista (ate a barreira).
const {serraHeight,CELL}=new Function(fs.readFileSync('dist/serra-mar.js','utf8')+';return {serraHeight,CELL:SERRA_CELL};')();
const road=[];for(let d=0;d<L;d+=8){const p=T.trackPoint(d);const b=T.definitions.serramar.bridge;road.push([p[0],p[1],p[2],T.boundary(d),d>=b[0]&&d<b[1]?24:1.2]);}
let highest=0;
for(let d=1000;d<4300;d+=40){const e=T.boundary(d);for(const lat of [-e,-14,0,14,e]){
 const p=T.trackPoint(d,lat),i=Math.floor(p[0]/CELL)*CELL,j=Math.floor(p[2]/CELL)*CELL,u=(p[0]-i)/CELL,v=(p[2]-j)/CELL;
 const h=(a,b)=>serraHeight(i+a*CELL,j+b*CELL,road);
 const ground=u>=v?h(0,0)*(1-u)+h(1,0)*(u-v)+h(1,1)*v:h(0,0)*(1-v)+h(1,1)*u+h(0,1)*(v-u);
 assert(ground-.14<Math.max(p[1],0),'terreno acima da pista em '+d+' '+lat+': '+ground+' > '+p[1]);
 highest=Math.max(highest,ground);
}}
assert(highest>45,'montanha ausente');
// Largura: cheia no box e na largada, estreita no resto, mais ainda na vila e na ponte.
for(const d of [0,100,400,700,L-100])assert.strictEqual(T.boundary(d),18,'box '+d);
assert.strictEqual(T.boundary(2000),11);for(const d of [3260,3700,4700])assert.strictEqual(T.boundary(d),9);
assert.strictEqual(T.surfaceWidth(2000),11);T.setTrack('valeverde');assert.strictEqual(T.surfaceWidth(2000),18);assert.strictEqual(T.boundary(2000),32);
console.log('PASS serra-mar');
