'use strict';
// R01 procedural chassis. Part, material and wheel ranges are consumed by the renderer.
function paintReferenceAtlas(g){
 g.save();g.clearRect(0,768,1024,256);g.fillStyle='#f0f2ed';g.fillRect(0,768,1024,128);
 g.fillStyle='#163655';g.beginPath();g.moveTo(0,768);g.lineTo(700,768);g.lineTo(590,896);g.lineTo(0,896);g.fill();
 g.fillStyle='#d93636';g.beginPath();g.moveTo(700,768);g.lineTo(805,768);g.lineTo(695,896);g.lineTo(590,896);g.fill();
 g.textAlign='left';g.textBaseline='middle';g.font='italic 900 66px Arial';g.fillStyle='#fff';g.fillText('OVAL',28,823);g.font='700 22px Arial';g.fillText('R A C I N G',245,826);
 g.fillStyle='#17232d';g.font='italic 900 85px Arial';g.fillText('',808,832);
 g.fillStyle='#102638';g.fillRect(0,906,1024,118);g.fillStyle='#fff';g.font='italic 900 70px Arial';g.textAlign='center';g.fillText('OVAL  /  RACING',512,958);g.fillStyle='#d93636';g.fillRect(0,1006,1024,9);g.restore();
}
// ---- v111 livery system ----
// Team colours are not baked into the shared meshes: marker colours are swapped per car in the vertex
// shader (uLivSec/uLivAcc/uLivHelm), and sponsor/number "slots" are resolved per car in the fragment shader.
const LIVERY_MARK={sec:'#01fe02',acc:'#fe02fd',helmet:'#02fdfe',base:'#03fc04'};
// Car dimensions shared with engine3d.js (shader #defines, suspension sampling, contact shadows, pit crew,
// tyre smoke, cockpit head and mirrors). Values are final, after the wheelbase stretch below.
const CAR_GEOM=(()=>{const stretch=.22,zR0=-1.34;return {
 stretch,stretchFrom:-.5,stretchTo:-.85,
 wheel:{x:1.08,y:.49,zF:1.42,zR:zR0-stretch,zR0,radius:.47},
 head:{c:[0,1.04,-.16],r:.23},
 mirror:{x0:.475,x1:.665,y0:.887,y1:.953,z:.39},
 flapHinge:[1.32,-1.81-stretch],
 marks:LIVERY_MARK};})();
// Fictional sponsors only (no real brands). Cells are 512x112 px, two per row; index 15 is the series logo.
function paintLiveryAtlas(g){
 g.save();g.clearRect(0,0,1024,1024);g.textBaseline='middle';g.lineJoin='round';
 const SANS='Arial, Helvetica, sans-serif';
 const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
 const word=(t,x,y,font,fill,stroke,lw,max,align='center')=>{g.font=font;g.textAlign=align;if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.strokeText(t,x,y,max);}g.fillStyle=fill;g.fillText(t,x,y,max);};
 const logos=[
  (x,y)=>{rr(x+6,y+8,484,80,14);g.fillStyle='#111317';g.fill();g.fillStyle='#ffd21a';g.fillRect(x+6,y+76,484,6);word('VELTRA',x+190,y+46,`italic 900 66px ${SANS}`,'#ffd21a',null,0,300);word('RACE TYRES',x+400,y+48,`bold 24px ${SANS}`,'#f4f1e8',null,0,150);},
  (x,y)=>{g.fillStyle='#ffd21a';g.beginPath();g.moveTo(x+40,y+10);g.lineTo(x+18,y+52);g.lineTo(x+40,y+50);g.lineTo(x+28,y+88);g.lineTo(x+66,y+40);g.lineTo(x+44,y+42);g.closePath();g.fill();g.lineWidth=4;g.strokeStyle='#0b1a33';g.stroke();word('NORDAX',x+272,y+50,`italic 900 74px ${SANS}`,'#2f6fe0','#f4f1e8',12,390);},
  (x,y)=>{g.fillStyle='#d8262f';g.beginPath();g.moveTo(x+40,y+8);g.lineTo(x+490,y+8);g.lineTo(x+456,y+88);g.lineTo(x+6,y+88);g.closePath();g.fill();word('KAIRO',x+248,y+50,`italic 900 72px ${SANS}`,'#ffffff',null,0,400);},
  (x,y)=>{g.lineWidth=12;g.strokeStyle='#ff8b08';g.beginPath();g.ellipse(x+248,y+48,236,40,0,0,Math.PI*2);g.stroke();word('OVAL90',x+248,y+50,`italic 900 64px ${SANS}`,'#ffffff','#14181f',12,380);},
  (x,y)=>{const gr=g.createLinearGradient(0,y+10,0,y+88);gr.addColorStop(0,'#ffcc33');gr.addColorStop(1,'#e8301c');for(let k=0;k<3;k++){g.fillStyle=gr;g.beginPath();g.moveTo(x+20+k*22,y+88);g.quadraticCurveTo(x+10+k*22,y+40,x+34+k*22,y+8+k*6);g.quadraticCurveTo(x+40+k*22,y+50,x+46+k*22,y+88);g.fill();}word('BRASA',x+290,y+50,`italic 900 76px ${SANS}`,gr,'#16110c',12,360);},
  (x,y)=>{rr(x+6,y+10,484,76,38);g.fillStyle='#5b2bb5';g.fill();g.fillStyle='#ffe066';g.beginPath();for(let k=0;k<10;k++){const a=k/10*Math.PI*2-Math.PI/2,r=k%2?13:30;g.lineTo(x+62+Math.cos(a)*r,y+48+Math.sin(a)*r);}g.fill();word('LUZEN',x+290,y+50,`900 64px ${SANS}`,'#ffffff',null,0,360);},
  (x,y)=>{g.fillStyle='#2fae54';g.beginPath();g.moveTo(x+14,y+80);g.quadraticCurveTo(x+40,y+6,x+96,y+14);g.quadraticCurveTo(x+80,y+76,x+14,y+80);g.fill();word('TERRAVIA',x+300,y+50,`italic 900 62px ${SANS}`,'#1f8f45','#f4f1e8',11,370);},
  (x,y)=>{g.fillStyle='#ffc21a';g.beginPath();g.arc(x+52,y+48,34,0,Math.PI*2);g.fill();g.strokeStyle='#ffc21a';g.lineWidth=5;for(let k=0;k<12;k++){const a=k/12*Math.PI*2;g.beginPath();g.moveTo(x+52+Math.cos(a)*40,y+48+Math.sin(a)*40);g.lineTo(x+52+Math.cos(a)*48,y+48+Math.sin(a)*48);g.stroke();}word('SOLENTE',x+296,y+50,`900 64px ${SANS}`,'#16305c','#f4f1e8',12,370);},
  (x,y)=>{g.fillStyle='#22c3d6';for(let k=0;k<3;k++)g.fillRect(x+12+k*14,y+30+k*14,90-k*28,8);word('ZÉFIRO',x+290,y+50,`italic 900 74px ${SANS}`,'#22c3d6','#0d2530',12,370);},
  (x,y)=>{rr(x+6,y+8,484,80,8);g.fillStyle='#c4161c';g.fill();word('DUQUE',x+180,y+50,`900 66px ${SANS}`,'#ffffff',null,0,280);word('PEÇAS',x+400,y+50,`italic 900 44px ${SANS}`,'#ffd21a',null,0,150);},
  (x,y)=>{g.fillStyle='#14181f';g.beginPath();g.moveTo(x+10,y+30);g.lineTo(x+70,y+52);g.lineTo(x+120,y+20);g.lineTo(x+80,y+76);g.closePath();g.fill();g.lineWidth=4;g.strokeStyle='#f4f1e8';g.stroke();word('CORVO',x+300,y+50,`italic 900 74px ${SANS}`,'#14181f','#f4f1e8',12,340);},
  (x,y)=>{const gr=g.createLinearGradient(x,0,x+496,0);gr.addColorStop(0,'#0a4fa8');gr.addColorStop(1,'#19b5e8');rr(x+6,y+10,484,76,18);g.fillStyle=gr;g.fill();g.strokeStyle='#ffffff';g.lineWidth=5;g.beginPath();for(let k=0;k<=40;k++)g.lineTo(x+20+k*11.5,y+74+Math.sin(k*.8)*5);g.stroke();word('AQUAMAR',x+248,y+44,`italic 900 60px ${SANS}`,'#ffffff',null,0,440);},
  (x,y)=>{const gr=g.createLinearGradient(0,y+8,0,y+88);gr.addColorStop(0,'#e9edf0');gr.addColorStop(.5,'#9aa4ad');gr.addColorStop(1,'#d9dde0');rr(x+6,y+8,484,80,6);g.fillStyle=gr;g.fill();g.lineWidth=4;g.strokeStyle='#2a3038';g.stroke();word('TITANO',x+248,y+50,`900 68px ${SANS}`,'#1c222a',null,0,430);},
  (x,y)=>{rr(x+6,y+8,484,80,40);g.fillStyle='#0c0f12';g.fill();word('VOLTIQ',x+248,y+50,`italic 900 70px ${SANS}`,'#7dff3a',null,0,420);g.fillStyle='#7dff3a';g.fillRect(x+60,y+80,376,4);},
  (x,y)=>{const cols=['#ff2d8a','#ffb000','#00b3ff','#7d4dff'];for(let k=0;k<4;k++){g.fillStyle=cols[k];g.fillRect(x+12+(k%2)*30,y+18+Math.floor(k/2)*30,26,26);}word('PIXEL',x+190,y+50,`900 60px ${SANS}`,'#ff2d8a','#f4f1e8',10,170);word('BANCO',x+370,y+50,`900 60px ${SANS}`,'#1c2340','#f4f1e8',10,190);},
  (x,y)=>{rr(x+6,y+8,484,80,10);g.fillStyle='#102638';g.fill();for(let i=0;i<4;i++)for(let j=0;j<3;j++){g.fillStyle=(i+j)%2?'#ffffff':'#14181f';g.fillRect(x+22+i*16,y+24+j*16,16,16);}word('OVAL SERIES',x+290,y+50,`italic 900 56px ${SANS}`,'#ffffff',null,0,370);g.fillStyle='#d93636';g.fillRect(x+110,y+80,370,5);}
 ];
 logos.forEach((draw,k)=>{g.save();const x=(k%2)*512+8,y=Math.floor(k/2)*112+8;g.beginPath();g.rect(x,y,496,96);g.clip();draw(x,y);g.restore();});
 // Race numbers: fill in the red channel, outline in the green channel, coloured per car in the shader.
 g.textAlign='center';g.font=`italic 900 112px ${SANS}`;
 for(let i=0;i<10;i++){const cx=i*102+51;g.lineWidth=18;g.strokeStyle='#00ff00';g.strokeText(String(i),cx,962,88);g.fillStyle='#ff0000';g.fillText(String(i),cx,962,88);}
 g.restore();
}
// Per-car livery values for the shader. lv is a race livery ({number, accent, helmet, base, sponsor}) or a garage layout.
const liveryCacheR01=new WeakMap();
function liveryUniforms(lv,paint,id){
 if(!lv)return null;const cached=liveryCacheR01.get(lv);if(cached&&cached.paint===paint)return cached.value;
 const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255):[.9,.9,.9];
 const lum=c=>{const r=hex(c);return .299*r[0]+.587*r[1]+.114*r[2];};
 const hash=s=>[...String(s)].reduce((v,ch)=>(v*31+ch.charCodeAt(0))%99991,17);
 const base=paint||lv.base||'#e5e9e6',team=hash((lv.base||base)+'|'+(lv.pod||lv.accent||'')),own=hash(id??lv.number??0);
 const sec=lv.pod||lv.accent||'#123c69';
 let acc=lv.pod?lv.accent:null;
 if(!acc){const cand=['#f4f1e8','#14181f','#ffc21a','#d93636','#28bbce'];let best=-1;for(const c of cand){const d=Math.min(Math.abs(lum(c)-lum(base)),Math.abs(lum(c)-lum(sec)))+(c.toLowerCase()===sec.toLowerCase()?-1:0);if(d>best){best=d;acc=c;}}}
 const main=lv.mainSponsor??(id==='player'?3:team%15);let second=(team*7+5)%15;if(second===main)second=(second+4)%15;let third=(own*3+team)%15;while(third===main||third===second)third=(third+1)%15;
 const num=lv.number==null?'':String(lv.number).replace(/\D/g,'').slice(0,2);
 const value={pattern:lv.pattern??(id==='player'?0:team%4),spons:[main,second,third],
  num:[num.length>1?+num[0]:0,num.length?+num[num.length-1]:0,num.length,1],
  numCol:hex(lum(base)>.55?'#14181f':'#f4f1e8'),sec:hex(sec),acc:hex(acc),helmet:hex(lv.helmet||acc)};
 // Graphics need a colour that differs from the base: garage layouts often paint the pods in the base colour.
 const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
 const patSec=!same(sec,base)?sec:!same(lv.accent,base)&&lv.accent?lv.accent:lum(base)>.5?'#14181f':'#f4f1e8';
 let patAcc=!same(acc,patSec)&&!same(acc,base)?acc:null;
 if(!patAcc)for(const c of ['#ffc21a','#f4f1e8','#14181f','#d93636'])if(!same(c,patSec)&&!same(c,base)&&Math.abs(lum(c)-lum(patSec))>.2){patAcc=c;break;}
 value.patSec=hex(patSec);value.patAcc=hex(patAcc||'#ffc21a');
 liveryCacheR01.set(lv,{paint,value});return value;
}
// Ambient occlusion baked once per mesh: triangles are rasterised into a 4.5 cm voxel grid and each vertex
// casts a few short rays into its hemisphere. Result per vertex in [0.25,1]; costs nothing while racing.
function bakeCarAO(D,dirCount=12){const n=D.length/9,cell=.045,min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){const v=D[i*9+k];if(v<min[k])min[k]=v;if(v>max[k])max[k]=v;}
 const dim=[0,1,2].map(k=>Math.ceil((max[k]-min[k])/cell)+3),grid=new Uint8Array(dim[0]*dim[1]*dim[2]);
 const at=(x,y,z)=>{const i=Math.floor((x-min[0])/cell)+1,j=Math.floor((y-min[1])/cell)+1,k=Math.floor((z-min[2])/cell)+1;return i<0||j<0||k<0||i>=dim[0]||j>=dim[1]||k>=dim[2]?-1:(k*dim[1]+j)*dim[0]+i;};
 const len=(a,b)=>Math.hypot(D[a]-D[b],D[a+1]-D[b+1],D[a+2]-D[b+2]);
 for(let t=0;t<n;t+=3){const a=t*9,b=a+9,c=a+18,steps=Math.min(40,Math.ceil(Math.max(len(a,b),len(b,c),len(c,a))/cell)||1);
  for(let i=0;i<=steps;i++)for(let j=0;j<=steps-i;j++){const u=i/steps,v=j/steps,w=1-u-v,q=at(D[a]*w+D[b]*u+D[c]*v,D[a+1]*w+D[b+1]*u+D[c+1]*v,D[a+2]*w+D[b+2]*u+D[c+2]*v);if(q>=0)grid[q]=1;}}
 // Cosine-weighted directions (golden spiral on the hemisphere).
 const dirs=[];for(let i=0;i<dirCount;i++){const r=Math.sqrt((i+.5)/dirCount),phi=i*2.39996;dirs.push([r*Math.cos(phi),r*Math.sin(phi),Math.sqrt(1-r*r)]);}
 const ao=new Float32Array(n),cache=new Map(),Q=v=>Math.round(v*2000);
 for(let i=0;i<n;i++){const o=i*9,key=((Q(D[o])*73856093)^(Q(D[o+1])*19349663)^(Q(D[o+2])*83492791)^(Math.round(D[o+3]*8+8)*1031+Math.round(D[o+4]*8+8)*131+Math.round(D[o+5]*8+8)))|0;
  let v=cache.get(key);if(v===undefined){const N=[D[o+3],D[o+4],D[o+5]],T=Math.abs(N[1])<.9?[N[2],0,-N[0]]:[1,0,0],tl=Math.hypot(...T)||1;for(let k=0;k<3;k++)T[k]/=tl;
   const B=[N[1]*T[2]-N[2]*T[1],N[2]*T[0]-N[0]*T[2],N[0]*T[1]-N[1]*T[0]],base=[D[o]+N[0]*cell*1.3,D[o+1]+N[1]*cell*1.3,D[o+2]+N[2]*cell*1.3];let occ=0;
   for(const d of dirs){const w=[0,1,2].map(k=>T[k]*d[0]+B[k]*d[1]+N[k]*d[2]);for(let s=1;s<=7;s++){const r=cell*s*1.05,q=at(base[0]+w[0]*r,base[1]+w[1]*r,base[2]+w[2]*r);if(q>=0&&grid[q]){occ+=1-(s-1)/8;break;}}}
   v=Math.max(.25,1-.8*occ/dirs.length);cache.set(key,v);}
  ao[i]=v;}
 return ao;}
function buildReferenceCar(Mesh,paint='#e5e9e6',detail=1,layout=null){
 const m=new Mesh();m.materials=[];m.parts=[];m.wheels=[];m.decals=[];m.decalVerts=[];m.glass=new Mesh();m.explicitMaterials=true;
 // mid: rivals beyond ~55 m (no thin suspension, louvers or fasteners); far: beyond ~200 m (a few hundred triangles).
 const mid=detail<.3,far=detail<=.1,ZR=CAR_GEOM.wheel.zR0,ZF=CAR_GEOM.wheel.zF,WX=CAR_GEOM.wheel.x;
 const white=paint,blue=layout?.pod||LIVERY_MARK.sec,red=layout?.accent||LIVERY_MARK.acc,carbon='#101923',metal='#b9c3c9';
 const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
 function surface(fn,nu,nv,color,type=2,target=m){nu=Math.max(6,Math.round(nu*detail));nv=Math.max(1,Math.round(nv*detail));const begin=target.data.length/9;
  function sample(u,v){const p=fn(u,v),du=sub(fn(u+.0001,v),fn(u-.0001,v)),dv=sub(fn(u,v+.0001),fn(u,v-.0001));return {p,n:norm(cross(du,dv))};}
  const c=rgb(color),put=q=>target.data.push(...q.p,...q.n,...c);
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=sample(i/nu,j/nv),b=sample((i+1)/nu,j/nv),c=sample((i+1)/nu,(j+1)/nv),d=sample(i/nu,(j+1)/nv);for(const q of [a,b,c,a,c,d])put(q);}
  if(target===m)m.materials.push({begin,end:m.data.length/9,type});
 }
 function box(x,y,z,w,h,l,c,type=3){const begin=m.data.length/9;m.box(x,y,z,w,h,l,c);m.materials.push({begin,end:m.data.length/9,type});}
 function tube(a,b,r,c,type=3,segments=8){const axis=norm(sub(b,a)),xx=norm(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),yy=cross(axis,xx);surface((u,v)=>a.map((q,i)=>q+(b[i]-q)*v+r*(xx[i]*Math.cos(u*Math.PI*2)+yy[i]*Math.sin(u*Math.PI*2))),segments,1,c,type);}
 // Elliptical wishbone sections catch light along a slender aerodynamic edge.
 function wishbone(a,b){const axis=norm(sub(b,a)),up=[0,1,0],wide=norm(cross(axis,up));surface((u,v)=>{const t=u*Math.PI*2;return a.map((q,i)=>q+(b[i]-q)*v+wide[i]*Math.cos(t)*.030+up[i]*Math.sin(t)*.010)},12,1,carbon,3);}
 function fastener(p,axis=[0,1,0],radius=.012){tube(p,p.map((q,i)=>q+axis[i]*.009),radius,'#667581',5,6);}
 function ellipsoid(c,r,color,type=2,target=m){surface((u,v)=>{const a=u*Math.PI*2,b=(.001+v*.998)*Math.PI;return [c[0]+r[0]*Math.cos(a)*Math.sin(b),c[1]+r[1]*Math.cos(b),c[2]+r[2]*Math.sin(a)*Math.sin(b)]},24,12,color,type,target);}
 // Box with softly rounded edges (superellipsoid): edges catch a highlight instead of reading as flat CG boxes.
 function roundBox(x,y,z,w,h,l,c,type=3,p=9){if(mid){box(x,y,z,w,h,l,c,type);return;}const sp=v=>Math.sign(v)*Math.abs(v)**(2/p);
  surface((u,v)=>{const a=u*Math.PI*2,b=(.0005+v*.999)*Math.PI;return [x+w/2*sp(Math.sin(b))*sp(Math.cos(a)),y+h/2+h/2*sp(Math.cos(b)),z+l/2*sp(Math.sin(b))*sp(Math.sin(a))];},20,12,c,type);}
 // Thin plate from a convex side outline [[z,y],...] at x=xc; rim normals lean outwards so the edge shows a bevel highlight.
 function plate(xc,th,pts,col,type=3){const begin=m.data.length/9,c=rgb(col),n=pts.length,cz=pts.reduce((a,p)=>a+p[0],0)/n,cy=pts.reduce((a,p)=>a+p[1],0)/n;
  for(const sd of [-1,1]){const x=xc+sd*th/2;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];for(const q of [[x,cy,cz],[x,a[1],a[0]],[x,b[1],b[0]]])m.data.push(...q,sd,0,0,...c);}}
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];let e=[0,b[1]-a[1],b[0]-a[0]],o=norm([0,e[2],-e[1]]);if(o[1]*((a[1]+b[1])/2-cy)+o[2]*((a[0]+b[0])/2-cz)<0)o=o.map(v=>-v);
   const V=(p,sd)=>[xc+sd*th/2,p[1],p[0],...norm([sd*.7,o[1],o[2]]),...c];const A=V(a,-1),B=V(b,-1),C=V(b,1),D=V(a,1);for(const q of [A,B,C,A,C,D])m.data.push(...q);}
  m.materials.push({begin,end:m.data.length/9,type});}
 function part(id,fn){const begin=m.data.length/9;fn();m.parts.push({begin,end:m.data.length/9,id});}
 // Catmull-Rom blends remove the angular joins between successive body sections.
 function section(rows,t){const z=rows[0][0]+t*(rows.at(-1)[0]-rows[0][0]);let i=0;while(i<rows.length-2&&z>rows[i+1][0])i++;const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)],u=(z-b[0])/(c[0]-b[0]);return b.map((n,k)=>k===0?z:.5*((2*n)+(-a[k]+c[k])*u+(2*a[k]-5*n+4*c[k]-d[k])*u*u+(-a[k]+3*n-3*c[k]+d[k])*u*u*u));}
 function body(rows,color,power=2,nu=40,nv=40){const fn=(u,v)=>{const q=section(rows,v),a=u*Math.PI*2,C=Math.cos(a),S=Math.sin(a),sp=x=>Math.sign(x)*Math.abs(x)**(2/power);return[q[1]+Math.max(.01,q[3])*sp(C),q[2]+Math.max(.01,q[4])*sp(S),q[0]]};fn.begin=m.data.length/9;fn.nu=Math.max(6,Math.round(nu*detail));fn.nv=Math.max(1,Math.round(nv*detail));surface(fn,nu,nv,color);return fn;}
 // Paint bands share the body vertices, avoiding overlapping surfaces and flicker.
 function patch(fn,u0,u1,v0,v1,col){const color=rgb(col);for(let i=0;i<fn.nu;i++)for(let j=0;j<fn.nv;j++){const u=(i+.5)/fn.nu,v=(j+.5)/fn.nv;if(u<u0||u>u1||v<v0||v>v1)continue;const base=fn.begin+(i*fn.nv+j)*6;for(let k=0;k<6;k++)for(let n=0;n<3;n++)m.data[(base+k)*9+6+n]=color[n];}}
 function decal(a,b,c,d,uv){const start=m.data.length/9;m.quad(a,b,c,d,white);m.decals.push({start,uv});m.materials.push({begin:start,end:start+6,type:2});}
 // Conformal livery slot: a grid that follows P(s,t) (s across the text, t up), lifted along the outward normal.
 // Slot ids: 0 main sponsor, 1 second sponsor, 2 third sponsor, 3 race number, 4 series logo.
 function slot(P,id,hint,ns=8,nt=3,lift=.006){if(detail<.3)return;const start=m.data.length/9,uv=[],col=rgb(white),e=.003;
  const N=(s,t)=>{const a=P(Math.min(1,s+e),t),b=P(Math.max(0,s-e),t),c=P(s,Math.min(1,t+e)),d=P(s,Math.max(0,t-e));let n=norm(cross(sub(a,b),sub(c,d)));if(n[0]*hint[0]+n[1]*hint[1]+n[2]*hint[2]<0)n=n.map(v=>-v);return n;};
  const V=(s,t)=>{const n=N(s,t),p=P(s,t);return [p.map((q,i)=>q+n[i]*lift),n,s,t];};
  for(let i=0;i<ns;i++)for(let j=0;j<nt;j++){const a=V(i/ns,j/nt),b=V((i+1)/ns,j/nt),c=V((i+1)/ns,(j+1)/nt),d=V(i/ns,(j+1)/nt);
   for(const q of [a,b,c,a,c,d]){m.data.push(...q[0],...q[1],...col);uv.push(10+id*2+q[2],q[3]);}}
  m.materials.push({begin:start,end:m.data.length/9,type:2});m.decalVerts.push({start,uv});}
 // Surface of revolution around the wheel axle (x). prof: [x offset, radius] pairs; normals face away from the solid.
 function revolve(cx,cy,cz,prof,col,type,segs){const begin=m.data.length/9,c=rgb(col),pn=prof.map((p,k)=>{const a=prof[Math.max(0,k-1)],b=prof[Math.min(prof.length-1,k+1)];return norm([-(b[1]-a[1]),b[0]-a[0]]);});
  for(let k=0;k<prof.length-1;k++)for(let i=0;i<segs;i++){const a0=i/segs*Math.PI*2,a1=(i+1)/segs*Math.PI*2,V=(q,a,n)=>[cx+q[0],cy+q[1]*Math.cos(a),cz+q[1]*Math.sin(a),n[0],n[1]*Math.cos(a),n[1]*Math.sin(a)];
   const A=V(prof[k],a0,pn[k]),B=V(prof[k],a1,pn[k]),C=V(prof[k+1],a1,pn[k+1]),D=V(prof[k+1],a0,pn[k+1]);for(const q of [A,B,C,A,C,D])m.data.push(...q,...c);}
  m.materials.push({begin,end:m.data.length/9,type});}
 // Flat-faced spoke between two points, its broad face looking along the axle.
 function blade(a,b,w,dep,col,type=5){const axis=norm(sub(b,a)),across=norm(cross([1,0,0],axis));surface((u,v)=>{const t=u*Math.PI*2;return a.map((q,i)=>q+(b[i]-q)*v+across[i]*Math.cos(t)*w+(i===0?Math.sin(t)*dep:0));},6,1,col,type);}
 // Rounded slicks, gunmetal rims and a rotating central nut.
 function wheelAssembly(cx,cz,rear){const begin=m.data.length/9,side=Math.sign(cx),w=rear?.49:.38,cy=CAR_GEOM.wheel.y,segs=far?8:Math.max(12,Math.round(44*detail)),h=w*.5;
  if(far){
   revolve(cx,cy,cz,[[-h*.94,.28],[-h,.43],[-h*.6,.46],[h*.6,.46],[h,.43],[h*.94,.28]],'#1c2027',3.4,6);
   const disk=side>0?[[h*.94,.28],[h*.94,0]]:[[-h*.94,0],[-h*.94,.28]];
   revolve(cx,cy,cz,disk,'#474f58',5,6);
   const inside=side>0?[[-h*.94,0],[-h*.94,.28]]:[[h*.94,.28],[h*.94,0]];
   revolve(cx,cy,cz,inside,'#1c2027',3.4,6);
   m.wheels.push({begin,end:m.data.length/9,x:cx,z:cz});
   return;
  }
  const prof=mid?[[-h*.94,.268],[-h*1.05,.36],[-h,.432],[-h*.6,.47],[h*.6,.47],[h,.432],[h*1.05,.36],[h*.94,.268]]:null;
  revolve(cx,cy,cz,prof||[[-h*.94,.268],[-h*1.04,.33],[-h*1.06,.39],[-h,.432],[-h*.84,.458],[-h*.56,.47],[h*.56,.47],[h*.84,.458],[h,.432],[h*1.06,.39],[h*1.04,.33],[h*.94,.268]],'#191e25',3.4,segs);
  const xo=side*h*.94,inward=-side,F=(x,r0,r1,col,type,n=segs)=>revolve(cx,cy,cz,side>0?[[x,r1],[x,r0]]:[[x,r0],[x,r1]],col,type,n);
  // Inner face stays a plain dark disc; it is only seen at an angle through the suspension.
  revolve(cx,cy,cz,side>0?[[-h*.94,0],[-h*.94,.27]]:[[h*.94,.27],[h*.94,0]],'#15181c',3,Math.max(10,segs>>1));
  F(xo+side*.004,.247,.274,'#697684',5);
  revolve(cx,cy,cz,[[Math.max(xo,xo+inward*.11),.247],[Math.min(xo,xo+inward*.11),.247]],'#22282e',3,segs);
  F(xo+inward*.11,0,.247,'#0d1014',3,Math.max(10,segs>>1));
  if(detail>=.3){F(xo+inward*.085,.09,.205,'#737c83',4.4,Math.max(12,segs>>1));
   for(let k=0;k<10;k++){
    const a=k*Math.PI/5+(rear?.22:0);
    const at=(r,angle,x)=>[cx+x,cy+Math.cos(angle)*r,cz+Math.sin(angle)*r];
    blade(at(.061,a,xo+inward*.028),at(.246,a+.11,xo+inward*.006),.013,.009,'#65717e');
   }
   revolve(cx,cy,cz,[[xo-side*.02,.07],[xo+side*.006,.066],[xo+side*.02,.04],[xo+side*.024,0]],'#9aa4ac',5,12);
   tube([xo+cx+side*.012,cy,cz],[xo+cx+side*.04,cy,cz],.042,'#8e969d',5,6);
   // Machined lip and valve are part of the rotating wheel, even on the near rival mesh.
   F(xo+side*.007,.261,.268,'#aeb8bd',5);
   tube([cx+xo,cy+.231,cz],[cx+xo+side*.024,cy+.25,cz],.008,'#b1bbc0',5,5);
  }
  else F(xo+inward*.03,.06,.247,'#8f99a2',5,Math.max(8,segs>>1));
  m.wheels.push({begin,end:m.data.length/9,x:cx,z:cz});}
 // Broad carbon floor follows the sidepods and tapers outside their wheel clearance.
 const floorWidth=t=>.34+.64*Math.sin(Math.PI*Math.max(0,t)**1.58)**2;
 surface((u,t)=>[(2*u-1)*floorWidth(t),.123+.028*(2*u-1)**4,-1.99+3.10*t],6,26,carbon,3);
 if(!far)for(const side of [-1,1]){
  surface((u,t)=>[side*(floorWidth(t)-.043*u),.151-.049*u,-1.99+3.10*t],6,24,carbon,3);
 }
 const shell=body([[-1.83,0,.415,.14,.12],[-1.31,0,.465,.28,.215],[-.59,0,.559,.365,.265],
  [.05,0,.58,.345,.24],[.62,0,.505,.285,.187],[1.03,0,.418,.231,.144],
  [1.54,0,.318,.171,.100],[2.18,0,.224,.114,.067],[2.54,0,.198,.075,.038],
  [2.66,0,.197,.024,.022]],white,2.5,34,38);
 // Follow the nose surface with the existing team stripe colours.
 patch(shell,.126,.164,.51,.96,red);
 patch(shell,.336,.374,.51,.96,red);
 patch(shell,.102,.126,.53,.93,blue);
 patch(shell,.374,.398,.53,.93,blue);
 patch(shell,.13,.37,.93,1,red);
 {const v0=.695,v1=.852,du=.06;for(const s of [-1,1]){const uc=s>0?0:.5;slot((a,t)=>shell(uc+(s>0?-du+t*2*du:du-t*2*du),s<0?v1-a*(v1-v0):v0+a*(v1-v0)),2,[s,0,0],8,3);}
  const w0=.712,w1=.822,dw=.085;slot((a,t)=>shell(.25-dw+a*2*dw,w1-t*(w1-w0)),3,[0,1,0],6,4);}
 for(const s of [-1,1])part(s<0?3:4,()=>{
  // Start the shell around the intake perimeter, then swell the shoulder ahead of the rear slick.
  const pod=body([[-1.51,s*.43,.36,.105,.105],[-1.17,s*.61,.405,.19,.135],
   [-.92,s*.646,.48,.167,.147],[-.66,s*.70,.415,.258,.165],
   [-.19,s*.67,.425,.265,.181],[.33,s*.623,.485,.266,.163],
   [.65,s*.604,.487,.214,.122]],white,3.15,33,30);
  patch(pod,.115,.176,.28,.96,red);patch(pod,.324,.385,.28,.96,red);
  patch(pod,.078,.115,.35,.94,blue);patch(pod,.385,.422,.35,.94,blue);
  // Recess the radiator behind the high painted lip, with empty space in front.
  surface((u,t)=>{
   const a=u*Math.PI*2,sp=n=>Math.sign(n)*Math.abs(n)**(2/3.15);
   const x=(.214-.022*t)*sp(Math.cos(a));
   const y=(.122-.029*t)*sp(Math.sin(a));
   return [s*.604+x,.487+y,.654-.143*t];
  },23,3,carbon,3);
  if(!far)ellipsoid([s*.604,.487,.527],[.179,.087,.011],'#090d13',4);
  const shoulder=(u,t)=>{
   const up=.15*t*t+.035*Math.sin(Math.PI*t);
   return [s*(.67+.274*u-.024*t),.527+up-.025*u,-.46-.48*t+.075*u];
  };
  surface(shoulder,8,12,white);
  if(!far)surface((u,t)=>{
   const q=shoulder(1,t);
   return [q[0]-s*.075*u,q[1]-.155*u,q[2]];
  },6,10,carbon,3);
  if(!mid){
   // Flat heat-extractor opening with recessed slats limits geometry on rival grids.
   for(let k=0;k<6;k++){
    const t=.15+k*.105;
    surface((u,v)=>{
     const q=shoulder(u*.7+.08,t+v*.062);q[1]+=.012;return q;
    },8,2,k%2?'#222c35':'#101923',3);
   }
  }
  // Main sponsor wraps the flank. Text reads front-to-back on both sides.
  {const v0=.30,v1=.79,du=.068,uc=s>0?0:.5;slot((a,t)=>pod(uc+(s>0?-du+t*2*du:du-t*2*du),s<0?v1-a*(v1-v0):v0+a*(v1-v0)),0,[s,0,0],12,4);}
 });
 // Deep cockpit rim, visible pilot shoulders, belts, helmet, visor and steering wheel.
 ellipsoid([0,.845,-.10],[.32,.09,.48],carbon,3);ellipsoid([0,.85,-.13],[.26,.055,.39],'#06090c',4);
 ellipsoid([0,.865,-.29],[.22,.105,.17],blue);if(!far)for(const s of [-1,1])tube([s*.13,.89,-.37],[s*.09,.87,-.03],.027,red,4);
 // Cockpit interior seen from the helmet: padded dash cowl, steering column and side head pads.
 if(!mid){ellipsoid([0,.80,.24],[.19,.05,.13],'#1b2029',3);tube([0,.80,.30],[0,.885,.16],.018,carbon,3,6);for(const s of [-1,1])ellipsoid([s*.205,.93,-.27],[.05,.075,.15],blue);}
 ellipsoid([0,1.035,-.16],[.139,.16,.16],LIVERY_MARK.helmet);ellipsoid([0,1.053,-.013],[.121,.051,.025],'#202b38',5);tube([-.13,.89,.15],[.13,.89,.15],.025,carbon);
 const cover=body([[-1.94,0,.542,.112,.109],[-1.61,0,.624,.194,.155],
  [-1.14,0,.706,.255,.191],[-.79,0,.786,.235,.222],[-.50,0,.831,.161,.178]],white,2.65,28,22);
 patch(cover,.16,.34,.02,.94,red);
 if(!mid){
  for(const side of [-1,1]){
   surface((u,v)=>{
    const angle=u*Math.PI*2;
    return [side*(.201+v*.025),.795+(.105-v*.017)*Math.sin(angle),
     -.758+(.105-v*.011)*Math.cos(angle)];
   },20,3,carbon,3);
  }
 }
 for(const side of [-1,1]){
  const center=side>0?0:.5;
  slot((a,t)=>cover(center+(side>0?-.05+t*.10:.05-t*.10),side<0?.71-a*.50:.21+a*.50),1,[side,0,0],10,3);
 }
 // Hollow roll hoop, tapered spine and cylindrical camera cap.
 const hoop=(u,v)=>{
  const a=(u-.5)*Math.PI,angle=v*Math.PI*2,r=.047+.013*Math.cos(a);
  return [( .182+r*Math.cos(angle))*Math.sin(a),
   .93+(.426+r*Math.cos(angle))*Math.cos(a),-.55-.054*Math.cos(a)+.117*Math.sin(angle)];
 };
 surface(hoop,22,9,white);
 const hoopFace=(side,u,v)=>[side*(.147-.09*v),.994+.328*v,-.623-.259*u+.028*v];
 for(const side of [-1,1]){
  surface((u,v)=>hoopFace(side,u,v),8,6,white);
  slot((a,t)=>hoopFace(side,side<0?a:1-a,t*.76+.04),3,[side,0,0],5,3);
 }
 const cap=(u,v)=>[.076*Math.cos(u*Math.PI*2),1.415+.062*v,-.59+.076*Math.sin(u*Math.PI*2)];
 surface(cap,20,3,metal,5);
 surface((u,v)=>[.076*v*Math.cos(u*Math.PI*2),1.478,-.59+.076*v*Math.sin(u*Math.PI*2)],20,1,'#b8c2ca',5);
 // Open cockpit with a continuous upper ring, laminated front pane and slim centre stay.
 function screenPoint(u,v){
  const a=(u-.5)*Math.PI*1.31,c=Math.cos(a);
  return [(.323+.063*v)*Math.sin(a),.777+.33*v+.026*c,-.181+(.872-.373*v)*c];
 }
 surface(screenPoint,36,7,'#afc5d3',5,m.glass);
 const rim=(u,v,upper)=>{
  const a=v*Math.PI*2,point=screenPoint(u,upper?1:0),angle=(u-.5)*Math.PI*1.31;
  return [point[0]+Math.sin(angle)*Math.cos(a)*(upper?.041:.023),
   point[1]+Math.sin(a)*(upper?.045:.018),
   point[2]+Math.cos(angle)*Math.cos(a)*(upper?.048:.035)];
 };
 const ringFraction=1.31/2;
 surface((u,v)=>rim(.5+(u-.5)/ringFraction,v,true),36,9,white);
 if(!far)surface((u,v)=>rim(u,v,false),30,7,white,2);
 tube(screenPoint(.5,0),screenPoint(.5,1),.014,carbon,3,7);
 if(!mid)for(const u of [0,1])tube(screenPoint(u,0),screenPoint(u,1),.032,white,2,7);
 // Sculpted engine spine and seams read clearly from the chase camera.
 if(!mid)for(const side of [-1,1]){
  tube([side*.14,.79,-.77],[side*.10,.655,-1.34],.006,'#39434b',4,5);
  tube([side*.40,.255,-1.18],[side*.85,.255,.18],.012,carbon,3,5);
 }
 // Mirrors, control arms, pushrods and visible rod-end fasteners.
 for(const s of [-1,1]){
  const mirror=CAR_GEOM.mirror,mx=(mirror.x0+mirror.x1)/2,my=(mirror.y0+mirror.y1)/2;
  tube([s*.42,.652,.48],[s*mx,mirror.y0+.01,mirror.z+.041],.022,white,2);
  ellipsoid([s*mx,my,mirror.z+.045],[.119,.052,.071],white);
  box(s*mx,mirror.y0,mirror.z,mirror.x1-mirror.x0,mirror.y1-mirror.y0,.004,'#687783',5);
  if(!mid)for(const z of [ZF,ZR]){for(const h of [.31,.52])for(const dz of [-.28,.26])wishbone([s*.30,h,z+dz],[s*1.06,.47,z]);tube([s*.25,.73,z-.24],[s*.98,.45,z],.022,metal,5);ellipsoid([s*.99,.46,z],[.045,.042,.042],metal,5);}
  // Brake cooling ducts inside the wheels, and the nose camera pods.
  if(!mid){for(const z of [ZF,ZR])ellipsoid([s*(z>0?.84:.79),.47,z+.2],[.03,.08,.07],carbon,3);ellipsoid([s*.075,.33,1.9],[.022,.02,.055],carbon,3);}
 }
 // Fixed brake calipers, hub carriers and steering links remain attached at tyre changes.
 if(detail>=.3)for(const s of [-1,1])for(const z of [ZF,ZR]){
  const inside=s*(z>0?.87:.815);
  box(inside,.42,z+.105,.045,.14,.075,'#46515c',5);
  box(inside-s*.012,.45,z+.105,.05,.075,.085,carbon,3);
  fastener([inside+s*.028,.455,z+.105],[s,0,0],.014);
  fastener([s*.99,.49,z],[s,0,0],.023);
  if(z>0)tube([s*.25,.40,z-.17],[s*.94,.43,z-.12],.010,metal,5,6);
 }
 // Keep the tested wheel geometry and its rotation metadata, independent of the old body.
 for(const s of [-1,1])for(const z of [ZF,ZR])wheelAssembly(s*WX,z,z<0);
 const wingP=(z,y,span,chord)=>(u,v)=>{const x=(u*2-1)*span,a=v*Math.PI*2,t=(1+Math.cos(a))*.5,thickness=.032*Math.sin(a)*Math.sqrt(Math.max(0,t));return[x,y+.045*Math.sin(t*Math.PI)+thickness+.028*Math.abs(x/span)**3,z+chord*(t-.5)+.10*(x/span)**2]};
 function wing(z,y,span,chord,col){surface(wingP(z,y,span,chord),22,20,col);}
 // Small cascade element: plain cambered airfoil, no sweep or tip curl (those belong to the full-span wings).
 function winglet(cx,z,y,span,chord,col){surface((u,v)=>{const a=v*Math.PI*2,t=(1+Math.cos(a))*.5,th=.016*Math.sin(a)*Math.sqrt(Math.max(0,t));return [cx+(u*2-1)*span,y+.018*Math.sin(t*Math.PI)+th,z+chord*(t-.5)];},6,12,col);}
 part(1,()=>{
  const primary=wingP(2.30,.138,1.40,.64);
  surface((u,v)=>{
   const q=primary(u,v),x=Math.abs(u*2-1),dip=Math.exp(-((x-.51)**2)/.063);
   q[1]+=.047-.050*dip;
   return q;
  },22,18,white);
  for(const side of [-1,1]){
   const plane=wingP(2.09,.244,1,.34);
   surface((u,v)=>{
    const q=plane(u,v);
    return [side*(.45+.935*u),q[1]+.143*u*u,q[2]+.094*u];
   },14,16,white);
   const x=1.40;
   plate(side*x,.035,[[2.675,.092],[2.63,.21],[2.42,.338],[2.04,.506],[1.90,.42],[1.96,.133]],white,2);
   if(!far)plate(side*(x+.019),.015,[[2.677,.09],[2.62,.112],[1.955,.158],[1.958,.112]],carbon);
   if(!mid){
    winglet(side*1.14,2.065,.389,.214,.158,blue);
    plate(side*.74,.026,[[2.52,.154],[2.46,.185],[2.21,.326],[2.11,.31],[2.14,.146]],carbon);
    tube([side*.095,.264,2.17],[side*.20,.16,2.29],.021,carbon);
   }
   slot((a,t)=>[side*1.417,.155+t*.105,side<0?2.49-a*.42:2.07+a*.42],2,[side,0,0],3,2,.005);
  }
 });
 part(2,()=>{
  for(const s of [-1,1]){
   plate(s*.223,.065,[[-1.79,.39],[-1.76,.79],[-1.95,1.13],[-2.14,1.16],[-2.03,.39]],carbon);
   plate(s*1.18,.04,[[-1.68,.87],[-1.62,1.26],[-1.84,1.382],[-2.35,1.408],[-2.40,.895],[-2.18,.76]],white,2);
   if(!mid)for(let i=0;i<5;i++){
    const y=1.213+i*.030;
    plate(s*1.201,.011,[[-2.315,y],[-2.315,y+.018],[-1.91+i*.019,y+.007],[-1.99,y-.010]],carbon);
   }
   slot((a,t)=>[s*1.202,.892+t*.252,s<0?-1.79-a*.48:-2.27+a*.48],3,[s,0,0],5,3,.005);
  }
  wing(-2.12,1.116,1.17,.56,white);
  if(!far)wing(-2.15,.57,.48,.24,carbon);
  const W=wingP(-2.12,1.116,1.17,.56);
  slot((a,t)=>W(.5+(a-.5)*.76,.40-t*.30),0,[0,1,0],12,3,.005);
  const flapBegin=m.data.length/9;
  wing(-1.93,1.32,1.15,.267,white);
  if(!mid)box(0,1.333,-2.052,2.3,.03,.007,carbon);
  m.flap={begin:flapBegin,end:m.data.length/9,id:2.2};
 });
 // Central exhaust below the rain light, between the recessed diffuser channels.
 body([[-2.036,0,.288,.21,.133],[-1.68,0,.322,.27,.158],[-1.42,0,.336,.20,.13]],'#293440',3,20,9);
 const exhaust=(u,t)=>{
  const a=u*Math.PI*2,r=.061-.013*t;
  return [r*Math.cos(a),.255+r*Math.sin(a),-2.158+.032*t];
 };
 surface(exhaust,18,5,metal,5);
 if(!far)surface((u,t)=>[.046*t*Math.cos(u*Math.PI*2),.255+.046*t*Math.sin(u*Math.PI*2),-2.12],18,2,'#070a0d',4);
 surface((u,t)=>[(u*2-1)*(.60+.193*t),.126+.128*t*t,-1.45-.79*t],10,8,carbon,3);
 if(!far)for(const x of [-.62,-.31,.31,.62]){
  surface((u,t)=>[x*(1+.12*t),.057+u*(.069+.128*t*t),-1.45-.79*t],2,8,carbon,3);
 }
 box(0,.333,-2.09,.153,.127,.044,'#211c25',3);
 const lights=m.data.length/9;
 if(mid)m.quad([-.058,.346,-2.116],[.058,.346,-2.116],[.058,.446,-2.116],[-.058,.446,-2.116],'#e6252a');
 else for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const x=(col-1.5)*.029,y=.35+row*.028;
  m.quad([x-.010,y,-2.115],[x+.010,y,-2.115],[x+.010,y+.020,-2.115],[x-.010,y+.020,-2.115],'#ff3028');
 }
 m.materials.push({begin:lights,end:m.data.length/9,type:4.8});
 // Narrow the complete assemblies, including endplates and decals, consistently at every LOD.
 for(const part of m.parts)if(part.id===1||part.id===2){const scale=part.id===1?.91:.84;for(let i=part.begin;i<part.end;i++){const k=i*9;m.data[k]*=scale;const n=norm([m.data[k+3]/scale,m.data[k+4],m.data[k+5]]);m.data.splice(k+3,3,...n);}}
 if(m.flap)m.parts.push(m.flap);
 // Longer wheelbase (closer to a current open-wheel car): everything behind the cockpit slides back.
 {const st=CAR_GEOM.stretch,z0=CAR_GEOM.stretchFrom,z1=CAR_GEOM.stretchTo,sz=z=>z>=z0?z:z-st*Math.min(1,(z0-z)/(z0-z1));
  for(const mesh of [m,m.glass])for(let i=0;i<mesh.data.length;i+=9)mesh.data[i+2]=sz(mesh.data[i+2]);for(const w of m.wheels)w.z=sz(w.z);}
 m.ao=bakeCarAO(m.data,far?6:mid?8:12);
 m.carPaint=white;return m;
}
