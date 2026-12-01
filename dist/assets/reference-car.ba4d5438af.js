'use strict';
// R01 v87: sculpted body and open-top protective screen. Independent body surfaces; shared wheel component keeps tire scale consistent.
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
 // Front/rear wheel: rounded race slick, large machined rim with Y spokes, disc and centre-lock nut.
 function wheelAssembly(cx,cz,rear){const begin=m.data.length/9,side=Math.sign(cx),w=rear?.49:.38,cy=CAR_GEOM.wheel.y,segs=far?8:Math.max(12,Math.round(56*detail)),h=w*.5;
  if(far){revolve(cx,cy,cz,[[-h*.94,.27],[-h,.43],[h,.43],[h*.94,.27]],'#191e25',3.4,segs);revolve(cx,cy,cz,side>0?[[h*.94,.27],[h*.94,0]]:[[-h*.94,0],[-h*.94,.27]],'#8f99a2',5,6);revolve(cx,cy,cz,side>0?[[-h*.94,0],[-h*.94,.27]]:[[h*.94,.27],[h*.94,0]],'#15181c',3,6);m.wheels.push({begin,end:m.data.length/9,x:cx,z:cz});return;}
  const prof=mid?[[-h*.94,.268],[-h*1.05,.36],[-h,.432],[-h*.6,.47],[h*.6,.47],[h,.432],[h*1.05,.36],[h*.94,.268]]:null;
  revolve(cx,cy,cz,prof||[[-h*.94,.268],[-h*1.04,.33],[-h*1.06,.39],[-h,.432],[-h*.84,.458],[-h*.56,.47],[h*.56,.47],[h*.84,.458],[h,.432],[h*1.06,.39],[h*1.04,.33],[h*.94,.268]],'#191e25',3.4,segs);
  const xo=side*h*.94,inward=-side,F=(x,r0,r1,col,type,n=segs)=>revolve(cx,cy,cz,side>0?[[x,r1],[x,r0]]:[[x,r0],[x,r1]],col,type,n);
  // Inner face stays a plain dark disc; it is only seen at an angle through the suspension.
  revolve(cx,cy,cz,side>0?[[-h*.94,0],[-h*.94,.27]]:[[h*.94,.27],[h*.94,0]],'#15181c',3,Math.max(10,segs>>1));
  F(xo+side*.004,.247,.274,'#c3ccd2',5);
  revolve(cx,cy,cz,[[Math.max(xo,xo+inward*.11),.247],[Math.min(xo,xo+inward*.11),.247]],'#22282e',3,segs);
  F(xo+inward*.11,0,.247,'#0d1014',3,Math.max(10,segs>>1));
  if(detail>=.3){F(xo+inward*.085,.09,.205,'#737c83',4.4,Math.max(12,segs>>1));
   for(let k=0;k<6;k++){const a=k/6*Math.PI*2+(rear?.26:0),P=(r,da,x)=>[cx+x,cy+Math.cos(a+da)*r,cz+Math.sin(a+da)*r],hub=P(.062,0,xo+inward*.022),fork=P(.15,0,xo+inward*.012);
    blade(hub,fork,.022,.012,'#a3adb6');for(const sp of [-1,1])blade(fork,P(.243,sp*.2,xo+inward*.004),.014,.01,'#a3adb6');}
   revolve(cx,cy,cz,[[xo-side*.02,.07],[xo+side*.006,.066],[xo+side*.02,.04],[xo+side*.024,0]],'#9aa4ac',5,12);
   tube([xo+cx+side*.012,cy,cz],[xo+cx+side*.04,cy,cz],.042,'#c9a64a',5,6);}
  else F(xo+inward*.03,.06,.247,'#8f99a2',5,Math.max(8,segs>>1));
  m.wheels.push({begin,end:m.data.length/9,x:cx,z:cz});}
 // Floor with tapered rear edge, splitter and deeper undercut beneath the sidepods.
 roundBox(0,.12,-.1,1.92,.045,3.66,carbon);roundBox(0,.17,-1.62,.66,.12,.83,carbon);
 const shell=body([[-1.8,0,.42,.15,.13],[-1.3,0,.47,.30,.24],[-.6,0,.57,.38,.29],[.05,0,.62,.37,.25],[.65,0,.56,.29,.21],[1.05,0,.44,.235,.14],[1.5,0,.34,.155,.10],[2.12,0,.245,.10,.065],[2.46,0,.225,.075,.045]],white,2.6);
 patch(shell,.06,.18,.43,.97,blue);patch(shell,.32,.44,.43,.97,red);
 {const v0=.695,v1=.852,du=.06;for(const s of [-1,1]){const uc=s>0?0:.5;slot((a,t)=>shell(uc+(s>0?-du+t*2*du:du-t*2*du),s<0?v1-a*(v1-v0):v0+a*(v1-v0)),2,[s,0,0],8,3);}
  const w0=.712,w1=.822,dw=.085;slot((a,t)=>shell(.25-dw+a*2*dw,w1-t*(w1-w0)),3,[0,1,0],6,4);}
 for(const s of [-1,1])part(s<0?3:4,()=>{
  const pod=body([[-1.65,s*.48,.32,.09,.07],[-1.15,s*.55,.365,.19,.115],[-.65,s*.67,.405,.28,.145],[-.05,s*.73,.43,.345,.18],[.32,s*.69,.46,.32,.195],[.60,s*.62,.44,.22,.16]],blue,3.8,40,32);
  patch(pod,.12,.18,.10,.95,red);patch(pod,.29,.32,.15,.96,white);
  // Carbon intake tunnel, its recessed radiator and raised surround.
  surface((u,v)=>{const a=u*Math.PI*2;return[s*.63+(.185-v*.018)*Math.cos(a),.47+(.118-v*.016)*Math.sin(a),.61-v*.20]},32,3,carbon,3);
  ellipsoid([s*.63,.47,.405],[.168,.10,.012],'#06090c',4);
  if(!mid)for(let k=0;k<6;k++)tube([s*.63-.12+k*.048,.405,.414],[s*.63-.12+k*.048,.53,.414],.004,'#3a4148',4,5);
  // Three dimensional louvers following the sloping rear shoulder.
  if(!mid)for(let k=0;k<6;k++){const z=-.47-k*.085;box(s*.70,.582-k*.012,z,.26,.018,.025,carbon);}
  // Main sponsor wraps the flank. Text reads front-to-back on both sides.
  {const v0=.30,v1=.79,du=.068,uc=s>0?0:.5;slot((a,t)=>pod(uc+(s>0?-du+t*2*du:du-t*2*du),s<0?v1-a*(v1-v0):v0+a*(v1-v0)),0,[s,0,0],12,4);}
 });
 // Deep cockpit rim, visible pilot shoulders, belts, helmet, visor and steering wheel.
 ellipsoid([0,.845,-.10],[.32,.09,.48],carbon,3);ellipsoid([0,.85,-.13],[.26,.055,.39],'#06090c',4);
 ellipsoid([0,.865,-.29],[.22,.105,.17],blue);if(!far)for(const s of [-1,1])tube([s*.13,.89,-.37],[s*.09,.87,-.03],.027,red,4);
 // Cockpit interior seen from the helmet: padded dash cowl, steering column and side head pads.
 if(!mid){ellipsoid([0,.80,.24],[.19,.05,.13],'#1b2029',3);tube([0,.80,.30],[0,.885,.16],.018,carbon,3,6);for(const s of [-1,1])ellipsoid([s*.205,.93,-.27],[.05,.075,.15],blue);}
 ellipsoid([0,1.035,-.16],[.139,.16,.16],LIVERY_MARK.helmet);ellipsoid([0,1.053,-.013],[.121,.051,.025],'#202b38',5);tube([-.13,.89,.15],[.13,.89,.15],.025,carbon);
 const cover=body([[-1.62,0,.56,.105,.12],[-1.02,0,.69,.18,.21],[-.67,0,.82,.15,.24],[-.49,0,.87,.075,.23]],white,2.4,32,22);
 // Engine-cover panel split and quarter-turn fasteners follow the curved shell.
 if(detail>=.3){
  const count=detail>=.6?12:5;
  for(const u of [.16,.34])for(let i=0;i<count;i++){
   const a=cover(u,.18+i/count*.62),b=cover(u,.18+(i+1)/count*.62);a[1]+=.004;b[1]+=.004;tube(a,b,.0035,'#26313b',4,5);
  }
  for(const u of [.16,.34])for(const v of [.23,.72]){const p=cover(u,v);p[1]+=.008;fastener(p);}
 }
 for(const s of [-1,1]){const v0=.17,v1=.72,du=.05,uc=s>0?0:.5;slot((a,t)=>cover(uc+(s>0?-du+t*2*du:du-t*2*du),s<0?v1-a*(v1-v0):v0+a*(v1-v0)),1,[s,0,0],10,3);}
 {const z0=-.70,z1=-1.98,top=z=>1.37-.23*(z-z0)/(z1-z0),bottom=z=>z>-1.6?cover(.25,(z+1.62)/1.13)[1]-.03:.6,th=.011,n=Math.max(6,Math.round(16*detail));
  for(const s of [-1,1])surface((u,v)=>{const z=z0+(z1-z0)*u;return [s*th,bottom(z)+(top(z)-bottom(z))*v,z];},n,2,white,2);
  surface((u,v)=>{const z=z0+(z1-z0)*u,a=(v-.5)*Math.PI;return [Math.sin(a)*th,top(z)+Math.cos(a)*.006,z];},n,3,white,2);
  surface((u,v)=>{const a=(v-.5)*Math.PI,y=bottom(z1)+(top(z1)-bottom(z1))*u;return [Math.sin(a)*th,y,z1-Math.cos(a)*.006];},4,3,carbon,3);
  for(const s of [-1,1]){slot((a,t)=>[s*th,.97+t*.25,s<0?-1.04-a*.44:-1.48+a*.44],3,[s,0,0],4,2,.004);slot((a,t)=>[s*th,1.0+t*.075,s<0?-1.56-a*.34:-1.90+a*.34],4,[s,0,0],4,1,.004);}}
 for(const s of [-1,1]){tube([s*.17,.90,-.53],[s*.12,1.34,-.58],.045,carbon);tube([s*.12,1.34,-.58],[0,1.43,-.59],.046,blue,2);}
 box(0,1.43,-.59,.18,.04,.12,carbon);ellipsoid([0,1.14,-.57],[.067,.07,.03],'#05080b',4);
 // Open-top wraparound screen. The driver remains visible through a separate glass mesh.
 function screenPoint(u,v){const a=(u-.5)*Math.PI*1.18;return[(.355+.035*v)*Math.sin(a),.79+.31*v+.025*Math.cos(a),-.20+(.81-.28*v)*Math.cos(a)];}
 surface(screenPoint,36,6,'#b6cbd4',5,m.glass);
 const frameSteps=far?4:Math.max(8,Math.round(24*detail));
 for(let i=0;i<frameSteps;i++){
  tube(screenPoint(i/frameSteps,0),screenPoint((i+1)/frameSteps,0),.018,carbon,3,6);
  tube(screenPoint(i/frameSteps,1),screenPoint((i+1)/frameSteps,1),.025,carbon,3,6);
 }
 // Central support and short rear braces support the upper rim without enclosing the cockpit.
 tube(screenPoint(.5,0),screenPoint(.5,1),.024,carbon,3,8);
 for(const u of [0,1])tube(screenPoint(u,0),screenPoint(u,1),.027,carbon,3,6);
 // Sculpted engine spine and seams read clearly from the chase camera.
 if(!mid)for(const side of [-1,1]){
  tube([side*.14,.79,-.77],[side*.10,.655,-1.34],.006,'#39434b',4,5);
  tube([side*.40,.255,-1.18],[side*.85,.255,.18],.012,carbon,3,5);
 }
 // Mirrors, control arms, pushrods and visible rod-end fasteners.
 for(const s of [-1,1]){tube([s*.28,.76,.36],[s*.53,.91,.44],.021,carbon);ellipsoid([s*.57,.92,.44],[.125,.058,.066],red);box(s*.57,.887,.392,.19,.066,.004,'#a9b8c3',5);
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
 function wing(z,y,span,chord,col){surface(wingP(z,y,span,chord),24,24,col);}
 // Small cascade element: plain cambered airfoil, no sweep or tip curl (those belong to the full-span wings).
 function winglet(cx,z,y,span,chord,col){surface((u,v)=>{const a=v*Math.PI*2,t=(1+Math.cos(a))*.5,th=.016*Math.sin(a)*Math.sqrt(Math.max(0,t));return [cx+(u*2-1)*span,y+.018*Math.sin(t*Math.PI)+th,z+chord*(t-.5)];},6,12,col);}
 part(1,()=>{wing(2.19,.18,1.23,.56,white);wing(2.03,.28,1.13,.27,blue);wing(1.92,.34,1.04,.17,red);for(const s of [-1,1]){if(mid){box(s*1.25,.12,2.26,.028,.23,.72,carbon);box(s*1.25,.345,2.26,.042,.027,.72,red,2);}else{plate(s*1.25,.028,[[2.62,.12],[2.62,.27],[2.45,.37],[2.06,.41],[1.9,.36],[1.9,.12]],carbon);for(let i=0;i<4;i++){const P=[[2.62,.27],[2.45,.37],[2.06,.41],[1.9,.36]];tube([s*1.25,P[i][1]+.004,P[i][0]],[s*1.25,P[Math.min(3,i+1)][1]+.004,P[Math.min(3,i+1)][0]],.017,red,2,6);}winglet(s*1.04,2.02,.43,.15,.15,blue);winglet(s*1.04,1.93,.5,.12,.11,red);}tube([s*.12,.29,2.1],[s*.20,.19,2.19],.022,carbon);slot((a,t)=>[s*1.264,.18+t*.125,s<0?2.55-a*.58:1.97+a*.58],2,[s,0,0],2,1,.005);}});
 part(2,()=>{for(const s of [-1,1]){tube([s*.29,.34,-1.7],[s*.35,1.12,-2.0],.035,carbon);if(mid)box(s*1.13,1.03,-2.04,.035,.33,.63,blue,2);else plate(s*1.13,.035,[[-1.725,1.0],[-1.725,1.24],[-1.86,1.36],[-2.355,1.36],[-2.355,.98]],blue,2);slot((a,t)=>[s*1.1475,1.07+t*.135,s<0?-1.75-a*.6:-2.35+a*.6],1,[s,0,0],2,1,.005);}wing(-2.10,1.13,1.12,.46,blue);if(!far)wing(-2.06,.66,.40,.2,carbon);{const W=wingP(-2.10,1.13,1.12,.46);slot((a,t)=>W(.5+(a-.5)*.76,.40-t*.30),0,[0,1,0],12,3,.005);}const flapBegin=m.data.length/9;wing(-1.93,1.32,1.10,.24,red);if(!mid)box(0,1.333,-2.052,2.2,.03,.007,carbon);m.flap={begin:flapBegin,end:m.data.length/9,id:2.2};
});
 // Gearbox, exhaust bores, undertray channels and rear light.
 body([[-2.02,0,.30,.23,.14],[-1.69,0,.34,.28,.17],[-1.42,0,.34,.20,.13]],'#293440',3,24,10);
 if(!far)for(const s of [-1,1]){tube([s*.2,.42,-1.47],[s*.28,.45,-1.97],.049,metal,5);tube([s*.28,.45,-1.98],[s*.28,.45,-2.002],.039,'#070a0d',4);}
 // Rising diffuser roof and tapered fences create visible shadowed rear channels.
 surface((u,v)=>[(u*2-1)*(.70+.10*v),.135+.11*v*v,-1.48-.72*v],12,8,carbon,3);
 for(const xx of [-.64,-.32,0,.32,.64]){
  if(!far)surface((u,v)=>[xx*(1+.1*v),.065+u*(.07+.11*v*v),-1.48-.72*v],2,8,carbon,3);
  if(detail>=.3)tube([xx,.065,-2.20],[xx*1.1,.245,-2.20],.005,'#293440',3,5);
 }
 if(detail>=.3){
  // Bolted transmission cover and heat shielding around the exhaust outlets.
  for(const side of [-1,1]){
   box(side*.19,.27,-2.025,.045,.13,.018,'#46515c',5);
   for(const y of [.30,.37])fastener([side*.19,y,-2.04],[0,0,-1],.010);
   tube([side*.28,.45,-1.987],[side*.28,.45,-2.018],.052,'#667581',5,12);
   tube([side*.28,.45,-2.019],[side*.28,.45,-2.023],.038,'#070a0d',4,12);
  }
 }

 box(0,.36,-2.04,.11,.055,.025,'#ff3028',4.8);
 // Narrow the complete assemblies, including endplates and decals, consistently at every LOD.
 for(const part of m.parts)if(part.id===1||part.id===2){const scale=part.id===1?.84:.80;for(let i=part.begin;i<part.end;i++){const k=i*9;m.data[k]*=scale;const n=norm([m.data[k+3]/scale,m.data[k+4],m.data[k+5]]);m.data.splice(k+3,3,...n);}}
 if(m.flap)m.parts.push(m.flap);
 // Longer wheelbase (closer to a current open-wheel car): everything behind the cockpit slides back.
 {const st=CAR_GEOM.stretch,z0=CAR_GEOM.stretchFrom,z1=CAR_GEOM.stretchTo,sz=z=>z>=z0?z:z-st*Math.min(1,(z0-z)/(z0-z1));
  for(const mesh of [m,m.glass])for(let i=0;i<mesh.data.length;i+=9)mesh.data[i+2]=sz(mesh.data[i+2]);for(const w of m.wheels)w.z=sz(w.z);}
 m.ao=bakeCarAO(m.data,far?6:mid?8:12);
 m.carPaint=white;return m;
}
