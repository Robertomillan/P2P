'use strict';
// Small WebGL racing renderer. Coordinates are metres; the oval is a closed 3.2 km stadium.
const Oval3D=(()=>{
 let trackId='indianapolis',TOTAL=3200;
 function setTrack(id){trackId=OvalTracks.definitions[id]?id:'indianapolis';TOTAL=OvalTracks.definitions[trackId].length;OvalTracks.setTrack(trackId);}
 const {point,trackPoint,bank,curvature,startLine}=OvalTracks;
 // Time of day and weather: one lighting rig shared by track, cars, sky and fog.
 const ATMOS={
  day:{light:[-.5,.85,.35],lightColor:[1,1,1],ambient:.38,envLow:[.12,.16,.19],envHigh:[.47,.65,.84],fog:[.56,.70,.86],fogRange:[420,1150],skyLow:[.62,.76,.92],skyHigh:[.13,.32,.72],cloud:[.94,.96,1],stars:0,overcast:0,grade:[1.06,1.1,1.02],exposure:1,bloom:.3},
  dusk:{light:[-.85,.34,.25],lightColor:[1.2,.86,.6],ambient:.31,envLow:[.2,.13,.12],envHigh:[.86,.6,.46],fog:[.84,.6,.46],fogRange:[380,1100],skyLow:[1,.6,.36],skyHigh:[.16,.2,.46],cloud:[1,.74,.58],stars:0,overcast:0,grade:[1.08,1.12,1.02],exposure:1.12,bloom:.45},
  night:{light:[.12,1,.22],lightColor:[.92,.96,1.08],ambient:.27,envLow:[.03,.04,.07],envHigh:[.13,.17,.27],fog:[.03,.045,.08],fogRange:[240,900],skyLow:[.05,.08,.16],skyHigh:[.005,.01,.035],cloud:[.09,.1,.15],stars:.9,overcast:0,grade:[1.1,1.06,1.06],exposure:.98,bloom:.7}
 };
 let atmoName='day',rain=false;
 function atmosphere(){let a=ATMOS[atmoName]||ATMOS.day;if(trackId==='portazur'&&atmoName==='day')a={...a,lightColor:[1.05,1.01,.93],skyHigh:[.12,.32,.55],skyLow:[.69,.78,.84],fog:[.64,.73,.79],grade:[1.04,.95,1.02]};if(!rain)return a;const night=atmoName==='night',grey=(c,k,g=.52)=>c.map(v=>v*(1-k)+g*k);
  return {...a,lightColor:a.lightColor.map(v=>v*.7),ambient:a.ambient+.05,envHigh:grey(a.envHigh,.5,night?.12:.55),fogRange:[a.fogRange[0]*.4,a.fogRange[1]*.55],fog:night?a.fog:grey(a.fog,.6),skyLow:night?a.skyLow:grey(a.skyLow,.65),skyHigh:night?a.skyHigh:grey(a.skyHigh,.6,.4),cloud:night?[.12,.13,.16]:[.6,.63,.68],overcast:.55,stars:0,exposure:(a.exposure||1)*1.08,grade:[a.grade[0]*.97,a.grade[1]*.8,a.grade[2]]};}
 function projectedCarShadow(d,lane,yaw){
  const p=point(d,lane*14),sun=atmosphere().light,h=.7,sy=Math.max(.25,sun[1]);
  const along=-(sun[0]*p[3]+sun[2]*p[4])*h/sy,across=(-sun[0]*p[4]+sun[2]*p[3])*h/sy;
  const cs=Math.cos(yaw),sn=Math.sin(yaw);
  return {x:across*cs-along*sn,z:across*sn+along*cs,opacity:rain?.07:atmoName==='night'?.10:.24};
 }
 function setAtmosphere(time,wet){atmoName=ATMOS[time]?time:'day';rain=!!wet;}
 const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 function look(eye,target,up=[0,1,0]){const z=norm(sub(eye,target)),xx=norm(cross(z,up)),y=cross(xx,z);return new Float32Array([xx[0],y[0],z[0],0,xx[1],y[1],z[1],0,xx[2],y[2],z[2],0,-dot(xx,eye),-dot(y,eye),-dot(z,eye),1]);}
 function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),n=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*n,-1,0,0,2*far*near*n,0]);}
 const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 function color(c){if(Array.isArray(c))return c;return [parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];}
 class Mesh {
  constructor(){this.data=[];}
  tri(a,b,c,col){const n=norm(cross(sub(c,a),sub(b,a))),rgb=color(col);for(const p of [a,b,c])this.data.push(...p,...n,...rgb);}
  quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}
  box(x,y,z,w,h,l,col){const a=[x-w/2,y,z-l/2],b=[x+w/2,y,z-l/2],c=[x+w/2,y+h,z-l/2],d=[x-w/2,y+h,z-l/2],e=[x-w/2,y,z+l/2],f=[x+w/2,y,z+l/2],g=[x+w/2,y+h,z+l/2],hh=[x-w/2,y+h,z+l/2];this.quad(d,c,g,hh,col);this.quad(a,d,hh,e,col);this.quad(b,f,g,c,col);this.quad(e,hh,g,f,col);this.quad(a,b,c,d,col);this.quad(a,e,f,b,col);}
  wedge(z1,z2,w1,w2,y1,y2,col){const a=[-w1,y1,z1],b=[w1,y1,z1],c=[w2,y2,z2],d=[-w2,y2,z2];this.quad(a,b,c,d,col);this.quad([-w1,.25,z1],a,d,[-w2,.25,z2],col);this.quad(b,[w1,.25,z1],[w2,.25,z2],c,col);}
  wheel(x,z){const radius=.47,cy=.5,width=.39,black='#15151c';for(let n=0;n<12;n++){const a=n/12*Math.PI*2,b=(n+1)/12*Math.PI*2;const p=[x-width/2,cy+Math.cos(a)*radius,z+Math.sin(a)*radius],q=[x+width/2,p[1],p[2]],r=[x+width/2,cy+Math.cos(b)*radius,z+Math.sin(b)*radius],s=[x-width/2,r[1],r[2]];this.quad(p,q,r,s,n%3?'#171923':'#262934');for(const side of [-1,1]){const sx=x+side*width/2;this.tri([sx,cy,z],[sx,p[1],p[2]],[sx,r[1],r[2]],black);const rr=.19;this.tri([sx+side*.002,cy,z],[sx+side*.002,cy+Math.cos(a)*rr,z+Math.sin(a)*rr],[sx+side*.002,cy+Math.cos(b)*rr,z+Math.sin(b)*rr],'#9da7b3');}}}
 }
 const CARG=typeof CAR_GEOM!=='undefined'?CAR_GEOM:{stretch:0,wheel:{x:1.08,y:.49,zF:1.42,zR:-1.34},head:{c:[0,1.04,-.16],r:.23},mirror:{x0:.475,x1:.665,y0:.887,y1:.953,z:.39},flapHinge:[1.32,-1.81],marks:{sec:'#01fe02',acc:'#fe02fd',helmet:'#02fdfe',base:'#03fc04'}};
 function makeCar(body,detail=1,layout=null){const mesh=!window.referenceStudio&&typeof buildReferenceCar==='function'?buildReferenceCar(Mesh,body,detail,layout):buildIndyCar(Mesh,body,detail,layout);mesh.carPaint=body;return mesh;}
 function drivingCamera(mode){
  return mode==='sky'?{back:27,height:19}:mode==='cockpit'?{back:.14,height:1.08}:
   mode==='close'?{back:6.15,height:1.92}:{back:8.6,height:3.9};
 }
 function closeCameraFrame(d,lateral,speed,boostFov){
  const player=point(d,lateral);
  const speedBlend=Math.min(1,Math.max(0,(speed-85)/235));
  const lookAhead=24+26*speedBlend;
  const ahead=point(d+lookAhead,lateral);
  const dx=ahead[0]-player[0],dz=ahead[2]-player[2];
  const turn=Math.atan2(dx*player[4]-dz*player[3],dx*player[3]+dz*player[4]);
  // Keep the nose and the next apex in view through tight direction changes.
  const heading=Math.atan2(player[3],player[4])+Math.max(-.105,Math.min(.105,turn));
  const {back,height}=drivingCamera('close');
  const behind=point(d-back,lateral);
  const eye=[player[0]-player[3]*back,Math.max(player[1]-back*(player[6]||0),behind[1])+height,player[2]-player[4]*back];
  const reach=lookAhead+back,focusHeight=point(d+lookAhead*.56,lateral)[1]+1.05;
  const aim=[eye[0]+Math.sin(heading)*reach,focusHeight,eye[2]+Math.cos(heading)*reach];
  const fov=63+8*speedBlend**2*(3-2*speedBlend)+Math.max(0,Math.min(3,boostFov*.35));
  return {eye,aim,fov};
 }
 // Speed feel: the chase camera opens up, the edges blur and the wind rises with speed (km/h).
 function speedFeel(v){const s=Math.min(1,Math.max(0,(v-60)/270)),e=s*s*(3-2*s);return {fov:9*e,blur:.55*e,wind:Math.min(1,Math.max(0,v/340))**2};}
 // Bounded road-node exposure. Distance sampling makes deposition independent of FPS.
 function createRoadRubber(length,widthAt=()=>18){
  const rows=Math.ceil(length/8),step=length/rows,values=new Float32Array(rows*19),dirty=new Set(),last=new Map();
  const wrap=d=>((d%length)+length)%length;
  function reset(){values.fill(0);last.clear();for(let r=0;r<rows;r++)dirty.add(r);}
  function visit(key,d,lateral,speed,eligible=true){
   const old=last.get(key);last.set(key,{d,lateral});
   if(!eligible||speed<35||!old){last.delete(key);if(eligible&&speed>=35)last.set(key,{d,lateral});return;}
   const travel=d-old.d;if(travel<=0||travel>80)return;
   const count=Math.ceil(travel/2),amount=travel/count*.00025;
   for(let n=0;n<count;n++){
    const t=(n+.5)/count,sd=wrap(old.d+travel*t),sl=old.lateral+(lateral-old.lateral)*t,w=widthAt(sd);
    if(Math.abs(sl)>w-1.2)continue;
    const row=sd/step,r=Math.floor(row),f=row-r;
    for(const [rr,weight] of [[r,1-f],[(r+1)%rows,f]]){
     let changed=false;
     for(let j=0;j<19;j++){const side=-w+j*w/9,delta=(side-sl)/2.2;if(Math.abs(delta)>2.5)continue;
      const idx=rr*19+j,add=amount*weight*Math.exp(-delta*delta);
      const next=Math.min(.22,values[idx]+add);if(next>values[idx]){values[idx]=next;changed=true;}}
     if(changed){dirty.add(rr);dirty.add((rr+rows-1)%rows);}
    }
   }
  }
  function sample(d,j){const row=wrap(d)/step,r=Math.floor(row),f=row-r;return values[r*19+j]*(1-f)+values[((r+1)%rows)*19+j]*f;}
  return {values,dirty,visit,sample,reset,rows,step};
 }
 function shadeRubberPatch(patch,roadRubber){
    const corners=[0,1,2,0,2,3];
    for(let j=0;j<18;j++)for(let v=0;v<6;v++){
     const corner=corners[v],sd=corner<2?patch.d:patch.dd,side=j+(corner===1||corner===2?1:0),shade=1-roadRubber.sample(sd,side),offset=(j*6+v)*9+6;
     for(let k=0;k<3;k++)patch.data[offset+k]=patch.base[offset+k]*shade;
    }
 }
 let rubberEpoch=0;
 function resetRoadRubber(){rubberEpoch++;}
 // The oval uses a shallow strip on the apron; the street circuit uses raised apex kerbs.
 const TRACK_KERBS={
  neon:{inner:14.7,width:1.5,peak:.078,stripe:2,curvature:.0032,paint:['#e6dfcf','#b23d37']},
  indianapolis:{inner:14.45,width:.9,peak:.029,stripe:4,curvature:.0028,paint:['#c6ad66','#82827b']}
 };
 // Demais ovais: mesmo perfil raso de Indianapolis; limiar menor para Talladega (curvatura max .0029).
 for(const id of ['daytona','milwaukee','pocono','talladega','bristol','phoenix','darlington','gateway','michigan'])
  TRACK_KERBS[id]={...TRACK_KERBS.indianapolis,curvature:.0025};
 function kerbSide(raw,pit){
  const k=curvature(raw-startLine()),side=Math.sign(k);
  if(Math.abs(k)<TRACK_KERBS[trackId].curvature||
     (side<0&&raw+8>pit.paveStart&&raw<pit.paveEnd))return 0;
  return side;
 }
 function kerbHeight(t,peak){
  return t<.32?.018+(peak-.018)*t/.32:peak+(.028-peak)*(t-.32)/.68;
 }
 // The detail pass already fades to zero at 180 m of camera depth.
 // Keep contiguous ranges in one buffer and reject batches wholly beyond that fade or outside the frustum.
 function detailBatches(data){
  const batches=[],stride=9,group=192*3;
  for(let begin=0,n=data.length/stride;begin<n;begin+=group){
   const end=Math.min(n,begin+group),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(let v=begin;v<end;v++)for(let axis=0;axis<3;axis++){
    const value=data[v*stride+axis];
    min[axis]=Math.min(min[axis],value);max[axis]=Math.max(max[axis],value);
   }
   batches.push({begin,end,center:min.map((v,i)=>(v+max[i])*.5),
    radius:Math.hypot(max[0]-min[0],max[1]-min[1],max[2]-min[2])*.5+.25});
  }
  return batches;
 }
 function visibleDetails(batches,view,projection){
  const sx=Math.abs(projection[0]),sy=Math.abs(projection[5]),rx=Math.hypot(sx,1),ry=Math.hypot(sy,1),ranges=[];
  for(const {begin,end,center,radius} of batches){
   const [x,y,z]=center;
   const depth=-(view[2]*x+view[6]*y+view[10]*z+view[14]);
   if(depth+radius<0||depth-radius>=180)continue;
   const viewX=view[0]*x+view[4]*y+view[8]*z+view[12],viewY=view[1]*x+view[5]*y+view[9]*z+view[13];
   if(Math.abs(viewX)*sx-depth>rx*radius||Math.abs(viewY)*sy-depth>ry*radius)continue;
   const previous=ranges.at(-1);
   if(previous&&previous.end===begin)previous.end=end;else ranges.push({begin,end});
  }
  return ranges;
 }
 function buildTrack(){
  const urban=!!OvalTracks.definitions[trackId].urban,road=OvalTracks.definitions[trackId].kind==='road',pit=OvalTracks.pit(trackId),arch=OvalTracks.architecture(trackId),tight=!!OvalTracks.definitions[trackId].half;
  const groundMaterial=urban?1.25:(trackId==='phoenix'?1.7:1.6);
  const scenery=OvalTracks.scenery(trackId),night=atmoName==='night',poleSpacing=TOTAL/Math.ceil(TOTAL/80);
  const refined=true,coastal=trackId==='daytona',sun=atmosphere().light;let m=new Mesh();const base=m,fine=new Mesh(),structureShadows=new Mesh(),crowd=['#e2d64c','#d33c2a','#eeeee2','#2155b8','#226649','#ee912c'];
  // Track footprint: centre and radius drive the ground, the mowed stripes and the horizon ring.
  const bounds=(()=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let d=0;d<TOTAL;d+=16){const p=trackPoint(d,0);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2]);}const cx=(x0+x1)/2,cz=(z0+z1)/2;let r=0;for(let d=0;d<TOTAL;d+=16){const p=trackPoint(d,0);r=Math.max(r,Math.hypot(p[0]-cx,p[2]-cz));}return {cx,cz,r:r+80};})();
  {const G=bounds.r+3200,{cx,cz}=bounds;m.quad([cx-G,-.12,cz-G],[cx+G,-.12,cz-G],[cx+G,-.12,cz+G],[cx-G,-.12,cz+G],arch.ground);if(groundMaterial)(m.materials??=[]).push({begin:0,end:m.data.length/9,type:groundMaterial});}
  const wallPeriod=arch.wallColors.reduce((s,[n])=>s+n,0),wallColor=d=>{let t=((d%wallPeriod)+wallPeriod)%wallPeriod;for(const [n,c] of arch.wallColors){if(t<n)return c;t-=n;}return arch.wallColors[0][1];};
  function band(d,dd,l1,l2,h,c,material=0,pointAt=trackPoint){
   const begin=m.data.length/9,a=pointAt(d,l1),b=pointAt(d,l2),cc=pointAt(dd,l2),e=pointAt(dd,l1);
   m.quad([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],[cc[0],cc[1]+h,cc[2]],[e[0],e[1]+h,e[2]],c);
   if(material)m.materials.push({begin,end:m.data.length/9,type:material});
  }
  // Stadium structures start at the road edge; their terraces have their own rise.
  const banked=OvalTracks.definitions[trackId].banked;
  function standPoint(d,lateral){
   const p=trackPoint(d,lateral);
   if(banked&&lateral>18.25)p[1]=trackPoint(d,18.25)[1];
   return p;
  }
  const standBand=(d,dd,l1,l2,h,col)=>band(d,dd,l1,l2,h,col,0,standPoint);
  const kerbs=TRACK_KERBS[trackId];
  // Espacamento dos postes e placas de frenagem proprios de Neon e Indianapolis.
  const dressed=trackId==='neon'||trackId==='indianapolis';
  // Rendered geometry and suspension sampling use the same cross-section.
  const kerb=(d,dd,inner,outer,c,peak=.058)=>{
   const begin=m.data.length/9,mid=inner+(outer-inner)*.32,profile=[[inner,kerbHeight(0,peak)],[mid,peak],[outer,kerbHeight(1,peak)]];
   for(let j=0;j<2;j++){
    const [l,h]=profile[j],[r,k]=profile[j+1],a=trackPoint(d,l),b=trackPoint(d,r),cc=trackPoint(dd,r),e=trackPoint(dd,l);
    const q=[[a[0],a[1]+h,a[2]],[b[0],b[1]+k,b[2]],[cc[0],cc[1]+k,cc[2]],[e[0],e[1]+h,e[2]]];
    if(outer<inner)q.reverse();m.quad(...q,c);
   }
   m.materials.push({begin,end:m.data.length/9,type:.48});
  };
  // Static signs and scenery share the track buffer: no extra per-frame draws.
  const glyphs={M:['10001','11011','10101','10101','10001','10001','10001'],W:['10001','10001','10001','10101','10101','11011','10001'],U:['10001','10001','10001','10001','10001','10001','01110'],K:['10001','10010','10100','11000','10100','10010','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],I:['111','010','010','010','010','010','111'],N:['10001','11001','11001','10101','10011','10011','10001'],P:['11110','10001','10001','11110','10000','10000','10000'],C:['01111','10000','10000','10000','10000','10000','01111'],O:['01110','10001','10001','10001','10001','10001','01110'],L:['10000','10000','10000','10000','10000','10000','11111'],S:['01111','10000','10000','01110','00001','00001','11110'],Y:['10001','10001','01010','00100','00100','00100','00100'],T:['11111','00100','00100','00100','00100','00100','00100'],B:['11110','10001','10001','11110','10001','10001','11110'],X:['10001','10001','01010','00100','01010','10001','10001']};
  Object.assign(glyphs,{R:['11110','10001','10001','11110','10100','10010','10001'],G:['01111','10000','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],F:['11111','10000','10000','11110','10000','10000','10000'],V:['10001','10001','10001','10001','10001','01010','00100'],
   0:['01110','10001','10011','10101','11001','10001','01110'],1:['00100','01100','00100','00100','00100','00100','01110'],2:['01110','10001','00001','00010','00100','01000','11111'],3:['11110','00001','00001','01110','00001','00001','11110'],9:['01110','10001','10001','01111','00001','00010','01100'],J:['00111','00010','00010','00010','10010','10010','01100'],Q:['01110','10001','10001','10001','10101','10010','01101'],Z:['11111','00001','00010','00100','01000','10000','11111'],4:['00010','00110','01010','10010','11111','00010','00010'],5:['11111','10000','11110','00001','00001','10001','01110'],6:['00110','01000','10000','11110','10001','10001','01110'],7:['11111','00001','00010','00100','01000','01000','01000'],8:['01110','10001','10001','01110','10001','10001','01110']});
  // Fixed-sun projection onto the same ground used by cars, generated once per track.
  function structureShadow(d,lateral,y,width,height){if(refined&&(rain||atmoName==='night'))return;const origin=trackPoint(d,lateral),count=Math.max(2,Math.ceil(width));
   function project(l,h){const top=origin[1]+y+h,along=refined?-(sun[0]*origin[3]+sun[2]*origin[4])/sun[1]:(.5*origin[3]-.35*origin[4])/.85,across=refined?(-sun[0]*origin[4]+sun[2]*origin[3])/sun[1]:(.5*origin[4]+.35*origin[3])/.85;let drop=Math.max(0,top-trackPoint(d,l)[1]),p;for(let k=0;k<4;k++){p=trackPoint(d+along*drop,l+across*drop);drop=Math.max(0,top-p[1]);}const pd=((d+along*drop)%TOTAL+TOTAL)%TOTAL,pl=l+across*drop;if(pl>18||pl<(pd>=pit.paveStart&&pd<=pit.paveEnd?-35:-18))return null;p=trackPoint(pd,pl);return [p[0],p[1]+.065,p[2]];}
   function vertex(p,alpha){structureShadows.data.push(...p,0,1,0,alpha,0,0);}
   for(let i=0;i<count;i++)for(let row=0;row<2;row++){
    const l=lateral-width/2+i*width/count,r=l+width/count,h=row*height/2,hh=(row+1)*height/2;
    const a=project(l,h),b=project(r,h),c=project(r,hh),e=project(l,hh);
    if(!a||!b||!c||!e)continue;const al=i===0?0:1,ar=i===count-1?0:1,low=row===0?0:.25,high=row===0?.25:0;
    vertex(a,al*low);vertex(b,ar*low);vertex(c,ar*high);vertex(a,al*low);vertex(c,ar*high);vertex(e,al*high);
   }
  }
  function sign(label,d,lateral,y,width,col){const p=trackPoint(d,lateral),unit=width/(label.length*6),height=unit*7;structureShadow(d,lateral,y-.5,width+1,height+1);
   const vertex=(x,h,offset=0)=>[p[0]+p[4]*x-p[3]*offset,p[1]+y+h,p[2]-p[3]*x-p[4]*offset];
   m.quad(vertex(-width/2-.5,-.5),vertex(width/2+.5,-.5),vertex(width/2+.5,height+.5),vertex(-width/2-.5,height+.5),col);
   for(let n=0;n<label.length;n++){const glyph=glyphs[label[n]];if(!glyph)continue;for(let row=0;row<7;row++)for(let k=0;k<glyph[row].length;k++)if(glyph[row][k]==='1'){const x=-width/2+(n*6+k)*unit,h=(6-row)*unit;m.quad(vertex(x,h,.025),vertex(x+unit*.88,h,.025),vertex(x+unit*.88,h+unit*.88,.025),vertex(x,h+unit*.88,.025),'#f6f1dd');}}
  }
  function alignedBox(d,lateral,y,w,h,len,col){const p=trackPoint(d,lateral),begin=m.data.length;m.box(0,y,0,w,h,len,col);for(let i=begin;i<m.data.length;i+=9){const xx=m.data[i],zz=m.data[i+2],nx=m.data[i+3],nz=m.data[i+5];m.data[i]=p[0]+p[4]*xx+p[3]*zz;m.data[i+2]=p[2]-p[3]*xx+p[4]*zz;m.data[i+3]=p[4]*nx+p[3]*nz;m.data[i+5]=-p[3]*nx+p[4]*nz;}}
  // Pavement shading is baked into one opaque mesh at track load, not generated each frame.
  // Vertex colours carry circuit-scale variation, while the shader adds surface grain.
  const tint=(hex,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
  const surfaceRGB=color(arch.surface||(coastal?'#737777':'#666c70')).map(c=>c*(trackId==='bristol'?.81:1));
  function pavementRow(d){
   const phase=2*Math.PI*d/TOTAL,s=phase*(urban?7:5)+.85*Math.sin(phase*3);
   const signed=curvature(d-startLine()),bend=Math.min(1,Math.abs(signed)*310);
   const groove=road?Math.sign(signed)*Math.min(6.4,Math.abs(signed)*1800):-3.2+Math.sin(phase*2)*1.5;
   // The two swept tyre paths widen into a polished groove on banked ovals.
   const spread=urban?2.5:road?3.0:3.8+Math.abs(bank(d-startLine()))*2;
   const resurfaced=Math.max(0,Math.min(1,(.5+.5*Math.sin(s)-.72)*8));
   const joint=(urban?-1:3)+.65*Math.sin(phase*2);
   const width=OvalTracks.surfaceWidth(d),row=[];
   // Match the pool of light to the actual floodlight spacing, closing at the lap seam.
   const light=night?(.17+.25*(.5+.5*Math.cos(2*Math.PI*(d/poleSpacing-.30)))**1.65):0;
   for(let j=0;j<19;j++){
    const l=width*(j-9)/9,off=l-groove,polish=Math.exp(-off*off/(spread*spread));
    const tyres=Math.exp(-(((Math.abs(off)-1.08)/1.15)**2));
    const rubber=polish*(.051+.116*bend)+tyres*(.024+.064*bend);
    const wear=.012*Math.sin(phase*17+l*.34)+.007*Math.sin(phase*47-l*.68);
    const strip=Math.max(0,Math.min(1,(l-joint)*.8+.5));
    const shoulders=Math.abs(j-9)/9,edge=.063*shoulders**8+resurfaced*strip*(urban?.1:.072);
    const dust=shoulders**2*(1-polish)*scenery.dust;
    const lightAcross=light*(.72+.28*l/width);
    const rgb=surfaceRGB.map((value,i)=>value*(1-rubber-edge+wear+lightAcross)+dust*[.57,.47,.34][i]);
    const p=trackPoint(d,l);
    row.push({position:[p[0],p[1]+.005,p[2]],rgb});
   }
   return row;
  }
  let lastPavementRow=pavementRow(0);
  function pavement(d,dd){
   const begin=m.data.length/9,next=pavementRow(dd);
   for(let lane=0;lane<18;lane++){
    const corners=[lastPavementRow[lane],lastPavementRow[lane+1],next[lane+1],next[lane]];
    for(const tri of [[0,1,2],[0,2,3]]){
     const [a,b,c]=tri.map(i=>corners[i].position),n=norm(cross(sub(c,a),sub(b,a)));
     for(const i of tri)m.data.push(...corners[i].position,...n,...corners[i].rgb);
    }
   }
   lastPavementRow=next;
   m.materials.push({begin,end:m.data.length/9,type:trackId==='bristol'?1.29:coastal?1.2:1.1});
   const data=new Float32Array(m.data.slice(begin*9));
   (m.pavement??=[]).push({begin,d,dd,base:data,data:new Float32Array(data)});
  }
  for(let d=0;d<TOTAL;d+=8){const dd=Math.min(TOTAL,d+8);if(refined)pavement(d,dd);else band(d,dd,-18,18,.005,arch.surface||'#697075',1);if(!urban){const line=tight?OvalTracks.boundary(d)-.6:14;band(d,dd,-line-.2,-line,.03,road?'#e8e8db':'#ecda46',.12);band(d,dd,line,line+.2,.03,'#e8e8db',.12);}
   if(!road&&d%32<16){band(d,dd,-4.7,-4.58,.02,'#b5b6af',.12);band(d,dd,4.58,4.7,.02,'#b5b6af',.12);}
   // Repairs and accumulated rubber follow the track, rather than the screen.
   m=fine;if(d%OvalTracks.surfaceProfile().spacing===0){const edge=OvalTracks.surfaceWidth(d)-.2;band(d,Math.min(TOTAL,d+.12),-edge,edge,.019,'#43494b');}for(const l of (urban||tight?[-5,1,5]:[-9,1,10]))band(d,dd,l,l+.055,.018,'#53595d');m=base;
   const turn=Math.abs(curvature(d-startLine()))>.001;
   if(kerbs){
    const side=kerbSide(d,pit);
    if(side)for(let sd=d;sd<dd;sd+=kerbs.stripe){
     const paint=kerbs.paint[Math.floor(sd/kerbs.stripe)%2];
     kerb(sd,Math.min(sd+kerbs.stripe,dd),side*kerbs.inner,side*(kerbs.inner+kerbs.width),paint,kerbs.peak);
    }
   }
   if(road&&!urban){
    const edge=OvalTracks.boundary(d),nextEdge=OvalTracks.boundary(dd);
    for(const side of [-1,1]){
     if(side===-1&&d>=pit.paveStart&&d<pit.paveEnd)continue;
     // Asphalt runoff and a gravel margin, beneath visible red/white kerbs.
     if(edge>18.1){const a=trackPoint(d,side*18),b=trackPoint(dd,side*18),c=trackPoint(dd,side*(nextEdge-.4)),e=trackPoint(d,side*(edge-.4));const gravelBegin=m.data.length/9;m.quad([a[0],.008,a[2]],[b[0],.008,b[2]],[c[0],.008,c[2]],[e[0],.008,e[2]],'#afa78c');(m.materials??=[]).push({begin:gravelBegin,end:m.data.length/9,type:1.4});band(d,dd,side*15.5,side*18,.012,'#5a6862',1);}
     
     const from=tight?OvalTracks.boundary(d)-1.7:14.3;
     if(turn)for(let sd=d;sd<dd;sd+=2)kerb(sd,Math.min(sd+2,dd),side*from,side*(from+1.2),Math.floor(sd/2)%2?'#dddcd2':'#b64339');
    }
   }
   if(turn&&!refined){const arc=Math.sin(d*.009)*.45;for(const l of [-6,-3,0]){band(d,dd,l+arc,l+arc+.7,.02,'#50575a',1);band(d,dd,l+arc+.7,l+arc+1,.019,'#5d6468',1);}}
   if(d%176===0){
    const edge=OvalTracks.surfaceWidth(d)-.3;
    band(d,Math.min(TOTAL,d+.07),-edge,edge,.022,'#60666a',1);
   }
   // Faint paired braking traces near corner entry, laid onto the banked road.
   if(refined&&!turn&&Math.abs(curvature(d+64-startLine()))>.001&&d%24<16){for(const l of [-4.1,-2.3])band(d,dd,l,l+.14,.024,coastal?'#64696a':'#575e62',1);}
   for(const side of [-1,1]){if(side===-1&&d>=pit.paveStart&&d<pit.paveEnd)continue;const a=trackPoint(d,side*OvalTracks.boundary(d)),b=trackPoint(dd,side*OvalTracks.boundary(dd));const wallBegin=m.data.length/9,rub=Math.min(9,Math.round(9*Math.min(1,Math.abs(curvature(d-startLine()-side*35))*260)*(.55+.45*Math.abs(Math.sin(d*.013+side)))));m.quad([a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],b[1]+.62,b[2]],[a[0],a[1]+.62,a[2]],wallColor(d));// Dust and ambient shade at the foot meet the wall face gradually.
   for(let v=wallBegin*9;v<m.data.length;v+=9){const bottom=Math.min(Math.abs(m.data[v+1]-a[1]),Math.abs(m.data[v+1]-b[1]))<.001;if(bottom){m.data[v+6]*=.73;m.data[v+7]*=.72;m.data[v+8]*=.70;}}
   const wallMid=m.data.length/9;m.quad([a[0],a[1]+.62,a[2]],[b[0],b[1]+.62,b[2]],[b[0],b[1]+1.25,b[2]],[a[0],a[1]+1.25,a[2]],wallColor(d));(m.materials??=[]).push({begin:wallBegin,end:wallMid,type:.3+.01*rub},{begin:wallMid,end:m.data.length/9,type:.2});}
   if(d%16===0&&(!road||d<720)){m=fine;const a=trackPoint(d,18.25),b=trackPoint(d+16,18.25);m.box(a[0],a[1],a[2],.18,5,.18,'#555a62');for(const h of [1.8,2.6,3.4,4.2,5]){m.quad([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],[b[0],b[1]+h+.045,b[2]],[a[0],a[1]+h+.045,a[2]],'#6f777e');}for(let j=0;j<4;j++){const p=trackPoint(d+j*4,18.25);m.box(p[0],p[1]+1.3,p[2],.035,3.7,.035,'#737f87');}m=base;}
   const stands=OvalTracks.hasStand(d,trackId);
   if(stands){
    for(let row=0;row<arch.rows;row++){
     const tier=row>=(arch.tier?.row??99)?arch.tier.add:0,l=22+row*arch.depth+tier,h=arch.base+row*arch.rise+tier;
     standBand(d,dd,l,l+arch.depth,h,tint(arch.seats[Math.floor(row/3)%arch.seats.length],arch.roofed&&d%128<112?1-.19*(row+1)/arch.rows:1));
     // Risers close the terraces; stairs break up the seating into bays.
     const a=standPoint(d,l),b=standPoint(dd,l);m.quad([a[0],a[1]+h-arch.rise,a[2]],[b[0],b[1]+h-arch.rise,b[2]],[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]],arch.wall);
     if(d%64<8)standBand(d,dd,l+1,l+2,h+.04,'#d5d9d8');
    }
    const top=arch.base+(arch.rows-1)*arch.rise+(arch.tier?.add||0),back=22+arch.rows*arch.depth+(arch.tier?.add||0);
    if(d%32===0){alignedBox(d,back,0,.4,standPoint(d,back)[1]+top+2,.4,'#6f7b86');if(arch.roofed)alignedBox(d,21,0,.24,top+3,.24,'#526575');}
    if(arch.roofed&&d%128<112){const a=standPoint(d,20),b=standPoint(dd,20),c=standPoint(dd,back+3),e=standPoint(d,back+3);m.quad([a[0],a[1]+top+3,a[2]],[b[0],b[1]+top+3,b[2]],[c[0],c[1]+top+4,c[2]],[e[0],e[1]+top+4,e[2]],arch.roof);}
    if(arch.suites&&d%64===0){alignedBox(d,back+5,standPoint(d,back+5)[1]+top-1,10,5,58,arch.wall);alignedBox(d,back-.1,standPoint(d,back-.1)[1]+top, .12,2.3,54,arch.glass);alignedBox(d,back+5,standPoint(d,back+5)[1]+top+4,12,.35,61,arch.roof);}
   }
   if(d%96===0&&!(d>pit.paveStart-30&&d<pit.paveEnd+30)){const a=trackPoint(d,-48);m.box(a[0],0,a[2],.12,9,.12,'#dfe2da');const b=trackPoint(d+6,-48);m.quad([a[0],9,a[2]],[b[0],8.8,b[2]],[b[0],7.5,b[2]],[a[0],7.6,a[2]],crowd[Math.floor(d/96)%6]);}
  }
  // Attach joints and reflector plates to the wall's actual polygon, including tight curves.
  for(let d=8,i=0;d<TOTAL-8;d+=dressed?16:24,i++){
   const side=OvalTracks.boundary(d)-.034,next=OvalTracks.boundary(d+8)-.034;
   const a=trackPoint(d,side),b=trackPoint(d+8,next);
   const corner=(t,h)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,a[2]+(b[2]-a[2])*t];
   m=fine;
   m.quad(corner(0,.10),corner(.013,.10),corner(.013,1.21),corner(0,1.21),'#55565d');
   m=base;
   if(i%2===0){
    const begin=m.data.length/9;
    m.quad(corner(.125,.39),corner(.205,.39),corner(.205,.57),corner(.125,.57),urban?'#e9d6bc':'#e8cea0');
    m.materials.push({begin,end:m.data.length/9,type:.12});
    if(trackId==='neon')alignedBox(d+1,side+.45,trackPoint(d+1,side+.45)[1],.13,2.5,.13,'#777988');
   }
  }
  // Three, two and one stripes indicate 150, 100 and 50 metres to a sharp bend.
  if(road){
   const cornerLoad=d=>Math.abs(curvature(d-startLine()));
   let previous=-Infinity;
   for(let d=0;d<TOTAL;d+=8){
    if(d-previous<180||cornerLoad(d)<.0032||cornerLoad(d-8)>=.0032||
       cornerLoad(d-55)>.0024||cornerLoad(d+16)<.0027)continue;
    previous=d;
    const outside=-Math.sign(curvature(d-startLine()));
    for(let stripes=1;stripes<=3;stripes++){
     for(let i=0;i<stripes;i++){
      const s=((d-stripes*50+i*1.25)%TOTAL+TOTAL)%TOTAL;
      if(outside<0&&s>=pit.paveStart-10&&s<=pit.paveEnd+10)continue;
      const edge=urban||tight?OvalTracks.surfaceWidth(s)-1.05:13.7;
      band(s,Math.min(s+.46,TOTAL),outside*(edge-1.25),outside*edge,.034,'#f0e9d3',.12);
     }
    }
   }
  }
  // Detail kit shared by every circuit: seated crowd, aisles and handrails, canopy structure, wall coping and a working pit apron.
  // Use the same terrace datum for structure, aisles and seating.
  const steel='#87939a',dark='#334049',concrete='#aeb4b5',tier=arch.tier||{row:99,add:0},lift=(d,l)=>trackPoint(d,l)[1];
  // Open seat surfaces use quads instead of closed cubes, keeping the crowd affordable.
  function panel(d,l,y,w,h,col,pointAt=trackPoint){const a=pointAt(d-w/2,l),b=pointAt(d+w/2,l);m.quad([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],[b[0],b[1]+y+h,b[2]],[a[0],a[1]+y+h,a[2]],col);}
  function kbox(d,l,y,w,h,len,col){alignedBox(d,l,y+lift(d,l),w,h,len,col);}
  const standPanel=(d,l,y,w,h,col)=>panel(d,l,y,w,h,col,standPoint);
  const standBox=(d,l,y,w,h,len,col)=>alignedBox(d,l,y+standPoint(d,l)[1],w,h,len,col);
  const seatsPerBay=arch.seatsPerBay||6,seatGap=8/seatsPerBay,emptySeats=Math.round(11*(1-(arch.crowd??.82)));
  for(let d=0;d<TOTAL;d+=8){
   if(!OvalTracks.hasStand(d,trackId))continue;
   const aisle=d%64<8,last=arch.rows-1,top=arch.base+last*arch.rise+(last>=tier.row?tier.add:0),back=22+arch.rows*arch.depth+(last>=tier.row?tier.add:0);
   for(let row=0;row<arch.rows;row++){
    const t=row>=tier.row?tier.add:0,l=22+row*arch.depth+t,h=arch.base+row*arch.rise+t,tone0=arch.seats[Math.floor(row/3)%arch.seats.length],[seat,seatBack]=arch.seatTone||[tint(tone0,1.3),tint(tone0,1.5)];
    if(aisle){
     // Steps climb across the terrace, with a central handrail and upright supports.
     for(let k=0;k<4;k++)standBox(d+4,l+k*arch.depth/4,h-arch.rise+k*arch.rise/4,arch.depth/4,.14,2.1,concrete);
     standBox(d+4,l+1,h,.07,1,.07,steel);standPanel(d+4,l+1,h+.9,2,.055,steel);
    }else{
     for(let j=0;j<seatsPerBay;j++){
      const sd=d+seatGap*(j+.55),occupied=(Math.floor(d/8)*13+row*17+j*7)%11>=emptySeats;
      m=fine;const seatBegin=m.data.length/9;standBand(sd-.43,sd+.43,l+.75,l+1.4,h+.22,seat);standPanel(sd,l+1.43,h+.22,.86,.46,seatBack);(fine.materials??=[]).push({begin:seatBegin,end:m.data.length/9,type:7.1});
      if(occupied){
       const tone=crowd[(Math.floor(d/8)*11+row*5+j)%crowd.length],lean=((row+j)%3-1)*.09;
       const personBegin=m.data.length/9;standPanel(sd+lean,l+1.12,h+.4,.48,.55,tone);
       standPanel(sd+lean,l+1.10,h+.95,.23,.23,['#d8a47c','#ac7556','#e8bf99','#785445'][(j+row)%4]);
       standPanel(sd+lean,l+1.09,h+1.16,.26,.07,(j+row)%3?'#453a32':tone);
       (fine.materials??=[]).push({begin:personBegin,end:m.data.length/9,type:7.3+.009*((Math.floor(d/8)*7+row*3+j)%10)});
      }
      m=base;
     }
    }
   }
   // Fascia, transverse rafters and roof underside make the canopy read as a volume.
   if(arch.roofed&&d%128<112){
    standBox(d+4,20,top+2.78,.24,.32,8,'#b3bec5');
    standBox(d+4,back+2,top+3.78,.24,.32,8,steel);
    if(d%16===0)standBox(d+4,(20+back)/2,top+2.55,back-18,.22,.18,dark);
    standBand(d,d+8,21,back,top+2.5,arch.canopy||tint(arch.roof,.78));
   }
   if(d%32===0){
    if(arch.roofed)standBox(d,21,0,.42,top+2.7,.42,'#6f7a80');
    standBox(d+16,22,arch.base+.8,.07,.06,31,steel);
    m=fine;for(let j=0;j<8;j++)standBox(d+j*4,22,arch.base,.06,.9,.06,steel);m=base;
   }
  }
  // Large architectural shapes stay in the opaque batch and remain readable on small displays.
  if(refined){
   for(let d=0;d<TOTAL;d+=32){
    if(!OvalTracks.hasStand(d+16,trackId))continue;
    const last=arch.rows-1,top=arch.base+last*arch.rise+(last>=tier.row?tier.add:0);
    const back=22+arch.rows*arch.depth+(last>=tier.row?tier.add:0);
    // Recessed concourse entrances, lintels and wide supports under the front seating deck.
    standPanel(d+16,21.88,.12,6.4,arch.base-.22,'#1d2a33');
    standBox(d+12.6,21.65,0,.7,arch.base,.6,'#bbc3c6');
    standBox(d+19.4,21.65,0,.7,arch.base,.6,'#bbc3c6');
    standBox(d+16,21.65,arch.base-.15,.85,.32,7.3,'#d3d8d7');
    standPanel(d+16,21.60,arch.base-.60,2.8,.32,arch.gantry);
    if(arch.suites){
     // Tall circuits: open, tall terraces with a strong upper hospitality silhouette and glazing bays.
     standBox(d+16,back+4,top+4.3,12,.55,30,'#e4e8e8');
     for(let n=0;n<4;n++){
      standBox(d+4+n*8,back-.3,top+.1,.20,3.7,.24,'#c1ccd1');
      standPanel(d+4+n*8,back-.42,top+.45,7.5,1.6,n%2?'#375f77':'#27495f');
     }
     standBox(d+16,back-.55,top+2.15,.4,.2,31,'#d1dadd');
    }else if(arch.roofed&&d%128<96){
     // Indianapolis: a lower continuous covered grandstand, with deep roof fascia and beams.
     standBox(d+16,20.15,top+2.6,.7,.75,31,'#455d6b');
     standBox(d+16,20.02,top+3.3,.82,.12,31,'#d2dbdf');
     for(const sd of [d+4,d+20]){
      standBox(sd,(21+back)/2,top+2.05,back-20,.40,.28,'#424e57');
      standBox(sd,21,0,.55,top+2.65,.55,'#a0acb3');
     }
    }
   }
  }
  // Concrete expansion joints, coping and impact scuffs along the outside wall.
  for(let d=0;d<TOTAL;d+=8){
   if(road&&d>=720)continue;
   m=fine;
   if(d%24===0){panel(d+2,17.976,.4,2.4,.055,'#929894');panel(d+2.4,17.975,.54,1.5,.03,'#8a9290');}
   m=base;band(d,d+8,17.96,18.25,1.27,'#bfc6c5');
   if(d%96===0){band(d+1,d+5,-11,-7,.026,tint(arch.surface||'#697075',.9),1);}
  }
  // Pit service apron: cabinets, stacked slicks, fuel booms, garage frames and shutter slats.
  for(let i=0;i<33;i++){
   const d=i===0?pit.player:pit.first+(i-1)*pit.spacing,col=crowd[i%crowd.length];
   alignedBox(d-3,-35.8,0,1.1,1.25,1.5,col);
   alignedBox(d-3,-35.8,1.25,1.2,.09,1.6,'#b7c2c6');
   alignedBox(d+3,-36,0,.12,3.6,.12,steel);alignedBox(d+3,-34.8,3.48,2.5,.12,.12,steel);
   m=fine;
   for(let k=0;k<3;k++){alignedBox(d-3,-35.19,.25+k*.27,.035,.025,1.3,'#c3c9ca');}
   // Low-sided cylinders show round stacked tires rather than rectangular blocks.
   const p=trackPoint(d+2,-35.5);
   for(let k=0;k<2;k++)for(let n=0;n<10;n++){
    const a=n*Math.PI/5,b=(n+1)*Math.PI/5,r=.48,y=.05+k*.35;
    const v=(t,h,rr=r)=>[p[0]+Math.cos(t)*rr,h,p[2]+Math.sin(t)*rr];
    m.quad(v(a,y),v(b,y),v(b,y+.31),v(a,y+.31),'#22282c');
    m.quad(v(a,y+.31),v(b,y+.31),v(b,y+.31,.23),v(a,y+.31,.23),'#343b3e');
   }
   m=base;
   band(d-1,d+2,-32,-31.7,.071,'#454e53',1);band(d-1,d+2,-29.2,-28.9,.071,'#454e53',1);
  }
  for(let d=pit.player-30;d<pit.merge-10;d+=arch.garageStep){
   for(let door=-arch.garageLength/2+4;door<arch.garageLength/2;door+=8){
    alignedBox(d+door-3,-36.75,.1,.3,arch.garageHeight*.72,.2,'#e2e5e1');alignedBox(d+door+3,-36.75,.1,.3,arch.garageHeight*.72,.2,'#e2e5e1');
    m=fine;for(let h=refined?3.2:.45;h<3.2;h+=.36)alignedBox(d+door,-36.86,h,.04,.035,5.6,'#67737b');m=base;
   }
   alignedBox(d,-36.6,arch.garageHeight*.78,.22,.3,arch.garageLength,'#364852');
  }
  // Start line: Indianapolis keeps its yard of bricks, the others a painted chequer.
  if(arch.startLine==='bricks'){for(let row=0;row<3;row++)for(let j=0;j<40;j++)band(startLine()+row*.3,startLine()+row*.3+.27,-14+j*.7,-14+j*.7+.66,.04,(j+row)%3?'#99543c':'#bd7d59');}else{for(let row=0;row<2;row++)for(let j=0;j<24;j++)band(startLine()+row,startLine()+row+1,-14+j*28/24,-14+(j+1)*28/24,.04,(j+row)%2?'#f4eee2':'#232731');}
  // Pit lane, tower, and bridge are actual world geometry.
  for(let d=pit.paveStart;d<pit.paveEnd;d+=8){band(d,d+8,-35,-25,.015,'#7b8085',1);band(d,d+8,-25,-20,.015,'#646b70',1);band(d,d+8,-20,-18,.015,'#697075',1);band(d,d+8,-34.9,-34.7,.04,'#ede54a');if(d%16===0)band(d,d+8,-25.1,-24.9,.05,'#f1f0dd');}
  if(arch.startLine==='bricks')band(startLine(),startLine()+.35,-35,-18,.065,'#f4eee2');
  for(let i=0;i<33;i++){const slot=i===0?pit.player:pit.first+(i-1)*pit.spacing;band(slot-4,slot+4,-33.7,-26,.03,i===0?'#bd9331':'#626f80');band(slot-4,slot-3.8,-34,-25.5,.06,'#f7e5a4');band(slot+3.8,slot+4,-34,-25.5,.06,'#f7e5a4');}
  // Physical pit divider: one shared layout defines its visible ends and collision limits.
  for(let d=pit.wallStart;d<pit.wallEnd;d+=8){
   const dd=Math.min(d+8,pit.wallEnd),l=pit.wallLateral,w=pit.wallWidth/2;
   const a=trackPoint(d,l+w),b=trackPoint(dd,l+w),c=trackPoint(d,l-w),e=trackPoint(dd,l-w);
   m.quad([a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],b[1]+1.30,b[2]],[a[0],a[1]+1.30,a[2]],'#e7e9df');
   m.quad([e[0],e[1],e[2]],[c[0],c[1],c[2]],[c[0],c[1]+1.30,c[2]],[e[0],e[1]+1.30,e[2]],'#9ba5a7');
   band(d,dd,l-w,l+w,1.31,'#faf5db');
   // Contrasting foot stripe makes the continuous separator legible at racing speed.
   const aa=trackPoint(d,l+w+.012),bb=trackPoint(dd,l+w+.012);
   m.quad([aa[0],aa[1]+.12,aa[2]],[bb[0],bb[1]+.12,bb[2]],[bb[0],bb[1]+.32,bb[2]],[aa[0],aa[1]+.32,aa[2]],d%32<16?'#cfab39':'#424b50');
  }
  // Mark both protected ends; leave the entry and exit corridors unobstructed.
  for(const d of [pit.wallStart,pit.wallEnd]){const p=trackPoint(d,pit.wallLateral);alignedBox(d,pit.wallLateral,p[1],pit.wallWidth,1.30,1.4,'#dcb84c');}
  // Each circuit uses a different garage silhouette, outside the service apron.
  for(let d=pit.player-30;d<pit.merge-10;d+=arch.garageStep){
   const h=arch.garageHeight,len=arch.garageLength;
   if(refined){
    // Actual open bays: rear wall, side walls and roof, rather than a solid cuboid with painted doors.
    alignedBox(d,-48.8,0,.4,h,len,arch.wall);
    for(const side of [-1,1])alignedBox(d+side*len/2,-43,0,12,h,.4,arch.wall);
    alignedBox(d,-43,0,12,.10,len,'#7c8588');
    alignedBox(d,-43,h-.22,12,.22,len,'#46535b');
    for(let door=-len/2+4;door<len/2;door+=8){
     alignedBox(d+door,-48.54,.2,.12,h*.65,6.2,'#25333f');
     alignedBox(d+door-3.35,-42.6,0,11,h,.35,'#8d999e');
     alignedBox(d+door,-36.8,h*.72,.35,h*.28,6.2,arch.wall);
     alignedBox(d+door,-35.9,h*.72-.10,2.3,.18,7.1,coastal?'#e4e7e4':'#7e939f');
     alignedBox(d+door,-35.9,h*.72-.28,2.3,.08,7.1,'#303e48');
     // Team cabinets and a workbench sit inside the recess, clear of the service and traffic lanes.
     alignedBox(d+door-1.5,-46.6,.1,1.2,1.45,2.2,crowd[Math.abs(Math.floor((d+door)/8))%crowd.length]);
     alignedBox(d+door+1.2,-46,.8,1.4,.18,2.3,'#bbc4c7');
     alignedBox(d+door+1.2,-46,.1,.8,.7,1.8,'#384750');
    }
    alignedBox(d,-36.65,h-.45,.6,.50,len+.5,arch.gantry);
   }else alignedBox(d,-43,0,12,h,len,arch.wall);
   for(let door=-len/2+4;!refined&&door<len/2;door+=8){alignedBox(d+door,-36.95,.15,.12,h*.72,5.8,'#37414b');alignedBox(d+door,-36.8,h*.72, .16,.35,6.1,arch.roof);}
   if(arch.garageRoof==='pitched'){
    for(let side of [-1,1]){const a=trackPoint(d-len/2,-43+side*6.8),b=trackPoint(d+len/2,-43+side*6.8),c=trackPoint(d+len/2,-43),e=trackPoint(d-len/2,-43);m.quad([a[0],h,a[2]],[b[0],h,b[2]],[c[0],h+2,c[2]],[e[0],h+2,e[2]],arch.roof);}
   }else{alignedBox(d,-43,h,13,.4,len+1,arch.roof);if(arch.garageRoof==='deck'){alignedBox(d,-43,h+.4,10,2.6,len-4,arch.wall);alignedBox(d,-37.9,h+1,.12,1.4,len-7,arch.glass);}}
  }
  // Signature pieces: what makes each circuit recognisable from the cockpit.
  function landmarks(){
   if(trackId==='indianapolis'){
    alignedBox(pit.merge+10,-48,0,4,33,5,'#bcc7ca');alignedBox(pit.merge+10,-45.9,3,.12,27,4.5,'#243242');
    for(let h=5;h<30;h+=2)alignedBox(pit.merge+10,-45.8,h,.14,.22,3.5,'#e4ca60');
    // The pagoda: stacked decks, glass bands and balcony rails.
    for(let level=0;level<5;level++){alignedBox(380,-63,level*3.5,17-level*1.8,3,21-level*1.7,'#84979f');alignedBox(380,-63,level*3.5+1,17.15-level*1.8,1.2,21.1-level*1.7,'#294350');}
    for(let level=0;level<5;level++){const w=18.5-level*1.8,len=23-level*1.7,y=level*3.5+3;alignedBox(380,-63,y,w,.25,len,'#ccd5d6');m=fine;for(let z=-len/2+2;z<len/2;z+=2.5)alignedBox(380+z,-63+w/2-.7,y-2,.10,1.2,.10,steel);m=base;}
   }else if(trackId==='milwaukee'){
    // A compact, wide press box and low covered terraces give a short-oval scale.
    alignedBox(240,41,0,11,9,66,'#c9b89b');alignedBox(240,35.4,6.5,.15,2,61,arch.glass);alignedBox(240,41,9,14,.6,72,arch.roof);
    alignedBox(390,-57,0,11,10,15,arch.wall);alignedBox(390,-51.4,7,.12,2,13,arch.glass);alignedBox(390,-57,10,13,.4,17,arch.roof);
   }else if(trackId==='pocono'){
    // A horizontal control building, spaced garage halls and open grandstands.
    alignedBox(440,-65,0,16,6,82,arch.wall);alignedBox(440,-65,6,13,5,58,'#e4e4d8');alignedBox(440,-58.4,7,.15,2.8,54,arch.glass);alignedBox(440,-65,11,17,.5,65,arch.roof);
    for(let d=160;d<870;d+=180){alignedBox(d,53,0,8,5,10,'#c9ccca');alignedBox(d,53,5,10,.4,12,arch.roof);}
   }else if(trackId==='daytona'){
    alignedBox(620,-65,0,18,19,27,'#d1dadd');alignedBox(620,-65,19,27,5,40,arch.wall);alignedBox(620,-51.4,19.8,.14,2.9,37,arch.glass);alignedBox(620,-65,24,29,.5,43,arch.roof);
    for(let d=160;d<960;d+=160){const p=trackPoint(d,52);m.box(p[0],p[1],p[2],.6,29,.6,'#9aabb5');m.box(p[0],p[1]+27,p[2],6,1.5,1.2,'#eee6c9');}sign('SEABREEZE',600,58,24,40,'#225e92');
    const water=m.data.length/9;
    m.quad([-200,.01,200],[-200,.01,730],[90,.01,790],[140,.01,250],'#397181');
    m.materials.push({begin:water,end:m.data.length/9,type:14});
   }else if(trackId==='talladega'){
    // Infield camping, the superspeedway signature: motorhomes with coloured awnings.
    const rv=['#e8e4d8','#d9d2bf','#c9ced3','#f1efe6'],aw=['#c43a2f','#2f5f9e','#e0b53a','#2f8a4a'];
    for(let i=0;i<200;i++){const d=(i*97.31)%TOTAL,lat=-(75+(i*53)%250);if(d>pit.paveStart-60&&d<pit.paveEnd+80&&lat>-90)continue;alignedBox(d,lat,0,2.5,3,8.6,rv[i%4]);alignedBox(d,lat+2.1,2.3,2,.08,5,aw[(i>>2)%4]);}
    // Tall press tower rising behind the main grandstand.
    const s=startLine()+20,y=lift(s,84);alignedBox(s,84,0,16,y+40,36,arch.wall);for(let k=0;k<5;k++)alignedBox(s,75.9,y+14+k*5.2,.15,2.4,34,arch.glass);alignedBox(s,84,y+40,18,.6,38,arch.roof);
    sign('RED CLAY',startLine()+420,-80,2,40,'#1f4f8f');
   }else if(trackId==='bristol'){
    // Centre-hung video board over the infield: the coliseum's focal point.
    const {cx,cz}=bounds;m.box(cx,0,cz,1.4,36,1.4,'#5d6670');m.box(cx,36,cz,15,9,15,'#1d232b');
    const begin=m.data.length/9;for(const [dx,dz,w,l] of [[7.55,0,.1,13],[-7.55,0,.1,13],[0,7.55,13,.1],[0,-7.55,13,.1]])m.box(cx+dx,36.8,cz+dz,w,7.4,l,'#7fc3ff');(m.materials??=[]).push({begin,end:m.data.length/9,type:12});
    m.box(cx,45,cz,16,.8,16,arch.gantry);
    sign('STEEL BOWL',620,-40,2,30,'#8c1f24');
   }else if(trackId==='phoenix'){
    // Saguaro cacti across the desert, palms at the paddock and a low adobe press building.
    const green='#40693b';
    for(let i=0;i<120;i++){const out=i%3!==0,d=(i*61.7)%TOTAL,lat=out?70+(i*37)%240:-(60+(i*29)%90);if(!out&&d>pit.paveStart-40&&d<pit.paveEnd+60)continue;if(out&&lat<95&&OvalTracks.hasStand(d,trackId))continue;
     const h=3.4+(i%5)*.9;alignedBox(d,lat,0,.6,h,.6,green);
     if(i%2){alignedBox(d+.7,lat,h*.45,.45,.4,1.1,green);alignedBox(d+1.1,lat,h*.45,.45,h*.32,.45,green);}
     if(i%3===1){alignedBox(d-.7,lat,h*.55,.45,.4,1.1,green);alignedBox(d-1.1,lat,h*.55,.45,h*.25,.45,green);}}
    for(let k=0;k<10;k++){const d=pit.merge+30+k*14,lat=-58-(k%2)*6,h=9+k%3;alignedBox(d,lat,0,.45,h,.45,'#6b5236');alignedBox(d,lat,h,3.8,.35,1.2,'#2f6b35');alignedBox(d,lat,h,1.2,.35,3.8,'#2f6b35');}
    const s=startLine()+40,y=lift(s,60);alignedBox(s,60,0,10,y+7,44,'#c98f62');alignedBox(s,54.9,y+3.5,.15,2.4,40,arch.glass);alignedBox(s,60,y+7,12,.5,46,arch.roof);
   }else if(trackId==='darlington'){
    // The Darlington stripe: rubber and paint scuffs on the outside wall, heaviest where the turns tighten.
    for(let d=0;d<TOTAL;d+=3){const k=Math.abs(curvature(d-startLine()));if(k<.0035)continue;const heavy=k>.0058,n=Math.sin(d*.37)*.6+Math.sin(d*1.13)*.4;if(n<(heavy?-.5:.3))continue;panel(d,17.955,.12+.2*Math.abs(Math.sin(d*2.1)),2.8,heavy?.62:.38,'#2a2c2f');}
    sign('HOLD YOUR LINE',1450,-46,2,40,'#9e2b2f');
    const s=startLine()+30,y=lift(s,56);alignedBox(s,56,0,9,y+9,40,'#d9d4c8');alignedBox(s,51.4,y+5,.15,2.4,36,arch.glass);alignedBox(s,56,y+9,11,.5,42,arch.roof);
   }else if(trackId==='gateway'){
    // A lit stainless arch on the skyline beyond turns 3-4, facing the track.
    const cx=bounds.cx,cz=bounds.cz-bounds.r-360,H=190,L=95,begin=m.data.length/9,P=s=>[cx+s,H*(1-(s/L)**2),cz];
    for(let i=0;i<40;i++){const s0=-L+2*L*i/40,s1=-L+2*L*(i+1)/40,a=P(s0),b=P(s1),tx=b[0]-a[0],ty=b[1]-a[1],n=Math.hypot(tx,ty),nx=-ty/n,ny=tx/n,w0=(4+7*Math.abs(s0)/L)/2,w1=(4+7*Math.abs(s1)/L)/2;
     m.quad([a[0]-nx*w0,a[1]-ny*w0,cz],[b[0]-nx*w1,b[1]-ny*w1,cz],[b[0]+nx*w1,b[1]+ny*w1,cz],[a[0]+nx*w0,a[1]+ny*w0,cz],'#dfe6ee');}
    (m.materials??=[]).push({begin,end:m.data.length/9,type:12});
    sign('RIVER BEND',680,-44,2,34,'#2c4f86');
   }else if(trackId==='michigan'){
    // Infield lake, a tall scoreboard pylon near the start line and a dock.
    const {cx,cz}=bounds,lr=Math.min(150,bounds.r*.28),water=m.data.length/9;for(let i=0;i<32;i++){const a=i/32*Math.PI*2,b=(i+1)/32*Math.PI*2;m.tri([cx,.02,cz],[cx+Math.cos(a)*lr*1.6,.02,cz+Math.sin(a)*lr],[cx+Math.cos(b)*lr*1.6,.02,cz+Math.sin(b)*lr],'#2d6f9e');}
    m.materials.push({begin:water,end:m.data.length/9,type:14});
    m.box(cx+lr*1.6-12,0,cz,24,.5,3,'#8a6a48');
    const p=trackPoint(startLine()+60,-75);m.box(p[0],0,p[2],3,40,3,'#5d6670');const begin=m.data.length/9;m.box(p[0],40,p[2],18,11,1.2,'#9ad0ff');(m.materials??=[]).push({begin,end:m.data.length/9,type:12});m.box(p[0],51,p[2],19,.8,2,arch.gantry);
    sign('GREAT LAKES',startLine()+700,-70,2,40,'#2f6b3f');
   }
  }
  landmarks();
  const gantry=startLine()+12;sign(OvalTracks.definitions[trackId].name.replace(' OVAL',''),gantry,0,13,30,arch.gantry);
  for(const side of [-1,1]){const p=trackPoint(gantry,side*19);m.box(p[0],p[1],p[2],.5,18,.5,'#839096');}
  sign('PIT',pit.entry-5,-28,5,6,'#225e4d');sign('BOX',pit.merge-10,-37,5,6,'#294b71');
  // Mowed stripes across the infield and surroundings.
  {const begin=m.data.length/9,{cx,cz}=bounds,E=bounds.r+240;for(let z=cz-E;z<cz+E;z+=48)m.quad([cx-E,-.11,z],[cx+E,-.11,z],[cx+E,-.11,z+24],[cx-E,-.11,z+24],arch.groundStripe);if(groundMaterial)(m.materials??=[]).push({begin,end:m.data.length/9,type:groundMaterial});}
  // Fictional sponsor panels painted on the outside wall; text runs against travel so it reads from the track.
  function wallBoard(label,d,col){const unit=.13,len=label.length*6*unit,lat=OvalTracks.boundary(d)-.07,v=(s,h,l=lat)=>{const p=trackPoint(d-s,l);return [p[0],p[1]+h,p[2]];};
   m.quad(v(-.3,.1),v(len+.1,.1),v(len+.1,1.15),v(-.3,1.15),col);
   for(let n=0;n<label.length;n++){const glyph=glyphs[label[n]];if(!glyph)continue;for(let row=0;row<7;row++){const bits=glyph[row];for(let k=0;k<bits.length;){if(bits[k]!=='1'){k++;continue;}let e=k;while(e<bits.length&&bits[e]==='1')e++;const s0=(n*6+k)*unit,s1=(n*6+e)*unit-unit*.12,h0=.18+(6-row)*unit,h1=h0+unit*.88;m.quad(v(s0,h0,lat-.02),v(s1,h0,lat-.02),v(s1,h1,lat-.02),v(s0,h1,lat-.02),'#f7f3e6');k=e;}}}
  }
  const sponsors=[['TURBO','#c9302c'],['NITRO','#1f5fae'],['VELOX','#1d7a4a'],['OVAL90','#9a6a08'],['RETRO','#6a3fb0'],['MOTOR','#222a33'],['PISTA','#0e8a8a'],['FAST','#d05a14']];
  for(let d=60,i=0;d<TOTAL-40;d+=150,i++)wallBoard(sponsors[i%sponsors.length][0],d,sponsors[i%sponsors.length][1]);
  // 3-2-1 braking boards before every turn entry.
  {
   let wasTurn=dressed?Math.abs(curvature(-4-startLine()))>.002:true,lastEntry=-Infinity;
   for(let d=0;d<TOTAL;d+=4){
    const turn=Math.abs(curvature(d-startLine()))>.002;
    if(turn&&!wasTurn&&d-lastEntry>300){
     lastEntry=d;
     const boards=road||dressed?[['150',150],['100',100],['50',50]]:[['3',150],['2',100],['1',50]];
     for(const [label,offset] of boards){
      const at=d-offset;
      const side=urban||tight?OvalTracks.boundary(at)+2:road?17:20.6;
      if(dressed){
       // The sign face extends toward the barrier, ahead of its post.
       const width=label.length*.98;
       alignedBox(at,side,trackPoint(at,side)[1],.11,2.7,.11,'#646974');
       sign(label,at-.13,side,1.82,width,'#23283c');
      }else{
       sign(label,at,side,(urban||arch.hilly?0:trackPoint(at,20.6)[1])+1.5,road?2.3:1.2,'#1b2530');
      }
     }
    }
    wasTurn=turn;
   }
  }
  if(road&&!urban&&!arch.hilly){
   // Local vegetation and marshal shelters add scale without per-frame objects.
   const clearScenery=(d,l)=>{const a=trackPoint(d,l);for(let sd=0;sd<TOTAL;sd+=24){const b=trackPoint(sd);if(Math.hypot(a[0]-b[0],a[2]-b[2])<43)return false;}return true;};
   function tree(d,l,h){if(!clearScenery(d,l))return;const p=trackPoint(d,l);m.box(p[0],0,p[2],.65,h*.65,.65,'#695b46');for(let tier=0;tier<3;tier++){const y=h*(.3+tier*.2),r=h*(.32-tier*.055);for(let i=0;i<7;i++){const a=i/7*Math.PI*2,b=(i+1)/7*Math.PI*2;m.tri([p[0]+Math.cos(a)*r,y,p[2]+Math.sin(a)*r],[p[0],y+h*.42,p[2]],[p[0]+Math.cos(b)*r,y,p[2]+Math.sin(b)*r],['#365f3c','#426b43','#4b7448'][(i+tier)%3]);}}}
   for(let d=850;d<TOTAL-180;d+=65){for(const side of [-1,1]){tree(d,side*(55+9*Math.sin(d*.03)),10+3*Math.sin(d*.02));tree(d+17,side*74,13);}}
   for(let d=960;d<TOTAL-200;d+=560){const l=39;if(!clearScenery(d,l+8))continue;alignedBox(d,l,0,4,1.1,5,'#d4d1c4');for(const side of [-1,1])alignedBox(d+side*2,l,1.1,.12,2.3,.12,'#7d8d89');alignedBox(d,l,3.4,5,.2,6,'#336757');sign('POST',d,l,2.1,3,'#254c40');alignedBox(d-1,l-2.2,.3,.48,1.05,.35,'#e88730');alignedBox(d-1,l-2.2,1.35,.3,.3,.3,'#f0c6a0');}
   // Low stacked tire packs sit behind the runoff barrier, never in the driving corridor.
   for(let d=840;d<TOTAL-120;d+=12){if(Math.abs(curvature(d-startLine()))<.0025)continue;const side=-Math.sign(curvature(d-startLine())),l=side*(OvalTracks.boundary(d)+.6);for(let n=0;n<3;n++)alignedBox(d+n*2.2,l,0,.9,.95,1.8,n%2?'#394340':'#303934');}
  }
  if(trackId==='neon')buildNeonStrip({m,trackPoint,alignedBox,band,sign,TOTAL});
  if(trackId==='portazur'){
   // Narrow terraces and retaining walls follow the hill without covering adjacent streets.
   for(let d=760;d<1920;d+=8){const dd=d+8,e=OvalTracks.boundary(d);for(const side of [-1,1]){
    band(d,dd,side*e,side*(e+6),-.015,'#a49b8c');
    const a=trackPoint(d,side*(e+6)),b=trackPoint(dd,side*(e+6));
    m.quad([a[0],-.1,a[2]],[b[0],-.1,b[2]],[b[0],b[1],b[2]],[a[0],a[1],a[2]],'#8e8b80');
   }}
   const urbanBox=(d,l,y,w,h,len,col)=>alignedBox(d,l,y+OvalTracks.elevation(d),w,h,len,col);
   // Quayside: static water and moored boats beyond the outside barrier.
   for(let d=2250;d<2800;d+=8)band(d,d+8,12,145,-.04,'#246d80',14);
   // Hulls have shaped bows, sloped glazing, rails, teak decks and two roof levels.
   function yacht(d,l,size){const q=trackPoint(d,l),v=(x,y,z)=>[q[0]+q[4]*x+q[3]*z,y,q[2]-q[3]*x+q[4]*z],outline=[[-2.8,-9],[-3.2,-6],[-3.2,4],[-2.4,8],[0,11],[2.4,8],[3.2,4],[3.2,-6],[2.8,-9]];const P=(a,y,k=1)=>v(a[0]*size*k,y,a[1]*size*k);for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length];m.quad(P(a,.12,.8),P(b,.12,.8),P(b,1.5),P(a,1.5),'#e7e8df');m.tri(v(0,1.52,0),P(a,1.52),P(b,1.52),'#b59974');m.quad(P(a,1.53),P(b,1.53),P(b,1.64,.96),P(a,1.64,.96),'#faf6e9');m.quad(P(a,2.05),P(b,2.05),P(b,2.09),P(a,2.09),'#b8c6c9');if(i%2===0)m.quad(P(a,1.6),P([a[0]+.04,a[1]+.04],1.6),P([a[0]+.04,a[1]+.04],2.09),P(a,2.09),'#b8c6c9');}
    urbanBox(d,l,1.55,4.7*size,1.5,9*size,'#e1e9e7');const start=m.data.length/9;for(const side of [-1,1])m.quad(v(side*2.38*size,1.85,-4*size),v(side*2.38*size,1.85,4.5*size),v(side*1.85*size,3.2,3*size),v(side*1.85*size,3.2,-3.7*size),'#365967');(m.materials??=[]).push({begin:start,end:m.data.length/9,type:15});urbanBox(d,l,3.2,4.6*size,.24,9*size,'#faf6eb');urbanBox(d-1,l,3.44,3*size,1,4.8*size,'#d7e0de');urbanBox(d-1,l,4.45,3.8*size,.18,6*size,'#eeeade');urbanBox(d-1,l,4.6,.13,2.3,.13,'#d9ddcf');}
   for(let d=2270,i=0;d<2780;d+=48,i++){urbanBox(d,15,0,6,.35,38,'#b5b4a8');for(let n=-14;n<=14;n+=7){urbanBox(d+n,16.4,.35,.4,.65,.4,'#454e52');}yacht(d,29,.9+(i%3)*.12);if(i%2===0)yacht(d+12,58,1.35);}
   // Tunneled waterfront section, with individual ribs and ceiling lights.
   for(let d=1940;d<2140;d+=8){band(d,d+8,-10.5,10.5,8,'#676e72');for(const side of [-1,1]){const a=trackPoint(d,side*10.5),b=trackPoint(d+8,side*10.5);m.quad([a[0],1.2,a[2]],[b[0],1.2,b[2]],[b[0],8,b[2]],[a[0],8,a[2]],'#8b9291');}if(d%16<8){urbanBox(d,0,7.8,18,.15,.2,'#485255');const start=m.data.length/9;urbanBox(d,0,7.6,1.6,.12,2.4,'#ffefd0');(m.materials??=[]).push({begin:start,end:m.data.length/9,type:12});}}
   sign('TUNNEL',1930,0,8.3,13,'#2e6576');
   // Buildings have recessed windows, balconies and terracotta roof slabs.
   const safe=(d,l)=>{const a=trackPoint(d,l);for(let sd=0;sd<TOTAL;sd+=20){const b=trackPoint(sd);if(Math.hypot(a[0]-b[0],a[2]-b[2])<30)return false;}return true;};
   base.riviera=[];
   for(let d=760;d<TOTAL-90;d+=64)for(const side of [-1,1]){
    if(side===1&&d>1770&&d<2850)continue;
    const l=side*34;if(!safe(d,l))continue;
    const style=(Math.floor(d/64)+(side>0?1:0))%3,h=18+(Math.floor(d/64)%4)*3.35;
    const p=trackPoint(d,l),front=-side*8.5,stone='#f2e9d5',metal='#72664e',cream=['#e9dfc8','#e5e8e3','#e4c7b4'][style],begin=m.data.length/9;
    // One rigid local frame keeps floors level on the hillside; foundation reaches the ground.
    const P=(x,y,z)=>[p[0]+p[4]*x+p[3]*z,p[1]+y,p[2]-p[3]*x+p[4]*z];
    function box(x,y,z,w,hh,len,col){const start=m.data.length;m.box(x,y,z,w,hh,len,col);for(let i=start;i<m.data.length;i+=9){const [xx,yy,zz,nx,ny,nz]=m.data.slice(i,i+6);const q=P(xx,yy,zz);m.data[i]=q[0];m.data[i+1]=q[1];m.data[i+2]=q[2];m.data[i+3]=p[4]*nx+p[3]*nz;m.data[i+5]=-p[3]*nx+p[4]*nz;}}
    function face(z,y,w,hh,col,offset=.03,glass=false){const x=front-side*offset,q=[P(x,y,z-w/2),P(x,y,z+w/2),P(x,y+hh,z+w/2),P(x,y+hh,z-w/2)],start=m.data.length/9;if(side<0)q.reverse();m.quad(...q,col);if(glass)(m.materials??=[]).push({begin:start,end:m.data.length/9,type:15});}
    box(0,-p[1],0,17,h+p[1],32,cream);box(0,0,0,17.2,1,32.2,'#b5aa98');
    for(const y of [3.6,h-.6,h])box(0,y,0,17.6,.22,32.6,stone);
    for(const z of [-12,-6,0,6,12]){face(z,.6,4,2.6,'#28424b',.04,true);face(z,.6,.10,2.6,metal,.08);}
    for(const z of [-2.5,2.5])box(front-side*.25,.2,z,.45,3,.45,stone);
    box(front-side*1.1,3,0,2.8,.25,6.4,style===1?'#789093':'#294e49');
    for(const z of [-4,4]){box(front-side*.8,.1,z,1,.7,1.4,'#c5bca9');box(front-side*.8,.8,z,.9,1,1.3,'#3c5945');}
    for(let y=4.2;y<h-2.5;y+=3.35){
     if(style===1){face(0,y,29,2.25,'#456f80',.03,true);for(let z=-14;z<=14;z+=3.5)face(z,y,.12,2.25,stone,.07);box(front-side*.85,y-.18,0,2.1,.22,30,stone);face(0,y,29,.85,'#709397',1.92,true);face(0,y+.85,30,.07,stone,1.95);}
     else for(const z of [-12,-6,0,6,12]){face(z,y-.12,3.9,2.5,stone);face(z,y,3.2,2.1,'#375767',.06,true);face(z,y,.10,2.1,stone,.1);face(z,y+1.45,3.2,.09,stone,.1);box(front-side*.18,y+2.4,z,.45,.17,4.2,stone);box(front-side*.75,y-.25,z,1.7,.2,4.25,stone);face(z,y+.65,4,.07,metal,1.62);face(z,y,4,.06,metal,1.62);for(let dz=-1.8;dz<1.81;dz+=.6)face(z+dz,y,.055,.7,metal,1.62);if(style===2&&y<5)box(front-side*.8,y+2.4,z,1.85,.18,4.2,'#294e49');}
    }
    if(style!==1)for(const z of [-15.5,15.5])box(front-side*.15,3.75,z,.35,h-4,.48,stone);
    if(style===0){box(0,h+.25,0,15,1.6,29,'#50686a');box(0,h+1.85,0,12,.25,25,'#71817a');for(const z of [-12,12]){box(0,h+.2,z,8,1.9,5,stone);box(0,h+2.1,z,8.4,.2,5.4,'#70867c');box(0,h+2.3,z,5.4,.7,3,'#70867c');}}
    else{box(1,h+.25,0,12,1.5,25,style===1?stone:'#b68165');for(const z of [-9,9])for(const x of [-4,4])box(x,h+1.75,z,.16,1.8,.16,metal);for(let z=-10;z<=10;z+=2)box(0,h+3.55,z,9,.13,.17,stone);for(const z of [-12,12]){box(0,h+1.75,z,8,.5,1,stone);box(0,h+2.25,z,7.5,.55,.8,'#42604b');}}
    base.riviera.push({d,side,style,height:h,elevation:p[1],begin,end:m.data.length/9});
   }
   // Armco rail profiles and lamp posts outside the collision surface.
   for(let d=800;d<TOTAL-80;d+=8){const e=OvalTracks.boundary(d);for(const side of [-1,1]){for(const y of [.38,.67,.96]){const a=trackPoint(d,side*(e-.03)),b=trackPoint(d+8,side*(OvalTracks.boundary(d+8)-.03));m.quad([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],[b[0],b[1]+y+.11,b[2]],[a[0],a[1]+y+.11,a[2]],'#a4adb0');}if(d%64===0&&!(d>1900&&d<2150)){urbanBox(d,side*(e+1.7),0,.15,7,.15,'#475d65');urbanBox(d,side*(e+.8),7,2,.15,.15,'#5d7279');urbanBox(d,side*(e-.05),6.8,.65,.14,1,'#e2d9b6');}}}
   for(let d=1940;d<2140;d+=8){for(const side of [-1,1]){urbanBox(d,side*10.2,1.4,.15,.08,7.6,'#cfc4a1');urbanBox(d,side*10.2,5,.12,.22,7.6,'#455357');}band(d,d+8,-10,10,.026,'#424b50',1.1);}
   for(let d=760;d<TOTAL-50;d+=8){const e=OvalTracks.boundary(d);for(const side of [-1,1]){band(d,d+8,side*(e-.4),side*(e-.1),.025,'#e5e2d5');if(Math.abs(curvature(d-startLine()))>.004)kerb(d,d+8,side*(e-1.3),side*(e-.4),d%16?'#d1d2c9':'#a23e34');}}
  }
  // Night: floodlight towers with emissive lamp heads.
  if(night)for(let d=poleSpacing*.30;d<TOTAL;d+=poleSpacing){
   const lat=OvalTracks.boundary(d)+2.9,y=trackPoint(d,lat)[1];
   alignedBox(d,lat,y,.35,26,.35,'#56606a');
   alignedBox(d,lat-.2,y+25,.7,.5,4,'#3a424b');
   const begin=m.data.length/9;
   alignedBox(d,lat-.62,y+25.1,.14,1.2,3.6,'#fff3da');
   m.materials.push({begin,end:m.data.length/9,type:12});
  }
  // Horizon: layered silhouettes (tree lines, ridges, peaks, skyline) drawn behind everything in their own pass.
  {const bd=new Mesh(),N=240;let seed=[...trackId].reduce((v,c)=>(Math.imul(v,31)+c.charCodeAt(0))>>>0,7);const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
   for(const L of [...(arch.backdrop||[])].sort((a,b)=>b.r-a.r)){const R=bounds.r+L.r,ph=[rnd()*6.28,rnd()*6.28,rnd()*6.28],hs=[];
    for(let i=0;i<N;i++){const a=i/N*Math.PI*2,n=(Math.sin(a*3+ph[0])*.5+Math.sin(a*7+ph[1])*.3+Math.sin(a*17+ph[2])*.2)*.5+.5;let h;
     if(L.type==='ridge')h=L.h[0]+(L.h[1]-L.h[0])*n;
     else if(L.type==='peaks')h=L.h[0]+(L.h[1]-L.h[0])*n*(.55*Math.abs(Math.sin(a*9+ph[0]))**.7+.45*Math.abs(Math.sin(a*23+ph[1]))**2);
     else if(L.type==='trees')h=L.h[0]+(L.h[1]-L.h[0])*(.5*n+.5*rnd());
     else{const t=((i/N-L.sector[0])%1+1)%1;h=t<L.sector[1]-L.sector[0]?(i%2&&hs[i-1]>0?hs[i-1]:L.h[0]+(L.h[1]-L.h[0])*rnd()**1.5):-1;}
     if(L.sector&&L.type!=='city'&&((i/N-L.sector[0])%1+1)%1>=L.sector[1]-L.sector[0])h=-1;
     hs.push(h);}
    const P=(ang,y)=>[bounds.cx+Math.cos(ang)*R,y,bounds.cz+Math.sin(ang)*R];
    const layerBegin=bd.data.length/9;
    for(let i=0;i<N;i++){const h0=hs[i],h1=L.type==='city'?h0:hs[(i+1)%N];if(h0<0)continue;const a=i/N*Math.PI*2,b=(i+1)/N*Math.PI*2,hb=h1<0?h0:h1,o=bd.data.length;bd.quad(P(a,-40),P(b,-40),P(b,hb),P(a,h0),L.color);
     // The horizon shader reads arc position, height fraction and column top from the normal slot.
     [[a,0,h0],[b,0,hb],[b,1,hb],[a,0,h0],[b,1,hb],[a,1,h0]].forEach(([ang,t,top],k)=>{bd.data[o+k*9+3]=ang*R;bd.data[o+k*9+4]=t;bd.data[o+k*9+5]=top;});}
    (bd.materials??=[]).push({begin:layerBegin,end:bd.data.length/9,type:13+({trees:.1,ridge:.2,peaks:.3,city:.4}[L.type]||.2)});
   }
   base.backdrop=bd;}
  // v76: human-scale trackside layers, baked once into the existing two batches.
  // Keep scenery clear of every section of a winding circuit, not just its local edge.
  const routeSamples=[];for(let sd=0;sd<TOTAL;sd+=12)routeSamples.push(trackPoint(sd,0));
  function sceneryClear(d,l,r=6){const p=trackPoint(d,l);return routeSamples.every(q=>Math.hypot(p[0]-q[0],p[2]-q[2])>Math.max(urban?18:road?42:25,r+19));}
  // Resurfaced panels have broken edges rather than an identical repeated stripe.
  for(let d=96,i=0;d<TOTAL;d+=184,i++){
   const edge=urban||tight?Math.min(OvalTracks.boundary(d),OvalTracks.boundary(d+18))-1:13;
   const l=Math.max(-edge+2,Math.min(edge-3,[-8,3,-2,8][i%4]));
   const tone=tint(arch.surface||'#697075',i%3===0?.93:1.035);
   for(let j=0;j<3;j++)band(d+j*5,d+(j+1)*5,l+(j%2)*.18,l+2.2+(j%2)*.12,.028,tone,1.1);
   m=fine;band(d,d+.09,l,l+2.2,.033,tint(tone,.82));band(d+15,d+15.09,l,l+2.2,.033,tint(tone,.82));m=base;
  }
  // Access bays add depth, section colours and a visible pedestrian scale to terraces.
  for(let d=80,i=0;d<TOTAL;d+=128,i++){
   if(!OvalTracks.hasStand(d,trackId))continue;
   const h=arch.base,accent=arch.seats[i%arch.seats.length];
   standPanel(d,21.48,.15,5.8,Math.max(.6,h-.3),'#14242d');
   standBox(d,21.1,h-.2,1.6,.22,6.8,accent);
   for(const side of [-1,1])standBox(d+side*3.15,21.2,0,.38,h,.38,'#ced2cc');
   standPanel(d,21.05,h+.1,5.8,.55,accent);
   // A pair of spectators at the entrance and metal crowd barriers stay in near detail.
   m=fine;for(const sd of [d-1,d+1.6]){
    standPanel(sd,21.35,.16,.32,.65,'#263641');standPanel(sd,21.33,.81,.48,.65,crowd[(i+2)%crowd.length]);standPanel(sd,21.31,1.46,.25,.28,'#c99776');
   }
   for(const sd of [d-4.4,d+4.4]){standPanel(sd,20.9,.55,1.8,.06,steel);standPanel(sd,20.9,1.05,1.8,.06,steel);for(const shift of [-.8,0,.8])standBox(sd+shift,20.9,.1,.045,1,.045,steel);}
   m=base;
  }
  // Open spectator areas: seaside canopies, desert pavilions or forest-edge picnic areas.
  for(let d=780,i=0;d<TOTAL-100;d+=256,i++){
   if(urban||arch.hilly||OvalTracks.hasStand(d,trackId))continue;
   const l=Math.max(road?58:35,OvalTracks.boundary(d)+10);
   if(!sceneryClear(d,l,9))continue;
   const desert=trackId==='phoenix',coast=trackId==='daytona',roof=desert?'#c39065':coast?'#e8e6d4':arch.roof;
   band(d-8,d+8,l-6,l+6,.015,scenery.verge,desert?1.4:1.25);
   for(const ds of [-4.5,4.5])for(const ls of [-3,3])kbox(d+ds,l+ls,0,.13,3.1,.13,steel);
   for(const side of [-1,1]){const a=trackPoint(d-5,l+side*3.7),b=trackPoint(d+5,l+side*3.7),c=trackPoint(d+5,l),e=trackPoint(d-5,l);m.quad([a[0],a[1]+3.1,a[2]],[b[0],b[1]+3.1,b[2]],[c[0],c[1]+4.1,c[2]],[e[0],e[1]+4.1,e[2]],roof);}
   kbox(d,l,.7,1.3,.13,3,'#a58b68');for(const side of [-1,1])kbox(d,l+side*1,.4,.35,.12,3.5,'#93836b');
   m=fine;for(let j=0;j<4;j++){const sd=d-3+j*1.8;panel(sd,l-4,.1,.30,.7,'#293846');panel(sd,l-4,.8,.5,.65,crowd[(i+j)%6]);panel(sd,l-4,1.45,.24,.28,'#d1a17b');}m=base;
  }
  // Team transporters behind the garage line, with distinct cabins and recessed windows.
  for(let d=pit.player+35,i=0;d<pit.merge-25;d+=96,i++){
   const l=-61;if(!sceneryClear(d,l,12))continue;
   kbox(d,l,.65,3.0,3.2,11.5,crowd[i%6]);kbox(d+7,l,.5,2.8,2.7,3.3,'#d5dce0');
   kbox(d+7.5,l,2.35,2.84,.6,1.8,'#263e4c');kbox(d,l,3.85,3.1,.12,11.7,'#e5e8e5');
   m=fine;for(const sd of [d-3.8,d+3.5,d+7.8])for(const side of [-1,1])kbox(sd,l+side*1.5,.18,.22,.85,.85,'#20262a');panel(d,l+1.51,1.7,7,.3,'#e8e8e0');m=base;
  }
  if(trackId==='portazur'){
   // Waterfront promenade sits between the barriers and the existing marina.
   for(let d=2260;d<2780;d+=8)band(d,d+8,13,18,.08,'#bcb7a5');
   for(let d=2272;d<2770;d+=32){
    kbox(d,17.6,.1,.13,4.5,.13,'#394c52');kbox(d,17.6,4.6,.7,.16,.7,'#ddd9c4');
    m=fine;panel(d+10,16.9,.55,2.7,.36,'#887862');kbox(d+10,16.4,.5,.6,.1,2.7,'#a49276');
    for(const ds of [-1,1])kbox(d+10+ds,16.5,.1,.08,.45,.08,steel);m=base;
   }
  }
  // Place groups with clearance from every nearby section and its pit exit.
  const sceneryRoute=[];
  for(let d=0;d<TOTAL;d+=8){
   const p=trackPoint(d),boundary=(d>pit.paveStart-15&&d<pit.paveEnd+20)?39:OvalTracks.boundary(d);
   sceneryRoute.push([p[0],p[2],boundary]);
  }
  function foliage(p,h,seed,ground=0){
   const x=p[0],z=p[2],type=scenery.plant,colors=scenery.foliage;
   const phase=(seed*2.399963)%6.283185,y=ground-.10;
   function crown(low,high,r,sides,shift){
    const top=[x+Math.cos(phase)*shift,y+h*high,z+Math.sin(phase)*shift];
    const lower=[x,y+h*(low-.18),z];
    for(let i=0;i<sides;i++){
     const a=phase+i*2*Math.PI/sides,b=phase+(i+1)*2*Math.PI/sides;
     const A=[x+Math.cos(a)*r,y+h*(low+.038*Math.sin(i*7+seed)),z+Math.sin(a)*r];
     const B=[x+Math.cos(b)*r,y+h*(low+.038*Math.sin((i+1)%sides*7+seed)),z+Math.sin(b)*r];
     m.tri(A,B,top,colors[(i+seed)%2]);m.tri(A,lower,B,colors[0]);
    }
   }
   if(type==='stone'){
    crown(.28,.89,h*.74,5,h*.21);return;
   }
   if(type==='palm'){
    m.box(x,y,z,.33,h*.94,.32,'#7f6d59');
    const top=[x,y+h,z];
    for(let i=0;i<7;i++){
     const a=phase+i*2*Math.PI/7,dx=Math.cos(a),dz=Math.sin(a),r=h*(.19+.055*(i%3));
     const tip=[x+dx*r,y+h*.83,z+dz*r];
     const spine=[x+dx*r*.55,y+h*1.055,z+dz*r*.55];
     const left=[spine[0]-dz*.32,spine[1]-.24,spine[2]+dx*.32],right=[spine[0]+dz*.32,spine[1]-.26,spine[2]-dx*.32];
     m.tri(top,spine,left,colors[0]);m.tri(spine,tip,left,colors[0]);
     m.tri(top,right,spine,colors[1]);m.tri(spine,right,tip,colors[1]);
    }
    return;
   }
   m.box(x,y,z,.32,h*.65,.32,type==='birch'?'#bab6a3':'#6c604b');
   if(type==='pine'||type==='cypress'){
    const r=h*(type==='pine'?.257:.113);
    crown(.37,.78,r,7,r*.12);crown(.61,1,r*.68,7,-r*.11);
   }else{
    const r=h*(type==='birch'?.18:.31);
    crown(.61,.98,r,8,r*.23);crown(.72,1.06,r*.69,7,-r*.20);
   }
  }
  if(trackId==='serramar')buildSerraMar({m,trackPoint,alignedBox,band,sign,foliage,TOTAL});
  else for(let d=urban?800:164,i=0;d<TOTAL-55;d+=scenery.spacing,i++){
   if((trackId==='neon'&&d<1770)||(trackId==='portazur'&&d>1770&&d<2890))continue;
   const hasStand=OvalTracks.hasStand(d,trackId);
   const standBack=22+arch.rows*arch.depth+(arch.tier?.add||0);
   const near=hasStand?standBack+12:Math.max(OvalTracks.boundary(d)+11,road&&!urban?49:32);
   for(let j=0;j<(urban?1:2);j++){
    const sd=d+j*18+(i%5)*2.7,p=trackPoint(sd,near+j*11+(i*7%10));
    const h=scenery.height*(.77+((i*13+j*9)%15)*.045),clear=Math.max(4,h*.34);
    if(!sceneryRoute.every(([x,z,width])=>(p[0]-x)**2+(p[2]-z)**2>(width+clear)**2))continue;
    if(!urban&&i%3===1&&j===0){
     const patch=trackPoint(sd,near+3);
     const rx=clear*1.75;
     const begin=m.data.length/9;
     m.quad([patch[0]-rx,-.078,patch[2]-rx],[patch[0]+rx,-.078,patch[2]-rx],
            [patch[0]+rx,-.078,patch[2]+rx],[patch[0]-rx,-.078,patch[2]+rx],scenery.verge);
     m.materials.push({begin,end:m.data.length/9,type:trackId==='phoenix'?1.4:1.6});
    }
    foliage(p,h,i*2+j);
   }
  }
  fine.batches=detailBatches(fine.data);
  fine.materials=[{begin:0,end:fine.data.length/9,type:7},...(fine.materials||[])];base.details=fine;structureShadows.materials=[{begin:0,end:structureShadows.data.length/9,type:6}];base.shadows=structureShadows;return base;
 }
 // Visual suspension only; never changes grip, steering or collision physics.
 function carTransform(p,steer=0){
  const angle=Math.atan2(p[3],p[4])+steer,g=p[6]||0,up=norm([-p[3]*g,1,-p[4]*g]);
  const right=norm(cross(up,[Math.sin(angle),0,Math.cos(angle)])),forward=cross(right,up),c=Math.cos(p[5]||0),s=Math.sin(p[5]||0);
  const r=right.map((v,i)=>v*c+up[i]*s),u=up.map((v,i)=>v*c-right[i]*s);
  return new Float32Array([...r,0,...u,0,...forward,0,p[0],p[1],p[2],1]);
 }
 // Sample only strips drawn by buildTrack, in the same raw track coordinates.
 function kerbRise(d,x){
  const track=OvalTracks.definitions[trackId];
  const kerbs=TRACK_KERBS[trackId];
  if(!kerbs&&track.kind!=='road')return 0;
  const raw=((d+startLine())%TOTAL+TOTAL)%TOTAL,seg=Math.floor(raw/8)*8;
  if(kerbs){
   const t=(Math.abs(x)-kerbs.inner)/kerbs.width;
   if(t<0||t>1||!x||kerbSide(seg,OvalTracks.pit(trackId))!==Math.sign(x))return 0;
   return kerbHeight(t,kerbs.peak);
  }
  let t;
  if(track.urban){
   if(seg<760||seg>=TOTAL-50||Math.abs(curvature(seg-startLine()))<=.004)return 0;
   t=(Math.abs(x)-(OvalTracks.boundary(seg)-1.3))/.9;
  }else{
   t=(Math.abs(x)-(track.half?OvalTracks.boundary(seg)-1.7:14.3))/1.2;
   if(t<0||t>1||Math.abs(curvature(seg-startLine()))<=.001)return 0;
   const pit=OvalTracks.pit(trackId);
   if(x<0&&seg>=pit.paveStart&&seg<pit.paveEnd)return 0;
  }
  if(t<0||t>1)return 0;
  return kerbHeight(t,.058);
 }
 function wheelContacts(d,lateral,yaw=0){
  const center=point(d,lateral),b=center[5]||0,co=Math.cos(yaw),si=Math.sin(yaw);
  return [[-CARG.wheel.x,CARG.wheel.zF],[CARG.wheel.x,CARG.wheel.zF],[-CARG.wheel.x,CARG.wheel.zR],[CARG.wheel.x,CARG.wheel.zR]].map(([x,z])=>{
   const along=z*co-x*Math.cos(b)*si,side=x*Math.cos(b)*co+z*si,p=point(d+along,lateral+side);
   return Math.max(-.10,Math.min(.10,(kerbRise(d+along,lateral+side)+p[1]-center[1]-(OvalTracks.elevation(d+along+startLine())-OvalTracks.elevation(d+startLine()))-x*Math.sin(b))/Math.cos(b)));
  });
 }
 function createBodyMotion(){
  const state={pitch:0,roll:0,heave:0},rates={pitch:0,roll:0,heave:0};let previous=null,previousSpeed=0,previousTrack=null;
  Object.defineProperties(state,{wheels:{value:new Float32Array(4)},travel:{value:new Float32Array(4)}});
  const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v));
  function reset(){for(const k of ['pitch','roll','heave']){state[k]=0;rates[k]=0;}state.wheels.fill(0);state.travel.fill(0);}
  function spring(key,target,dt,omega){const offset=state[key]-target,c=rates[key]+omega*offset,e=Math.exp(-omega*dt);state[key]=target+(offset+c*dt)*e;rates[key]=(rates[key]-omega*c*dt)*e;}
  function update(d,speed,steering,clock,service=false,lateralPosition=0,yaw=0){
   const elapsed=previous===null?0:clock-previous,changed=previousTrack!==trackId;
   const acceleration=elapsed>0?clamp((speed-previousSpeed)/3.6/elapsed,22):0;
   previous=clock;previousSpeed=speed;previousTrack=trackId;
   if(changed||elapsed<0||elapsed>.25||service){reset();return state;}
   if(!elapsed)return state;
   const moving=Math.min(1,Math.max(0,speed)/100),v=speed/3.6,lateral=clamp(v*v*curvature(d)-9.81*Math.sin(bank(d)),30);
   const w=wheelContacts(d,lateralPosition,yaw);state.wheels.set(w);
   const front=(w[0]+w[1])/2,rear=(w[2]+w[3])/2,left=(w[0]+w[2])/2,right=(w[1]+w[3])/2;
   spring('pitch',clamp(-acceleration*(acceleration<0?.00195:.0015)-(front-rear)/2.76,.035),elapsed,14);
   spring('roll',clamp(-lateral*moving*.00055-steering*moving*.008+(right-left)/2.16,.025),elapsed,12);
   // Banking loads the springs; a crest unloads them, a dip compresses them.
   const raw=d+startLine(),bend=bank(d),vertical=v*v*(OvalTracks.grade(raw+4)-OvalTracks.grade(raw-4))/8;
   const load=clamp(Math.abs(v*v*curvature(d)*Math.sin(bend))+vertical,22);
   spring('heave',(front+rear)/2-load*.00024,elapsed,22);
   for(let i=0;i<4;i++)state.travel[i]=clamp(w[i]-state.heave+(i<2?CARG.wheel.zF:CARG.wheel.zR)*state.pitch-(i%2?CARG.wheel.x:-CARG.wheel.x)*state.roll,.12);
   return state;
  }
  return {update,state};
 }
 // Presentation only: bounded, time-based camera response; never feeds the car physics.
 function createCameraMotion(){
  const state={pitch:0,roll:0,heave:0};let previous=null,key=null;
  function update(body,clock,mode,strength=0,enabled=true){
   strength=Math.max(0,Math.min(1,strength));const dt=previous===null?0:clock-previous,changed=key!==mode;previous=clock;key=mode;
   if(!enabled||!strength||changed||dt<0||dt>.25){state.pitch=state.roll=state.heave=0;return state;}
   if(!dt)return state;
   const clamp=(v,limit)=>Math.max(-limit,Math.min(limit,v)),gain=1-Math.exp(-dt*10),factor=mode==='cockpit'?1:.65;
   const close=mode==='close';
   const target={pitch:clamp(-body.pitch*(close?.67:.45),close?.02:.016),
    roll:clamp(body.roll*(close?.24:.35),close?.006:.009),heave:clamp(body.heave*.45,.025)};
   for(const k of Object.keys(state))state[k]+=(target[k]*strength*factor-state[k])*gain;
   return state;
  }
  return {update};
 }
 function create(canvas){const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
  const vertex=PTP_SHADERS.vertex,fragment=PTP_SHADERS.fragment;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const derivExt=gl.getExtension('OES_standard_derivatives'),uintIndex=gl.getExtension('OES_element_index_uint');
  const f4=v=>(+v).toFixed(4),v3=c=>'vec3('+color(c).map(f4).join(',')+')';
  const carDefs=['#define WX '+f4(CARG.wheel.x),'#define WY '+f4(CARG.wheel.y),'#define WZF '+f4(CARG.wheel.zF),'#define WZR '+f4(CARG.wheel.zR),'#define HEAD vec3('+CARG.head.c.map(f4).join(',')+')','#define HEAD_R '+f4(CARG.head.r),'#define FLAP_HINGE vec3(0.,'+CARG.flapHinge.map(f4).join(',')+')','#define MARK_SEC '+v3(CARG.marks.sec),'#define MARK_ACC '+v3(CARG.marks.acc),'#define MARK_HELM '+v3(CARG.marks.helmet),'#define MARK_BASE '+v3(CARG.marks.base)].join('\n')+'\n';
  const aaDefs=derivExt?'#extension GL_OES_standard_derivatives : enable\n#define AA_WIDTH (length(fwidth(vLocal))*.8+.0008)\n':'#define AA_WIDTH (.004+depth*.0011)\n';
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,carDefs+vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,aaDefs+carDefs+fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const partAttr=gl.getAttribLocation(program,'aPart'),materialAttr=gl.getAttribLocation(program,'aMaterial'),wheelAttr=gl.getAttribLocation(program,'aWheel'),decalAttr=gl.getAttribLocation(program,'aDecal'),aoAttr=gl.getAttribLocation(program,'aAO');const attrs=['aPosition','aNormal','aColor'].map(n=>gl.getAttribLocation(program,n)),locs={};for(const n of ['uModel','uView','uProjection','uEye','uGloss','uCarSurface','uAlpha','uMotion','uPit','uGrain','uWheelHeights','uHeave','uWingOpen','uDamage','uLight','uLightColor','uAmbient','uEnvLow','uEnvHigh','uFogColor','uFogRange','uGrade','uWet','uDecals','uShadowMap','uLightMatrix','uShadowOn','uNight','uBrake','uTireDirt','uRainLight','uClock','uTunnel','uUrban','uExposure','uRaw','uEnvMap','uEnvOn','uWear','uCrowd','uCrowdTime','uDetail','uSpin','uLivery','uNum','uNumCol','uLogos','uPatSec','uPatAcc','uLivSec','uLivAcc','uLivHelm','uPaint','uHideHead','uLivBase'])locs[n]=gl.getUniformLocation(program,n);
  // One small deterministic texture, generated once and mipmapped for distant asphalt.
  const grain=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,grain);const pixels=new Uint8Array(128*128*4);let seed=9137;
  for(let i=0;i<pixels.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=80+(seed>>>24)*.38;pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255;}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);
  // Optional filtering for grazing angles, capped for mobile GPUs.
  const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
  if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.uniform1i(locs.uGrain,0);
  // Photographic surface detail (CC0, Poly Haven): R asphalt, G grass, B concrete — neutral grey until it loads.
  const detailTex=gl.createTexture();gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,detailTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));gl.activeTexture(gl.TEXTURE0);gl.uniform1i(locs.uDetail,6);
  {const img=new Image();img.onload=()=>{if(gl.isContextLost())return;gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,detailTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));gl.activeTexture(gl.TEXTURE0);};img.src='assets/textures/detalhe-superficies.png';}
  // Fictional sponsor logos and race numbers for the per-car livery slots (reference-car.js).
  {const cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d');if(typeof paintLiveryAtlas==='function')paintLiveryAtlas(g);const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));gl.activeTexture(gl.TEXTURE0);gl.uniform1i(locs.uLogos,7);}
  const LIV_DEFAULT={sec:color('#123c69'),acc:color('#d93636'),helmet:color('#f2f2ee')};
  function setLivery(lv,paint,id,meshPaint=null){const L=lv&&typeof liveryUniforms==='function'?liveryUniforms(lv,paint,id):null;gl.uniform3fv(locs.uLivBase,color(paint||'#e5e9e6'));const sec=L?L.sec:LIV_DEFAULT.sec,acc=L?L.acc:LIV_DEFAULT.acc;gl.uniform3fv(locs.uLivSec,sec);gl.uniform3fv(locs.uLivAcc,acc);gl.uniform3fv(locs.uPatSec,L?L.patSec:sec);gl.uniform3fv(locs.uPatAcc,L?L.patAcc:acc);gl.uniform3fv(locs.uLivHelm,L?L.helmet:LIV_DEFAULT.helmet);gl.uniform3fv(locs.uPaint,(meshPaint||paint)&&L?color(meshPaint||paint):[-1,-1,-1]);gl.uniform4f(locs.uLivery,L?L.pattern:-1,L?L.spons[0]:3,L?L.spons[1]:15,L?L.spons[2]:0);gl.uniform4fv(locs.uNum,L?L.num:[0,0,0,0]);gl.uniform3fv(locs.uNumCol,L?L.numCol:[1,1,1]);}
  setLivery(null);
  // ---- Decal atlas, drawn once: race numbers, fictional sponsor logos and the tyre sidewall strip ----
  const DECAL={digit:i=>[i*100/1024,0,(i+1)*100/1024,160/1024],sponsor:k=>{const c=k%2,r=Math.floor(k/2);return [c*.5,(192+r*128)/1024,(c+1)*.5,(320+r*128)/1024];}};
  const SPONSORS=[['TURBO','#e8443a'],['NITRO','#3f8cff'],['VELOX','#2fbf71'],['OVAL90','#ffae40'],['RETRO','#b27cff'],['MOTOR','#f4f1e8'],['PISTA','#2cc9c9'],['FAST','#ff7a2e']];
  {const cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d');g.textAlign='center';g.textBaseline='middle';
   g.font='italic 900 150px Arial, Helvetica, sans-serif';g.fillStyle='#111';for(let i=0;i<10;i++)g.fillText(String(i),i*100+50,86,94);
   SPONSORS.forEach(([name,col],k)=>{const [u0,v0]=DECAL.sponsor(k),x=u0*1024,y=v0*1024;g.font='italic 900 96px Arial, Helvetica, sans-serif';g.lineJoin='round';g.lineWidth=12;g.strokeStyle='rgba(8,12,20,.9)';g.strokeText(name,x+256,y+58,460);g.fillStyle=col;g.fillText(name,x+256,y+58,460);g.fillRect(x+70,y+106,372,8);});
   g.textAlign='left';for(const x0 of [0,512]){g.font='italic 900 50px Arial, Helvetica, sans-serif';g.fillStyle='#ffd21a';g.fillText('VELTRA',x0+14,738);const w=g.measureText('VELTRA').width;g.font='bold 30px Arial, Helvetica, sans-serif';g.fillStyle='#f2f2ea';g.fillText('RACE SLICK  ·  OVAL',x0+30+w,740);}
   if(typeof paintReferenceAtlas==='function')paintReferenceAtlas(g);const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}
  // ---- Real-time car shadows (high quality): cars drawn from the light into a packed-depth map ----
  const SHADOW_SIZE=1024,shadowDummy=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowDummy);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(locs.uDecals,2);gl.uniform1i(locs.uShadowMap,3);gl.uniformMatrix4fv(locs.uLightMatrix,false,identity());
  const shp=gl.createProgram();gl.attachShader(shp,shader(gl.VERTEX_SHADER,'attribute vec3 aPosition;attribute float aPart;uniform float uWingOpen;uniform mat4 uModel;uniform mat4 uLight;void main(){vec3 p=aPosition;if(aPart>2.1&&aPart<2.3){vec2 q=p.yz-vec2('+CARG.flapHinge.join(',')+');float a=uWingOpen*.95;p.yz=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y)+vec2('+CARG.flapHinge.join(',')+');}gl_Position=uLight*uModel*vec4(p,1.);}'));gl.attachShader(shp,shader(gl.FRAGMENT_SHADER,'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvoid main(){vec4 e=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}'));gl.linkProgram(shp);
  const shadowOk=gl.getProgramParameter(shp,gl.LINK_STATUS),shPos=gl.getAttribLocation(shp,'aPosition'),shModel=gl.getUniformLocation(shp,'uModel'),shLight=gl.getUniformLocation(shp,'uLight');let shadowTarget=null,shadowBroken=!shadowOk;
  function shadowFbo(){if(shadowTarget||shadowBroken)return shadowTarget;const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SHADOW_SIZE,SHADOW_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindTexture(gl.TEXTURE_2D,shadowDummy);gl.activeTexture(gl.TEXTURE0);
   const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,SHADOW_SIZE,SHADOW_SIZE);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){shadowBroken=true;return null;}shadowTarget={fb,tex};return shadowTarget;}
  function mul4(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
  function ortho(size,near,far){return new Float32Array([1/size,0,0,0,0,1/size,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1]);}
  function renderShadows(center,list){const t=shadowFbo();if(!t)return null;const L=norm(atmosphere().light),m=mul4(ortho(42,20,260),look([center[0]+L[0]*120,center[1]+L[1]*120,center[2]+L[2]*120],[center[0],center[1],center[2]]));
   // Lock world-to-light translation to texels, avoiding subpixel crawling as the camera moves.
   m[12]=Math.round(m[12]*SHADOW_SIZE/2)*2/SHADOW_SIZE;
   m[13]=Math.round(m[13]*SHADOW_SIZE/2)*2/SHADOW_SIZE;
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowDummy);gl.activeTexture(gl.TEXTURE0);
   gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,SHADOW_SIZE,SHADOW_SIZE);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(shp);gl.uniformMatrix4fv(shLight,false,m);gl.enableVertexAttribArray(shPos);
   for(const [mesh,model,wing=0] of list){const pa=gl.getAttribLocation(shp,'aPart');gl.uniform1f(gl.getUniformLocation(shp,'uWingOpen'),wing);if(mesh.partBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.partBuffer);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,1,gl.FLOAT,false,4,0);}else{gl.disableVertexAttribArray(pa);gl.vertexAttrib1f(pa,0);}gl.uniformMatrix4fv(shModel,false,model);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.vertexAttribPointer(shPos,3,gl.FLOAT,false,36,0);drawGeom(mesh);}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(.2,.5,.9,1);return m;}
  function bindSurfaceUniforms(shadowMatrix,clock){gl.uniform1f(locs.uClock,clock);const urban=trackId==='portazur';gl.uniform1f(locs.uUrban,urban?1:0);if(urban){const a=trackPoint(1940),b=trackPoint(2140);gl.uniform4fv(locs.uTunnel,[a[0],a[2],b[0],b[2]]);}gl.uniform1f(locs.uShadowOn,shadowMatrix?1:0);gl.uniformMatrix4fv(locs.uLightMatrix,false,shadowMatrix||identity());gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowMatrix?shadowTarget.tex:shadowDummy);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(locs.uNight,atmoName==='night'?1:0);gl.uniform1f(locs.uRainLight,rain&&Math.sin(clock*25)>0?1:0);gl.uniform1f(locs.uBrake,0);}

  // Car material classes by colour: tyre rubber, rain light and brake disc get their own shading.
  const specialMaterials=[['#191e25',3.4],['#16191e',3.4],['#ff3028',4.8],['#5a5f66',4.4],['#737c83',4.4]].map(([c,t])=>[color(c),t]);
  function upload(mesh){const n=mesh.data.length/9;let data=new Float32Array(mesh.data);
   let wheel=null;if(mesh.wheels){wheel=new Float32Array(n*3);for(const w of mesh.wheels)for(let i=w.begin;i<w.end;i++){wheel[i*3]=w.x;wheel[i*3+1]=w.z;wheel[i*3+2]=1;}}
   let part=null;if(mesh.parts){part=new Float32Array(n);for(const p of mesh.parts)part.fill(p.id,p.begin,p.end);}
   let types=new Float32Array(n);
   // Legacy meshes (studio) are typed by colour; the R01 declares every material range explicitly.
   if(mesh.carPaint&&!mesh.explicitMaterials){const paint=color(mesh.carPaint),metals=['#667581','#b9c3c9','#dadce0','#b8c2c9'].map(color);for(let i=0;i<n;i++){const rgb=mesh.data.slice(i*9+6,i*9+9),same=c=>rgb.every((v,j)=>Math.abs(v-c[j])<.001);const special=specialMaterials.find(([c])=>same(c));types[i]=same(paint)?2:special?special[1]:metals.some(same)?5:Math.max(...rgb)<.16?3:4;}}
   for(const range of mesh.materials||[])types.fill(range.type,range.begin,range.end);
   let uv=null;if(mesh.decals?.length||mesh.decalVerts?.length){uv=new Float32Array(n*2).fill(-1);for(const q of mesh.decalVerts||[])uv.set(q.uv,q.start*2);for(const q of mesh.decals||[]){const [u0,v0,u1,v1]=q.uv,corner=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];[0,1,2,0,2,3].forEach((k,j)=>{uv[(q.start+j)*2]=corner[k][0];uv[(q.start+j)*2+1]=corner[k][1];});}}
   let ao=mesh.ao&&mesh.ao.length===n?Float32Array.from(mesh.ao):null;
   // Weld identical vertices (same position, normal, colour and tags): car meshes shrink ~5x and the GPU reuses transformed vertices.
   let index=null;
   if(mesh.carPaint&&n){const bits=new Uint32Array(data.buffer),buckets=new Map(),remap=new Uint32Array(n),first=[];let u=0;
    const same=(i,j)=>{for(let k=0;k<9;k++)if(bits[i*9+k]!==bits[j*9+k])return false;return types[i]===types[j]&&(!part||part[i]===part[j])&&(!wheel||wheel[i*3]===wheel[j*3]&&wheel[i*3+1]===wheel[j*3+1]&&wheel[i*3+2]===wheel[j*3+2])&&(!uv||uv[i*2]===uv[j*2]&&uv[i*2+1]===uv[j*2+1])&&(!ao||ao[i]===ao[j]);};
    for(let i=0;i<n;i++){let h=2166136261;for(let k=0;k<9;k++)h=Math.imul(h^bits[i*9+k],16777619);h=(h^(types[i]*131|0))>>>0;let list=buckets.get(h),j=-1;if(list){for(const c of list)if(same(c,i)){j=remap[c];break;}}else{list=[];buckets.set(h,list);}if(j<0){j=u++;first.push(i);list.push(i);}remap[i]=j;}
    if(u<65536||uintIndex){const pick=(arr,w)=>{if(!arr)return null;const out=new Float32Array(u*w);for(let j=0;j<u;j++)for(let k=0;k<w;k++)out[j*w+k]=arr[first[j]*w+k];return out;};
     data=pick(data,9);wheel=pick(wheel,3);part=pick(part,1);types=pick(types,1);uv=pick(uv,2);ao=pick(ao,1);index=u<65536?Uint16Array.from(remap):remap;}}
   const buf=arr=>{if(!arr)return null;const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);return b;};
   let indexBuffer=null;if(index){indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);}
   return {pavement:mesh.pavement,batches:mesh.batches,carSurface:!!mesh.carPaint,buffer:buf(data),wheelBuffer:buf(wheel),partBuffer:buf(part),materialBuffer:buf(types),decalBuffer:buf(uv),aoBuffer:buf(ao),indexBuffer,indexCount:index?index.length:0,indexType:index instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,count:index?index.length:n,glass:mesh.glass?upload(mesh.glass):null,details:mesh.details?upload(mesh.details):null,shadows:mesh.shadows?upload(mesh.shadows):null,backdrop:mesh.backdrop?upload(mesh.backdrop):null};}
  function drawGeom(mesh,ranges){if(ranges){for(const {begin,end} of ranges)gl.drawArrays(gl.TRIANGLES,begin,end-begin);return;}if(mesh.indexBuffer){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indexBuffer);gl.drawElements(gl.TRIANGLES,mesh.indexCount,mesh.indexType,0);}else gl.drawArrays(gl.TRIANGLES,0,mesh.count);}
  function freeMesh(o){if(!o)return;for(const k of ['buffer','materialBuffer','wheelBuffer','partBuffer','decalBuffer','aoBuffer','indexBuffer'])if(o[k])gl.deleteBuffer(o[k]);for(const child of [o.glass,o.details,o.shadows,o.backdrop])freeMesh(child);}
  const brokenWing=new Mesh();brokenWing.box(0,0,0,2.2,.07,.45,'#26333c');const debrisMesh=upload(brokenWing);
  let track=upload(buildTrack()),builtTrack=trackId+'|'+atmoName+'|'+rain;const lodStates=new Map(),carMeshes={},carColors=[...new Set(['#ed5f40','#49a1ed','#f4dd59','#e8e7d8','#9d80da','#47cda5','#ff8b08',...(typeof RIVALS!=='undefined'?RIVALS.map(r=>r.base):[])])];let rivalShared=null;const sharedRivals=()=>rivalShared||(rivalShared=[.3,.16,.1].map(detail=>upload(makeCar(CARG.marks.base,detail))));const sharedRivalMode=()=>!window.referenceStudio&&typeof buildReferenceCar==='function';
  let playerMesh=null,paintKey='',cockpitMirrorQuads=null,shadowMesh=null,shadowKey='';
  function playerShadowModel(paint){const full=playerModel(paint);if(window.referencePrototype)return full;if(shadowKey!==paintKey){freeMesh(shadowMesh);shadowMesh=upload(makeCar(paint,.3,typeof selectedCarLayout==='function'?selectedCarLayout():null));shadowKey=paintKey;}return shadowMesh;}
  const rivalLayouts=new Map();
  function rivalModel(c,level){if(sharedRivalMode())return sharedRivals()[level];const layout=typeof CAR_LAYOUTS!=='undefined'?CAR_LAYOUTS[c.layout]:null;if(!layout)return (carMeshes[c.color]??=[.3,.16,.1].map(d=>upload(makeCar(c.color,d))))[level];const key=c.layout+'|'+level;if(!rivalLayouts.has(key))rivalLayouts.set(key,upload(makeCar(layout.base,[.3,.16,.1][level],layout)));return rivalLayouts.get(key);}
  function playerModel(paint){const layout=typeof selectedCarLayout==='function'?selectedCarLayout():null,key=paint+'|'+JSON.stringify(layout)+'|'+!!window.referencePrototype;if(key!==paintKey){freeMesh(playerMesh);playerMesh=upload(window.referencePrototype&&typeof buildReferenceCar==='function'?buildReferenceCar(Mesh):makeCar(paint,1,layout));paintKey=key;}return playerMesh;}
  // One reusable contact-shadow batch. Transparent edges preserve the road texture.
  const shadowCapacity=33*6*12*3,shadowData=new Float32Array(shadowCapacity*9);
  const shade={buffer:gl.createBuffer(),materialBuffer:gl.createBuffer(),count:0};
  gl.bindBuffer(gl.ARRAY_BUFFER,shade.buffer);gl.bufferData(gl.ARRAY_BUFFER,shadowData,gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,shade.materialBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(shadowCapacity).fill(6),gl.STATIC_DRAW);
  const shadowAngles=Array.from({length:13},(_,i)=>[Math.cos(i/12*Math.PI*2),Math.sin(i/12*Math.PI*2)]);
  function contactShadow(d,lane,yaw,eye,service=-1,directional=true){
   const origin=point(d,lane*14),range=Math.hypot(origin[0]-eye[0],origin[2]-eye[2]);
   if(range>200||shade.count+252>shadowCapacity)return;
   const cs=Math.cos(yaw),sn=Math.sin(yaw),fade=1-Math.max(0,Math.min(1,(range-140)/60));
   const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
   const pull=service<0?0:smooth((service-1.6)/1.4)*(1-smooth((service-4.2)/1.6))*.72;
   function vertex(xx,zz,opacity){const p=point(d+zz*cs-xx*sn,lane*14+xx*cs+zz*sn),i=shade.count++*9;shadowData[i]=p[0];shadowData[i+1]=p[1]+.075;shadowData[i+2]=p[2];shadowData[i+3]=0;shadowData[i+4]=1;shadowData[i+5]=0;shadowData[i+6]=opacity*fade;shadowData[i+7]=0;shadowData[i+8]=0;}
   function ellipse(x,z,rx,rz,opacity){for(let i=0;i<12;i++){const a=shadowAngles[i],b=shadowAngles[i+1];vertex(x,z,opacity);vertex(x+a[0]*rx,z+a[1]*rz,0);vertex(x+b[0]*rx,z+b[1]*rz,0);}}
   if(directional){const cast=projectedCarShadow(d,lane,yaw);ellipse(cast.x,cast.z,1.30,2.75,cast.opacity);}
   ellipse(0,-CARG.stretch*.5,1.16,2.5+CARG.stretch*.5,service>=0?.30:.42);ellipse(0,-.1-CARG.stretch*.5,.72,1.85+CARG.stretch*.5,service>=0?.18:.3);
   for(const side of [-1,1])for(const z of [CARG.wheel.zR,CARG.wheel.zF])ellipse(side*(CARG.wheel.x+pull),z,z<0?.48:.38,z<0?.54:.47,service>=0?.46:.82);
  }
  function drawContactShadows(d,lane,yaw,eye,cars,pit,shadowMatrix,shadowCars=new Set()){
   shade.count=0;contactShadow(d,lane,yaw,eye,pit,!shadowMatrix);
   for(const c of cars)if(!c.removed)contactShadow(c.d,c.x,c.motion?.yaw||0,eye,-1,!(shadowMatrix&&shadowCars.has(c)));
   gl.bindBuffer(gl.ARRAY_BUFFER,shade.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,shadowData.subarray(0,shade.count*9));
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   draw(shade,identity());gl.depthMask(true);gl.disable(gl.BLEND);
  }
  // Sky gradient and cloud clusters are a separate unlit fullscreen pass.
  const skyVertex='attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,1.,1.);}';
  const skyFrag='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 uv;uniform vec3 uSkyLow;uniform vec3 uSkyHigh;uniform vec3 uCloud;uniform float uStars;uniform float uOvercast;uniform vec3 uR;uniform vec3 uU;uniform vec3 uF;uniform vec2 uTan;uniform vec3 uSun;uniform vec3 uSunColor;uniform float uExposure;uniform float uRaw;uniform float uTime;uniform sampler2D uGrain;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){return (texture2D(uGrain,p).r-.31)/.38;}vec3 filmic(vec3 c){if(uRaw>.5)return c;vec3 x=max(c,0.);x=x*x*uExposure;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return mix(clamp(c,0.,1.),sqrt(clamp(x,0.,1.)),.65);}void main(){vec3 d=normalize(uF+(uv.x*2.-1.)*uTan.x*uR+(uv.y*2.-1.)*uTan.y*uU);float h=d.y;float day0=1.-step(.01,uStars);vec3 sky=mix(uSkyLow,uSkyHigh,pow(clamp(h,0.,1.),.62));sky=mix(sky,vec3(dot(sky,vec3(.33)))*1.04,.12*smoothstep(.2,1.,h));sky=mix(sky,uSkyLow*1.06+vec3(.035),(1.-smoothstep(0.,.16,h))*.55*day0);sky=mix(sky,uSkyLow*.9,(1.-smoothstep(-.1,0.,h)));float day=1.-step(.01,uStars),s=max(dot(d,uSun),0.);sky+=uSunColor*(pow(s,8.)*.16+pow(s,60.)*.22)*day;float c=0.;if(h>-.03){vec2 q=d.xz/(max(h,0.)+.16)*.011+vec2(uTime*.0012,uTime*.0004);float n=nz(q)*.6+nz(q*2.03+.37)*.24+nz(q*4.1+.71)*.11+nz(q*8.3+.13)*.05;float cover=.56-uOvercast*.5;c=smoothstep(cover,cover+.2,n)*smoothstep(-.03,.12,h);float dense=smoothstep(cover+.04,cover+.38,n);vec3 cc=mix(uCloud,uCloud*vec3(.6,.64,.72),dense*.85);cc+=uSunColor*pow(s,5.)*.4*(1.-dense)*day;sky=mix(sky,cc,c*.96);}sky+=uSunColor*smoothstep(.99955,.9998,s)*2.5*day*(1.-c);if(uStars>0.){vec2 g=floor(vec2(atan(d.z,d.x)*190.,h*260.));sky+=vec3(step(.994,hash(g))*smoothstep(.05,.4,h)*uStars*(1.-c));}gl_FragColor=vec4(filmic(sky),1.);}';
  const sp=gl.createProgram();gl.attachShader(sp,shader(gl.VERTEX_SHADER,skyVertex));gl.attachShader(sp,shader(gl.FRAGMENT_SHADER,skyFrag));gl.linkProgram(sp);if(!gl.getProgramParameter(sp,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(sp));const sa=gl.getAttribLocation(sp,'p'),skyLocs=Object.fromEntries(['uSkyLow','uSkyHigh','uCloud','uStars','uOvercast','uR','uU','uF','uTan','uSun','uSunColor','uExposure','uRaw','uTime','uGrain'].map(n=>[n,gl.getUniformLocation(sp,n)])),sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  function draw(mesh,model,gloss=0,alpha=1,motion=[0,0,0,0],pit=-1,heave=0,damage=null,wingOpen=0,wheels=null,tireDirt=null,ranges=null){gl.uniform4fv(locs.uTireDirt,tireDirt||[0,0,0,0]);gl.uniform4fv(locs.uWheelHeights,wheels||[0,0,0,0]);gl.uniform1f(locs.uWingOpen,wingOpen);gl.uniform4fv(locs.uDamage,damage?[damage.front||0,damage.rear||0,damage.left||0,damage.right||0]:[0,0,0,0]);if(mesh.partBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.partBuffer);gl.enableVertexAttribArray(partAttr);gl.vertexAttribPointer(partAttr,1,gl.FLOAT,false,4,0);}else{gl.disableVertexAttribArray(partAttr);gl.vertexAttrib1f(partAttr,0);}gl.uniform1f(locs.uHeave,heave);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.materialBuffer);gl.enableVertexAttribArray(materialAttr);gl.vertexAttribPointer(materialAttr,1,gl.FLOAT,false,4,0);gl.uniform1f(locs.uPit,pit);gl.uniform4fv(locs.uMotion,motion);if(mesh.wheelBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.wheelBuffer);gl.enableVertexAttribArray(wheelAttr);gl.vertexAttribPointer(wheelAttr,3,gl.FLOAT,false,12,0);}else{gl.disableVertexAttribArray(wheelAttr);gl.vertexAttrib3f(wheelAttr,0,0,0);}if(decalAttr>=0){if(mesh.decalBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.decalBuffer);gl.enableVertexAttribArray(decalAttr);gl.vertexAttribPointer(decalAttr,2,gl.FLOAT,false,8,0);}else{gl.disableVertexAttribArray(decalAttr);gl.vertexAttrib2f(decalAttr,-1,-1);}}if(aoAttr>=0){if(mesh.aoBuffer){gl.bindBuffer(gl.ARRAY_BUFFER,mesh.aoBuffer);gl.enableVertexAttribArray(aoAttr);gl.vertexAttribPointer(aoAttr,1,gl.FLOAT,false,4,0);}else{gl.disableVertexAttribArray(aoAttr);gl.vertexAttrib1f(aoAttr,1);}}gl.uniform1f(locs.uCarSurface,mesh.carSurface?1:0);gl.uniform1f(locs.uGloss,gloss);gl.uniform1f(locs.uAlpha,alpha);gl.uniformMatrix4fv(locs.uModel,false,model);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});drawGeom(mesh,ranges);}
  const transform=carTransform;

  // Rounded reusable crew meshes; articulation changes transforms, never geometry.
  function crewOval(m,c,r,col){const P=(u,v)=>{const a=u*Math.PI*2,b=(.001+v*.998)*Math.PI;return [c[0]+r[0]*Math.cos(a)*Math.sin(b),c[1]+r[1]*Math.cos(b),c[2]+r[2]*Math.sin(a)*Math.sin(b)];};for(let i=0;i<12;i++)for(let j=0;j<7;j++)m.quad(P(i/12,j/7),P((i+1)/12,j/7),P((i+1)/12,(j+1)/7),P(i/12,(j+1)/7),col);}
  const worker=new Mesh();crewOval(worker,[0,.71,0],[.23,.34,.28],'#244d79');
  crewOval(worker,[.06,1.13,0],[.23,.23,.23],'#e5e8ec');crewOval(worker,[.235,1.14,0],[.07,.105,.195],'#142838');
  worker.box(.204,.7,0,.02,.055,.4,'#f29c32');worker.box(-.03,.9,0,.25,.04,.44,'#e7e8de');
  for(const side of [-1,1]){crewOval(worker,[-.14,.3,side*.17],[.27,.15,.135],'#244d79');crewOval(worker,[.04,.13,side*.19],[.17,.15,.13],'#1c293b');worker.box(.12,.01,side*.19,.36,.105,.21,'#171d25');}
  const crewMesh=upload(worker),arm=new Mesh();
  for(const side of [-1,1]){crewOval(arm,[.26,.65,side*.24],[.27,.10,.10],'#315f8a');crewOval(arm,[.49,.59,side*.22],[.14,.10,.085],'#d4d9d8');}
  const armMesh=upload(arm),tool=new Mesh();tool.box(0,0,0,.32,.13,.14,'#ced5db');tool.box(-.08,-.16,0,.1,.17,.1,'#222b37');crewOval(tool,[.18,.065,0],[.06,.065,.065],'#e5aa3c');const gun=upload(tool);
  const fuelRig=new Mesh();fuelRig.box(-3.45,0,-.65,.48,1.25,.48,'#ccd3db');fuelRig.box(-3.46,.95,-.38,.3,.19,.035,'#172835');
  for(let i=0;i<20;i++){const t=i/19;crewOval(fuelRig,[-3.2+t*2.32,.85+Math.sin(t*Math.PI)*.45,-.65],[.09,.09,.10],'#232b36');}
  fuelRig.box(-.95,.79,-.65,.22,.17,.2,'#abb6c0');const fuelMesh=upload(fuelRig);
  const replacement=new Mesh();replacement.box(0,.2,0,2.3,.08,.45,'#e2e8ec');replacement.box(0,.29,-.1,2.15,.06,.19,'#ed9931');for(const side of [-1,1])replacement.box(side*1.12,.16,0,.045,.28,.52,'#25374b');const repairMesh=upload(replacement);
  const spare=new Mesh();spare.wheel(0,0);const spareMesh=upload(spare);
  const jack=new Mesh();jack.box(0,0,0,.72,.14,1.1,'#e6bd25');jack.box(0,.1,0,.16,.25,.2,'#b8c6cf');const jackMesh=upload(jack);
  // Driver's left sleeve, cuff and clenched glove. Pivot at the shoulder.
  let celebrationArm=null;
  function waveDriver(base,t){
   if(!celebrationArm){const m=new Mesh();
    function rings(a,b,r,s,col){for(let j=0;j<10;j++){const q=j*Math.PI/5,w=(j+1)*Math.PI/5;
     const pt=(c,k,h)=>[c[0]+k*Math.cos(h),c[1],c[2]+k*Math.sin(h)];
     m.quad(pt(a,r,q),pt(a,r,w),pt(b,s,w),pt(b,s,q),col);}}
    rings([0,0,0],[-.11,.19,.035],.075,.063,'#e7e8e7');rings([-.11,.19,.035],[-.13,.37,.06],.065,.046,'#c5cbd1');
    rings([-.13,.37,.06],[-.14,.415,.06],.054,.058,'#252e3c');rings([-.14,.415,.06],[-.14,.49,.065],.064,.058,'#ecefed');
    rings([-.14,.49,.065],[-.14,.51,.065],.058,.003,'#b1bcc8');celebrationArm=upload(m);}
   const mat=localModel(base,-.145,.885,-.20),a=.75*Math.max(0,1-t/.48)-.18*Math.sin(t*5),c=Math.cos(a),s=Math.sin(a);
   for(let i=0;i<3;i++){const x=mat[i],y=mat[4+i];mat[i]=x*c+y*s;mat[4+i]=y*c-x*s;}draw(celebrationArm,mat,1);
  }
  function localModel(base,xx,yy,zz,flip=false){const m=new Float32Array(base);m[12]+=base[0]*xx+base[4]*yy+base[8]*zz;m[13]+=base[1]*xx+base[5]*yy+base[9]*zz;m[14]+=base[2]*xx+base[6]*yy+base[10]*zz;if(flip){for(const i of [0,1,2,8,9,10])m[i]*=-1;}return m;}
  function pitCrew(base,t,repair=false,serviceClock=t,changeTires=true,refueling=true){const approach=Math.min(1,t/.9),retreat=Math.max(0,(t-7)/1),away=(1-approach+retreat)*1.05;
   const pull=Math.max(0,Math.min(1,(t-1.6)/1.4))*(1-Math.max(0,Math.min(1,(t-4.2)/1.6)));
   if(changeTires)for(const side of [-1,1])for(const z of [CARG.wheel.zR,CARG.wheel.zF]){
    const xx=side*(2.1+away+pull*.32),bob=t<1||t>7?Math.sin(t*20)*.04:0;
    draw(crewMesh,localModel(base,xx,bob,z,side>0));
    draw(armMesh,localModel(base,xx,bob+Math.sin(t*8)*.022,z,side>0));
    const vibration=(t>1&&t<1.8||t>5.8&&t<7)?Math.sin(t*90)*.025:0;
    draw(gun,localModel(base,side*(1.45+away+pull*.7),.6+vibration,z),.5);
    // Replacement is carried in, then the used wheel is placed beside the crew.
    const installed=Math.max(0,Math.min(1,(t-3.2)/1));
    draw(spareMesh,localModel(base,side*(2.8+away-installed*.35),0,z+.65));
   }
   if(changeTires)draw(jackMesh,localModel(base,0,0,2.35));
   if(refueling&&t<7){draw(fuelMesh,base,.35);draw(crewMesh,localModel(base,-2.25,0,-.3));draw(armMesh,localModel(base,-2.25,.2,-.3));}
   // Repair station and mechanic are visible while the extra repair time is served.
   if(repair){draw(crewMesh,localModel(base,-1.4,.05,2.55));draw(armMesh,localModel(base,-1.4,.05+Math.sin(serviceClock*12)*.04,2.55));draw(repairMesh,localModel(base,-2.6,.2,2.65),.6);}

  }
  // Pace car: low-poly sedan with an alternating amber light bar.
  const paceBody=new Mesh();paceBody.box(0,.22,0,1.92,.6,4.9,'#eef0f2');paceBody.box(0,.82,-.3,1.66,.5,2.5,'#1c2a36');paceBody.box(0,.24,2.47,1.84,.2,.06,'#20262d');paceBody.box(0,.5,2.47,1.5,.08,.05,'#f4f1d0');paceBody.box(0,.42,-2.47,1.7,.1,.05,'#d0302a');for(const s of [-1,1])paceBody.box(s*.97,.55,0,.02,.12,4.6,'#d0302a');for(const xw of [-.84,.84])for(const zw of [-1.55,1.5])paceBody.wheel(xw,zw);
  const paceMesh=upload(paceBody),lampL=new Mesh(),lampR=new Mesh();lampL.box(-.38,1.32,-.3,.66,.13,.28,'#ffb21c');lampR.box(.38,1.32,-.3,.66,.13,.28,'#ffb21c');const lampBar=new Mesh();lampBar.box(0,1.32,-.3,1.5,.1,.3,'#2a2f36');
  const lampMeshes=[upload(lampL),upload(lampR)],barMesh=upload(lampBar);
  // ---- Race effects: tire smoke, rain spray, sparks and persistent skid marks ----
  const FX_LIMIT={high:{smoke:520,sparks:220,skid:1},medium:{smoke:260,sparks:120,skid:1},low:{smoke:70,sparks:50,skid:0}};
  const particles=[],sparks=[],skidLast=new Map(),HEX=Array.from({length:7},(_,i)=>[Math.cos(i/6*Math.PI*2),Math.sin(i/6*Math.PI*2)]);let fxClock=null,skidHead=0,skidFilled=0;
  function dynMesh(verts){const m={buffer:gl.createBuffer(),materialBuffer:gl.createBuffer(),count:0,data:new Float32Array(verts*9),mat:new Float32Array(verts)};gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,m.materialBuffer);gl.bufferData(gl.ARRAY_BUFFER,m.mat,gl.DYNAMIC_DRAW);return m;}
  const SKID_CAP=1400,smokeMesh=dynMesh(520*18),sparkMesh=dynMesh(220*18),skidMesh=dynMesh(SKID_CAP*6);
  function flushDyn(m,count){m.count=count;if(!count)return;gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.data.subarray(0,count*9));gl.bindBuffer(gl.ARRAY_BUFFER,m.materialBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.mat.subarray(0,count));}
  function clearFx(){particles.length=0;sparks.length=0;skidHead=0;skidFilled=0;skidLast.clear();skidMesh.count=0;}
  function put(m,i,x,y,z,col,mat){const o=i*9;m.data[o]=x;m.data[o+1]=y;m.data[o+2]=z;m.data[o+3]=0;m.data[o+4]=1;m.data[o+5]=0;m.data[o+6]=col[0];m.data[o+7]=col[1];m.data[o+8]=col[2];m.mat[i]=mat;}
  // Camera-facing hexagon: opaque centre, transparent rim, so puffs and sparks read as soft blobs.
  function hexagon(m,n,x,y,z,size,alpha,col,base,R,U){if(n+18>m.mat.length)return n;for(let i=0;i<6;i++){const A=HEX[i],B=HEX[i+1];put(m,n++,x,y,z,col,base+alpha);put(m,n++,x+(R[0]*A[0]+U[0]*A[1])*size,y+(R[1]*A[0]+U[1]*A[1])*size,z+(R[2]*A[0]+U[2]*A[1])*size,col,base);put(m,n++,x+(R[0]*B[0]+U[0]*B[1])*size,y+(R[1]*B[0]+U[1]*B[1])*size,z+(R[2]*B[0]+U[2]*B[1])*size,col,base);}return n;}
  function wheelPoint(d,lane,yaw,xx,zz){const cs=Math.cos(yaw),sn=Math.sin(yaw);return point(d+zz*cs-xx*sn,lane*14+xx*cs+zz*sn);}
  function addSkid(key,p,alpha){const last=skidLast.get(key);if(!last){skidLast.set(key,p);return;}const dx=p[0]-last[0],dz=p[2]-last[2],len=Math.hypot(dx,dz);if(len<.35)return;skidLast.set(key,p);if(len>4)return;
   const nx=-dz/len*.14,nz=dx/len*.14,y1=last[1]+.035,y2=p[1]+.035,i=skidHead*6,col=[.05,.05,.055],v=[[last[0]-nx,y1,last[2]-nz],[last[0]+nx,y1,last[2]+nz],[p[0]+nx,y2,p[2]+nz],[last[0]-nx,y1,last[2]-nz],[p[0]+nx,y2,p[2]+nz],[p[0]-nx,y2,p[2]-nz]];
   v.forEach((q,k)=>put(skidMesh,i+k,q[0],q[1],q[2],col,8+alpha));
   gl.bindBuffer(gl.ARRAY_BUFFER,skidMesh.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,i*36,skidMesh.data.subarray(i*9,i*9+54));gl.bindBuffer(gl.ARRAY_BUFFER,skidMesh.materialBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,i*4,skidMesh.mat.subarray(i,i+6));
   skidHead=(skidHead+1)%SKID_CAP;skidFilled=Math.min(SKID_CAP,skidFilled+1);skidMesh.count=skidFilled*6;}
  function spawnPuff(p,vx,vz,alpha,wet,limit){if(particles.length>=limit)particles.shift();const r=()=>Math.random()-.5;particles.push({x:p[0]+r()*.4,y:p[1]+.25,z:p[2]+r()*.4,vx:vx*(.2+Math.random()*.2)+r()*1.5,vy:wet?.3+Math.random()*.4:.6+Math.random()*.8,vz:vz*(.2+Math.random()*.2)+r()*1.5,age:0,life:wet?.6+Math.random()*.3:1.3+Math.random()*.8,size:wet?.5:.45,grow:wet?3.4:2.4,alpha,color:wet?[.78,.8,.84]:[.86,.86,.88]});}
  function runFx(extras,dt,eye,R,U){
   const q=FX_LIMIT[extras.quality]||FX_LIMIT.high,share=q.smoke/520;
   if(dt>0){
    for(const e of extras.emit||[]){const pts=[wheelPoint(e.d,e.x,e.yaw||0,-CARG.wheel.x,CARG.wheel.zR),wheelPoint(e.d,e.x,e.yaw||0,CARG.wheel.x,CARG.wheel.zR)],range=Math.hypot(pts[0][0]-eye[0],pts[0][2]-eye[2]);if(range>230)continue;const v=e.speed/3.6,vx=pts[0][3]*v,vz=pts[0][4]*v;
     if(e.skid>.2){pts.forEach((p,k)=>{if(Math.random()<e.skid*dt*40*(share+.15))spawnPuff(p,vx,vz,Math.min(.5,e.skid*.45),false,q.smoke);if(q.skid)addSkid(e.key+':'+k,p,Math.min(.55,.22+e.skid*.35));});}
     else{skidLast.delete(e.key+':0');skidLast.delete(e.key+':1');}
     if(e.wet&&e.speed>90&&range<150){const rate=Math.min(1,(e.speed-90)/150)*dt*34*(share+.15);pts.forEach(p=>{if(Math.random()<rate)spawnPuff(p,vx,vz,.2,true,q.smoke);});}
    }
    for(const b of extras.bursts||[]){const p=point(b.d,b.x*14),count=Math.min(30,6+b.strength*1.2)*(q.sparks/220+.2),s=(b.speed||0)/3.6,lx=p[4],lz=-p[3],away=-(b.side||0);for(let i=0;i<count;i++){if(sparks.length>=q.sparks)sparks.shift();const spread=away*2.5+(Math.random()-.5)*4;sparks.push({x:p[0],y:p[1]+.3,z:p[2],vx:p[3]*s*.6+lx*spread,vy:1+Math.random()*3.5,vz:p[4]*s*.6+lz*spread,age:0,life:.35+Math.random()*.45});}}
    for(const p of particles){p.age+=dt;const drag=Math.exp(-1.6*dt);p.vx*=drag;p.vz*=drag;p.vy*=Math.exp(-.8*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
    for(const k of sparks){k.age+=dt;k.vy-=9.8*dt;k.x+=k.vx*dt;k.y+=k.vy*dt;k.z+=k.vz*dt;}
    for(const list of [particles,sparks]){let w=0;for(const it of list)if(it.age<it.life)list[w++]=it;list.length=w;}
   }
   let n=0;for(const p of particles){const t=p.age/p.life;n=hexagon(smokeMesh,n,p.x,p.y,p.z,p.size+p.grow*t,p.alpha*(1-t)*Math.min(1,p.age*8),p.color,8,R,U);}flushDyn(smokeMesh,n);
   n=0;for(const k of sparks){const t=k.age/k.life;n=hexagon(sparkMesh,n,k.x,k.y,k.z,.13*(1-t*.5),1-t*t,[1,.82-.4*t,.4-.3*t],10,R,U);}flushDyn(sparkMesh,n);
  }
  // ---- Liveries: accent stripes, helmet and number panels layered over the shared car meshes ----
  const DIGITS={0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['111','001','111','100','111'],3:['111','001','111','001','111'],4:['101','101','111','001','001'],5:['111','100','111','001','111'],6:['111','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','111']};
  const liveryCache=new Map();
  function r01Numbers(lv){if(typeof liveryUniforms==='function'){if(!liveryCache.has('r01:slots')){const e=new Mesh();e.data.push(0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0);liveryCache.set('r01:slots',upload(e));}return liveryCache.get('r01:slots');}const key='r01:'+String(lv.number??1);if(liveryCache.has(key))return liveryCache.get(key);const m=new Mesh();m.decals=[];m.materials=[];m.parts=[];const num=String(lv.number??1).slice(0,2);
   function digits(center,right,up,w,h,part=0){const begin=m.data.length/9;for(let k=0;k<num.length;k++){const cx=(k+.5-num.length/2)*w;const P=(x,y)=>center.map((v,i)=>v+right[i]*(x+cx)+up[i]*y);const start=m.data.length/9;m.quad(P(-w/2,-h/2),P(w/2,-h/2),P(w/2,h/2),P(-w/2,h/2),'#f0f2ed');m.decals.push({start,uv:DECAL.digit(+num[k])});}m.materials.push({begin,end:m.data.length/9,type:4});if(part)m.parts.push({begin,end:m.data.length/9,id:part});}
   for(const side of [-1,1])digits([side*1.109,.445,-.025],[0,0,side],[0,1,0],.085,.16,side<0?3:4);
   digits([0,.49,1.41],[1,0,0],[0,-.23,.97],.072,.23);
   const mesh=upload(m);liveryCache.set(key,mesh);return mesh;
  }
  const slotLivery=()=>typeof liveryUniforms==='function'&&(!window.referenceStudio||window.referencePrototype);
  function liveryModel(lv){if(!window.referenceStudio||window.referencePrototype)return r01Numbers(lv);const key=[lv.number??'',lv.accent,lv.helmet,lv.plate||'',lv.digit||'',lv.base||'',lv.sponsor??''].join('|');let mesh=liveryCache.get(key);if(mesh)return mesh;const m=new Mesh();m.decals=[];m.materials=[];
   const at=(secs,z)=>{for(let i=0;i<secs.length-1;i++){const a=secs[i],b=secs[i+1];if(z>=a[0]&&z<=b[0]){const t=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*t);}}return z<secs[0][0]?secs[0]:secs[secs.length-1];};
   const tag=(id,fn)=>{const begin=m.data.length/9;fn();if(id)(m.parts??=[]).push({begin,end:m.data.length/9,id});};
   const typed=(type,fn)=>{const begin=m.data.length/9;fn();m.materials.push({begin,end:m.data.length/9,type});};
   // Plane at a point: u runs along `right`, v along `up`, lifted `off` along the normal.
   const frame=(center,right,up,normal,off=0)=>(u,v)=>center.map((c,i)=>c+right[i]*u+up[i]*v+normal[i]*off);
   function decal(P,w,h,uv,col,type){typed(type,()=>{const start=m.data.length/9;m.quad(P(-w/2,-h/2),P(w/2,-h/2),P(w/2,h/2),P(-w/2,h/2),col);m.decals.push({start,uv});});}
   // Same loft sections as indy-model.js: [z, centre-x, centre-y, half-width, half-height].
   const pod=[[-1.12,.65,.43,.32,.23],[-.35,.66,.48,.35,.27],[.38,.58,.5,.32,.26]],nose=[[.8,0,.62,.26,.23],[1.48,0,.48,.17,.14],[2.43,0,.32,.085,.065]],cover=[[-1.75,0,.63,.13,.11],[-1.18,0,.87,.22,.25],[-.7,0,1.03,.2,.3],[-.48,0,1.04,.12,.27]];
   function stripe(secs,z0,z1,cx,half,col){for(let z=z0;z<z1-1e-6;z+=.12){const zb=Math.min(z1,z+.12),a=at(secs,z),b=at(secs,zb),xa=cx(a),xb=cx(b),ya=a[2]+a[4]+.008,yb=b[2]+b[4]+.008;m.quad([xa-half,ya,z],[xa+half,ya,z],[xb+half,yb,zb],[xb-half,yb,zb],col);}}
   typed(2,()=>{for(const side of [-1,1])tag(side<0?3:4,()=>stripe(pod,-1.1,.36,s=>side*s[1],.075,lv.accent));stripe(nose,1.66,2.36,()=>0,.045,lv.accent);stripe(cover,-1.72,-.52,()=>0,.05,lv.accent);
    // T-cam on the roll hoop in the team colour, as on the real cars.
    m.box(0,1.635,-.66,.11,.07,.17,lv.accent);});
   const num=lv.number==null?'':String(lv.number).slice(0,2),plateCol=lv.plate||'#f2f1ea';
   function plate(center,right,up,normal,w,h){const P=frame(center,right,up,normal);typed(4,()=>m.quad(P(-w/2,-h/2),P(w/2,-h/2),P(w/2,h/2),P(-w/2,h/2),plateCol));if(!num)return;
    const dh=h*.84,dw=dh*.62,total=dw*num.length;for(let k=0;k<num.length;k++){const cx=-total/2+dw*(k+.5);decal(frame(center.map((c,i)=>c+right[i]*cx),right,up,normal,.005),dw,dh,DECAL.digit(+num[k]),plateCol,4);}}
   for(const side of [-1,1])tag(side<0?3:4,()=>plate([side*1.035,.49,-.42],[0,0,side],[0,1,0],[side,0,0],.6,.25));
   plate([0,.662,1.42],[1,0,0],[0,-.292,.956],[0,.956,.292],.19,.34);
   // Sponsor logos: sidepod flanks, rear wing top and endplates.
   const logo=DECAL.sponsor(lv.sponsor??3),body=lv.base||'#ff8b08';
   for(const side of [-1,1]){tag(side<0?3:4,()=>decal(frame([side*1.02,.45,-.95],[0,0,side],[0,1,0],[side,0,0]),.42,.105,logo,body,2));decal(frame([side*1.142,1.3,-2.04],[0,0,side],[0,1,0],[side,0,0]),.52,.13,logo,'#101923',3);}
   decal(frame([0,1.326,-2.1],[1,0,0],[0,0,1],[0,1,0]),1.3,.325,logo,body,2);
   // Helmet crown in the driver's colours, clear of the visor.
   typed(2,()=>{const P=(u,v)=>{const a=u*Math.PI*2,b=v*.35*Math.PI;return [.147*Math.cos(a)*Math.sin(b),1.12+.177*Math.cos(b),-.04+.167*Math.sin(a)*Math.sin(b)];};for(let u=0;u<14;u++)for(let v=0;v<3;v++)m.quad(P(u/14,v/3+.001),P((u+1)/14,v/3+.001),P((u+1)/14,(v+1)/3),P(u/14,(v+1)/3),lv.helmet||lv.accent);});
   mesh=upload(m);liveryCache.set(key,mesh);return mesh;}
  // ---- Post-processing (high quality): FXAA, radial speed blur and vignette ----
  const exposureOf=a=>.62*(a.exposure||1);
  // Grime builds over ~12 minutes of racing, a little different per car.
  const raceGrime=(clock,id)=>{const h=[...String(id)].reduce((v,ch)=>(v*31+ch.charCodeAt(0))%997,7)/997;return Math.min(.85,Math.max(0,clock)/720*(.75+.5*h));};
  // Crowd excitement: start, finish and caution restarts lift everyone; otherwise it follows the cars.
  const state0Excite=extras=>typeof state==='string'&&(state==='countdown'||state==='finished')?1:.75;
  gl.useProgram(sp);gl.uniform1i(skyLocs.uGrain,0);gl.useProgram(program);
  function drawSky(R,U,F,tx,ty,atmo,clock,raw){gl.disable(gl.DEPTH_TEST);gl.useProgram(sp);attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.disableVertexAttribArray(wheelAttr);gl.disableVertexAttribArray(materialAttr);if(aoAttr>=0)gl.disableVertexAttribArray(aoAttr);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.enableVertexAttribArray(sa);gl.vertexAttribPointer(sa,2,gl.FLOAT,false,8,0);
   gl.uniform3fv(skyLocs.uR,R);gl.uniform3fv(skyLocs.uU,U);gl.uniform3fv(skyLocs.uF,F);gl.uniform2f(skyLocs.uTan,tx,ty);gl.uniform3fv(skyLocs.uSun,norm(atmo.light));gl.uniform3fv(skyLocs.uSunColor,atmo.lightColor);gl.uniform1f(skyLocs.uExposure,exposureOf(atmo));gl.uniform1f(skyLocs.uRaw,raw?1:0);gl.uniform1f(skyLocs.uTime,clock||0);
   gl.uniform3fv(skyLocs.uSkyLow,atmo.skyLow);gl.uniform3fv(skyLocs.uSkyHigh,atmo.skyHigh);gl.uniform3fv(skyLocs.uCloud,atmo.cloud);gl.uniform1f(skyLocs.uStars,atmo.stars);gl.uniform1f(skyLocs.uOvercast,atmo.overcast||0);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(sa);}
  function atmoUniforms(atmo){gl.uniform2f(locs.uWear,0,0);gl.uniform3fv(locs.uLight,atmo.light);gl.uniform3fv(locs.uLightColor,atmo.lightColor);gl.uniform1f(locs.uAmbient,atmo.ambient);gl.uniform3fv(locs.uEnvLow,atmo.envLow);gl.uniform3fv(locs.uEnvHigh,atmo.envHigh);gl.uniform3fv(locs.uFogColor,atmo.fog);gl.uniform2fv(locs.uFogRange,atmo.fogRange);gl.uniform3fv(locs.uGrade,atmo.grade);gl.uniform1f(locs.uWet,rain?1:0);gl.uniform1f(locs.uExposure,exposureOf(atmo));}
  // ---- Environment cube map: the real surroundings (stands, buildings, sky) rendered around the player, one face at a time ----
  const ENV_SIZE=128,ENV_FACES=[[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]];
  const envDummy=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);for(let f=0;f<6;f++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+f,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([90,110,130,255]));gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(locs.uEnvMap,4);
  let envTex=null,envFb=null,envBroken=false,envFace=0,envReady=0,envTick=0,envTrack='';
  function envSetup(){if(envTex||envBroken)return envTex;try{const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,tex);for(let f=0;f<6;f++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+f,0,gl.RGBA,ENV_SIZE,ENV_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_CUBE_MAP,k,v);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);gl.activeTexture(gl.TEXTURE0);
    const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,ENV_SIZE,ENV_SIZE);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){envBroken=true;return null;}envTex=tex;envFb=fb;return tex;}catch(e){envBroken=true;return null;}}
  function updateEnv(center,atmo,clock,count){if(!envSetup())return false;gl.bindFramebuffer(gl.FRAMEBUFFER,envFb);gl.viewport(0,0,ENV_SIZE,ENV_SIZE);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);gl.activeTexture(gl.TEXTURE0);
   const eye=[center[0],center[1]+1.4,center[2]],proj=perspective(Math.PI/2,1,.5,1450);proj[0]=-proj[0];const far=new Float32Array(proj);far[10]=-9001/8999;far[14]=-18000/8999;
   for(let k=0;k<count;k++){const face=envFace;envFace=(envFace+1)%6;const [dir,up]=ENV_FACES[face],target=[eye[0]+dir[0],eye[1]+dir[1],eye[2]+dir[2]];
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+face,envTex,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const z=norm(sub(eye,target)),xx=norm(cross(z,up)),y=cross(xx,z);drawSky([-xx[0],-xx[1],-xx[2]],y,dir,1,1,atmo,clock,true);
    gl.enable(gl.DEPTH_TEST);gl.useProgram(program);bindSurfaceUniforms(null,clock);atmoUniforms(atmo);gl.uniform1f(locs.uRaw,1);gl.uniform1f(locs.uEnvOn,0);gl.uniformMatrix4fv(locs.uView,false,look(eye,target,up));gl.uniform3fv(locs.uEye,new Float32Array(eye));
    if(track.backdrop){gl.uniformMatrix4fv(locs.uProjection,false,far);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);draw(track.backdrop,identity());gl.depthMask(true);gl.enable(gl.DEPTH_TEST);}
    gl.uniformMatrix4fv(locs.uProjection,false,proj);draw(track,identity());}
   gl.uniform1f(locs.uRaw,0);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envTex);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envDummy);gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return true;}
  // ---- Bloom (high quality): bright areas blurred at quarter resolution and screened over the image ----
  const bloomFrag='precision mediump float;varying vec2 uv;uniform sampler2D uScene;uniform vec2 uTexel;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec3 s=texture2D(uScene,uv+vec2(float(i),float(j))*uTexel).rgb;c+=s*smoothstep(.72,.98,dot(s,vec3(.299,.587,.114)));}gl_FragColor=vec4(c/9.,1.);}';
  const bp=gl.createProgram();gl.attachShader(bp,shader(gl.VERTEX_SHADER,skyVertex));gl.attachShader(bp,shader(gl.FRAGMENT_SHADER,bloomFrag));gl.linkProgram(bp);const bloomOk=gl.getProgramParameter(bp,gl.LINK_STATUS),bpa=gl.getAttribLocation(bp,'p'),bloomLocs={uScene:gl.getUniformLocation(bp,'uScene'),uTexel:gl.getUniformLocation(bp,'uTexel')};let bloomT=null;
  function bloomTarget(w,h){w=Math.max(1,w>>2);h=Math.max(1,h>>2);if(bloomT&&bloomT.w===w&&bloomT.h===h)return bloomT;if(bloomT){gl.deleteFramebuffer(bloomT.fb);gl.deleteTexture(bloomT.tex);bloomT=null;}
   const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);
   const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok)return null;bloomT={fb,tex,w,h};return bloomT;}
  const postFrag='precision mediump float;varying vec2 uv;uniform sampler2D uScene;uniform vec2 uTexel;uniform float uBlur;uniform float uVignette;uniform sampler2D uBloomTex;uniform vec2 uBloomTexel;uniform float uBloom;vec3 tap(vec2 p){return texture2D(uScene,p).rgb;}void main(){vec2 q=uv;vec3 L=vec3(.299,.587,.114);vec3 nw=tap(q+vec2(-1.,-1.)*uTexel),ne=tap(q+vec2(1.,-1.)*uTexel),sw=tap(q+vec2(-1.,1.)*uTexel),se=tap(q+vec2(1.,1.)*uTexel),m=tap(q);float lNW=dot(nw,L),lNE=dot(ne,L),lSW=dot(sw,L),lSE=dot(se,L),lM=dot(m,L);float lMin=min(lM,min(min(lNW,lNE),min(lSW,lSE))),lMax=max(lM,max(max(lNW,lNE),max(lSW,lSE)));vec2 dir=vec2(-((lNW+lNE)-(lSW+lSE)),((lNW+lSW)-(lNE+lSE)));float red=max((lNW+lNE+lSW+lSE)*.03125,1./128.);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+red),-8.,8.)*uTexel;vec3 A=.5*(tap(q+dir*(1./3.-.5))+tap(q+dir*(2./3.-.5)));vec3 B=A*.5+.25*(tap(q-dir*.5)+tap(q+dir*.5));float lB=dot(B,L);vec3 c=(lB<lMin||lB>lMax)?A:B;if(uBlur>.001){vec2 d=q-vec2(.5,.54);float w=uBlur*smoothstep(.2,.62,length(d))*mix(.2,1.,smoothstep(.12,.4,q.y));if(w>.001){vec3 acc=c;for(int i=1;i<6;i++)acc+=tap(q-d*w*float(i)*.018);c=acc/6.;}}if(uBloom>0.){vec2 t=uBloomTexel;vec3 b=texture2D(uBloomTex,q).rgb*.2;b+=(texture2D(uBloomTex,q+vec2(t.x*2.5,0.)).rgb+texture2D(uBloomTex,q-vec2(t.x*2.5,0.)).rgb+texture2D(uBloomTex,q+vec2(0.,t.y*2.5)).rgb+texture2D(uBloomTex,q-vec2(0.,t.y*2.5)).rgb)*.12;b+=(texture2D(uBloomTex,q+t*4.).rgb+texture2D(uBloomTex,q-t*4.).rgb+texture2D(uBloomTex,q+vec2(t.x,-t.y)*4.).rgb+texture2D(uBloomTex,q+vec2(-t.x,t.y)*4.).rgb)*.08;c=1.-(1.-c)*(1.-clamp(b*uBloom*2.2,0.,1.));}c*=mix(1.-uVignette,1.,(1.-smoothstep(.3,.85,length((q-.5)*vec2(1.15,1.)))));gl_FragColor=vec4(c,1.);}';
  const pp=gl.createProgram();gl.attachShader(pp,shader(gl.VERTEX_SHADER,skyVertex));gl.attachShader(pp,shader(gl.FRAGMENT_SHADER,postFrag));gl.linkProgram(pp);const postOk=gl.getProgramParameter(pp,gl.LINK_STATUS);const pa=gl.getAttribLocation(pp,'p'),postLocs=Object.fromEntries(['uScene','uTexel','uBlur','uVignette','uBloomTex','uBloomTexel','uBloom'].map(n=>[n,gl.getUniformLocation(pp,n)]));
  let fbo=null,postBroken=!postOk;
  function postTarget(w,h){if(fbo&&fbo.w===w&&fbo.h===h)return fbo;if(fbo){gl.deleteFramebuffer(fbo.fb);gl.deleteTexture(fbo.tex);gl.deleteRenderbuffer(fbo.depth);fbo=null;}
   const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);
   const depth=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
   const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){postBroken=true;return null;}fbo={fb,tex,depth,w,h};return fbo;}
  function finishPost(target,extras,clock=0){const atmoNow=atmosphere(),bloomAmt=bloomOk?(atmoNow.bloom??.3)*(rain?.8:1):0,bt=bloomAmt>0?bloomTarget(target.w,target.h):null;if(bt){gl.bindFramebuffer(gl.FRAMEBUFFER,bt.fb);gl.viewport(0,0,bt.w,bt.h);gl.disable(gl.DEPTH_TEST);gl.useProgram(bp);attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.disableVertexAttribArray(wheelAttr);gl.disableVertexAttribArray(materialAttr);if(aoAttr>=0)gl.disableVertexAttribArray(aoAttr);gl.disableVertexAttribArray(partAttr);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,target.tex);gl.uniform1i(bloomLocs.uScene,1);gl.uniform2f(bloomLocs.uTexel,2/target.w,2/target.h);gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.enableVertexAttribArray(bpa);gl.vertexAttribPointer(bpa,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(bpa);gl.activeTexture(gl.TEXTURE0);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.useProgram(pp);attrs.forEach(a=>gl.disableVertexAttribArray(a));gl.disableVertexAttribArray(wheelAttr);gl.disableVertexAttribArray(materialAttr);if(aoAttr>=0)gl.disableVertexAttribArray(aoAttr);gl.disableVertexAttribArray(partAttr);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,target.tex);gl.uniform1i(postLocs.uScene,1);gl.uniform2f(postLocs.uTexel,1/target.w,1/target.h);gl.uniform1f(postLocs.uBlur,extras.blur||0);gl.uniform1f(postLocs.uVignette,extras.vignette??.22);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,bt?bt.tex:null);gl.uniform1i(postLocs.uBloomTex,5);gl.uniform2f(postLocs.uBloomTexel,bt?1/bt.w:0,bt?1/bt.h:0);gl.uniform1f(postLocs.uBloom,bt?bloomAmt:0);gl.activeTexture(gl.TEXTURE1);
   gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(pa);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);gl.useProgram(program);}
  const cameraMotion=createCameraMotion(),suspension=createBodyMotion(),rivalSuspensions=new Map();
  const wingStates=new Map();
  function wingPose(id,active,clock){const old=wingStates.get(id);const dt=old&&clock>=old.clock?Math.min(.1,clock-old.clock):0;const value=old&&clock>=old.clock?old.value+(Number(active)-old.value)*(1-Math.exp(-dt*9)):0;wingStates.set(id,{value,clock});return value;}
  let roadRubber=null,rubberTrack='',seenRubberEpoch=-1,rubberUploadClock=-Infinity;
  function updateRoadRubber(d,lane,velocity,cars,clock,pit,extras){
   if(!roadRubber||rubberTrack!==trackId){roadRubber=createRoadRubber(TOTAL,sd=>OvalTracks.definitions[trackId].urban||OvalTracks.definitions[trackId].half?OvalTracks.boundary(sd):18);rubberTrack=trackId;seenRubberEpoch=rubberEpoch;rubberUploadClock=-Infinity;}
   if(seenRubberEpoch!==rubberEpoch){roadRubber.reset();seenRubberEpoch=rubberEpoch;rubberUploadClock=-Infinity;}
   if(extras.rubberActive&&!extras.view){
    roadRubber.visit('player',d+startLine(),lane*14,velocity,pit<0&&!extras.playerInPit);
    for(const c of cars)roadRubber.visit(c.id,c.d+startLine(),c.x*14,c.speed,!c.pitPhase&&!c.removed&&!c.retired);
   }
   if(clock-rubberUploadClock<.5&&clock>=rubberUploadClock)return;
   rubberUploadClock=clock;
   // Only existing asphalt vertex colours change: no added polygons, textures or draw calls.
   gl.bindBuffer(gl.ARRAY_BUFFER,track.buffer);
   for(const patch of track.pavement||[]){
    const r=Math.floor(patch.d/roadRubber.step),end=Math.floor((patch.dd-.001)/roadRubber.step);
    if(!roadRubber.dirty.has(r)&&!roadRubber.dirty.has(end))continue;
    shadeRubberPatch(patch,roadRubber);
    gl.bufferSubData(gl.ARRAY_BUFFER,patch.begin*36,patch.data);
   }
   roadRubber.dirty.clear();
  }
  function render(d,lane,velocity,steering,camera,cars,paint='#ff8b08',yaw=0,clock=0,pit=-1,damage=null,debris=[],extras={}){const body=suspension.update(d,velocity,steering,clock,pit>=0,lane*14,yaw);const trackKey=trackId+'|'+atmoName+'|'+rain;if(builtTrack!==trackKey){freeMesh(track);track=upload(buildTrack());builtTrack=trackKey;lodStates.clear();clearFx();if(roadRubber){for(let r=0;r<roadRubber.rows;r++)roadRubber.dirty.add(r);rubberUploadClock=-Infinity;}}const aspect=canvas.width/canvas.height;
   const player=point(d,lane*14),{back,height}=drivingCamera(camera);
   const way=extras.reverse&&pit<0?-1:1;
   const close=camera==='close'&&way>0&&pit<0&&!extras.view?closeCameraFrame(d,lane*14,velocity,extras.fov||0):null;
   const eye=close?.eye||[player[0]-player[3]*back*way,player[1]+height-back*way*(player[6]||0),player[2]-player[4]*back*way];
   const target=close?null:point(d+(camera==='sky'?23:34)*way,lane*14*.6);
   const aim=close?.aim||[target[0],target[1]+(camera==='sky'?0:1.15),target[2]];
   const motionStrength=extras.motionStrength??0;
   const shake=pit<0&&camera!=='sky'&&!extras.view?(extras.shake||0)*motionStrength*.35:0;
   if(shake){
    eye[0]+=Math.sin(clock*47.3)*shake*.045;
    eye[1]+=Math.sin(clock*61.7+1.3)*shake*.05;
    aim[1]+=Math.sin(clock*39.1+.7)*shake*.035;
   }
   if(pit>=0){
    eye[0]=player[0]-player[3]*7+player[4]*6;
    eye[1]=player[1]+5.5;
    eye[2]=player[2]-player[4]*7-player[3]*6;
    aim[0]=player[0];aim[1]=player[1]+.6;aim[2]=player[2];
   }
   if(pit<0&&camera==='cockpit'){
    const direction=Math.atan2(player[3],player[4])+yaw;
    aim[0]=eye[0]+Math.sin(direction)*34;
    aim[2]=eye[2]+Math.cos(direction)*34;
   }
   const cam=cameraMotion.update(body,clock,camera,motionStrength,pit<0&&!extras.view&&camera!=='sky'&&!!extras.motionEnabled);
   eye[1]+=cam.heave;aim[1]+=cam.heave+Math.hypot(aim[0]-eye[0],aim[2]-eye[2])*Math.tan(cam.pitch);
   const heading=Math.atan2(aim[0]-eye[0],aim[2]-eye[2]),cameraUp=[Math.cos(heading)*Math.sin(cam.roll),Math.cos(cam.roll),-Math.sin(heading)*Math.sin(cam.roll)];
   if(extras.view){for(let i=0;i<3;i++){eye[i]=extras.view.eye[i];aim[i]=extras.view.aim[i];}}
   let mainProj;const atmo=atmosphere(),post=extras.quality==='high'&&!postBroken?postTarget(canvas.width,canvas.height):null;
   let shadowMatrix=null;const shadowCars=new Set();if((extras.quality==='high'||extras.quality==='medium')&&!shadowBroken){const list=[];list.push([playerShadowModel(paint),transform(player,pit>=0?0:steering*.06+yaw),wingPose('player',!!extras.wingBoost,clock)]);for(const c of cars){if(c.removed)continue;const p=point(c.d,c.x*14);if(extras.quality==='high'&&Math.hypot(p[0]-player[0],p[2]-player[2])<70&&shadowCars.add(c))list.push([rivalModel(c,1),transform(p,c.motion?.yaw||0),wingPose(c.id,!c.pitPhase&&c.boostUntil>clock,clock)]);}if(extras.pace)list.push([paceMesh,transform(point(extras.pace.d,extras.pace.x*14))]);shadowMatrix=renderShadows(player,list);}
   const envEvery=extras.quality==='high'?4:extras.quality==='medium'?12:0;let envOn=false;
   if(envEvery&&!envBroken){if(envTrack!==trackKey){envTrack=trackKey;envReady=0;}envTick++;const faces=envTick%envEvery===0?1:0;if(faces&&updateEnv(pit>=0?player:point(d+8,lane*14),atmo,clock,faces))envReady=Math.min(6,envReady+faces);envOn=envReady>=6;}
   if(post)gl.bindFramebuffer(gl.FRAMEBUFFER,post.fb);
   const fxDt=fxClock===null?0:Math.max(0,Math.min(.1,clock-fxClock));if(fxClock!==null&&clock<fxClock-.5)clearFx();fxClock=clock;
   updateRoadRubber(d,lane,velocity,cars,clock,pit,extras);
   gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);gl.clearColor(.2,.5,.9,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);mainProj=perspective(extras.view?2*Math.atan(Math.tan(extras.view.fov*Math.PI/360)*Math.max(1,1.35/aspect)):pit>=0?2*Math.atan(Math.tan(25*Math.PI/180)/Math.min(1,aspect)):2*Math.atan(Math.tan((close?.fov??(camera==='cockpit'?78+(extras.fov||0)*.6:65+speedFeel(velocity).fov+(extras.fov||0)))*Math.PI/360)*Math.max(1,1.35/aspect)),aspect,.15,1450);{const z=norm(sub(eye,aim)),xx=norm(cross(z,cameraUp)),y=cross(xx,z);drawSky(xx,y,[-z[0],-z[1],-z[2]],1/mainProj[0],1/mainProj[5],atmo,clock,false);}
   gl.enable(gl.DEPTH_TEST);gl.useProgram(program);bindSurfaceUniforms(shadowMatrix,clock);atmoUniforms(atmo);gl.uniform1f(locs.uRaw,0);gl.uniform3f(locs.uCrowd,player[0],player[2],state0Excite(extras));gl.uniform1f(locs.uCrowdTime,clock);gl.uniform1f(locs.uEnvOn,envOn?1:0);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envOn?envTex:envDummy);gl.activeTexture(gl.TEXTURE0);const view=look(eye,aim,cameraUp);gl.uniformMatrix4fv(locs.uView,false,view);gl.uniformMatrix4fv(locs.uProjection,false,mainProj);gl.uniform3fv(locs.uEye,new Float32Array(eye));if(track.backdrop){const far=new Float32Array(mainProj);far[10]=-9001/8999;far[14]=-18000/8999;gl.uniformMatrix4fv(locs.uProjection,false,far);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);draw(track.backdrop,identity());gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.uniformMatrix4fv(locs.uProjection,false,mainProj);}draw(track,identity());if(track.details){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);const visible=visibleDetails(track.details.batches,view,mainProj);if(visible.length)draw(track.details,identity(),0,1,undefined,-1,0,null,0,null,null,visible);if(track.shadows)draw(track.shadows,identity());if(skidMesh.count)draw(skidMesh,identity());gl.depthMask(true);gl.disable(gl.BLEND);}drawContactShadows(d,lane,pit>=0?0:steering*.06+yaw,eye,cars,pit,shadowMatrix,shadowCars);const windows=[],liveryLOD=extras.quality==='low'?-1:extras.quality==='medium'?0:1;
   for(const c of cars){if(c.removed)continue;const p=point(c.d,c.x*14);if(Math.hypot(p[0]-eye[0],p[2]-eye[2])>1100)continue;const model=transform(p,c.motion?.yaw||0);const range=Math.hypot(p[0]-eye[0],p[2]-eye[2]),key=c.phase??c,previous=lodStates.get(key);let level=previous??(range<65?0:range<180?1:2);if(range<55)level=0;else if(range>200)level=2;else if(level===0&&range>75||level===2&&range<160)level=1;lodStates.set(key,level);const car=rivalModel(c,level);setLivery(c.livery,(typeof CAR_LAYOUTS!=='undefined'&&CAR_LAYOUTS[c.layout]?.base)||c.color,c.id,sharedRivalMode()?CARG.marks.base:null);gl.uniform1f(locs.uSpin,Math.max(0,Math.min(1,((c.speed||0)-35)/140)));gl.uniform2f(locs.uWear,Math.min(1,Math.max(0,1-(c.tires??100)/100)),raceGrime(clock,c.id));let spring=rivalSuspensions.get(c.id);if(!spring){spring=createBodyMotion();rivalSuspensions.set(c.id,spring);}const rb=spring.update(c.d,c.speed||0,0,clock,!!c.pitPhase,c.x*14,c.motion?.yaw||0);const motion=[(c.d/.47)%(Math.PI*2),Math.max(-.14,Math.min(.14,((c.trafficTarget??c.x)-c.x)*.25)),rb.pitch,rb.roll];draw(car,model,1,1,motion,-1,rb.heave,c.bodyDamage,wingPose(c.id,!c.pitPhase&&c.boostUntil>clock,clock),rb.wheels,c.tireDirt||[c.axles?.front?.dirt||0,c.axles?.rear?.dirt||0,c.axles?.front?.grass||0,c.axles?.rear?.grass||0]);if(c.livery&&level<=liveryLOD&&!slotLivery())draw(liveryModel(c.livery),model,1,1,motion,-1,rb.heave,c.bodyDamage);if(level<2)windows.push({mesh:car.glass,model,motion,heave:rb.heave,dist:Math.hypot(p[0]-eye[0],p[2]-eye[2])});}
   gl.uniform2f(locs.uWear,0,0);gl.uniform1f(locs.uSpin,0);setLivery(null);if(extras.pace){const p=point(extras.pace.d,extras.pace.x*14),model=transform(p);draw(paceMesh,model,1);draw(barMesh,model);if(extras.pace.lights)draw(lampMeshes[Math.floor(clock*5)%2],model,1);}
   cockpitMirrorQuads=null;{const onboard=camera==='cockpit'&&pit<0;const base=transform(player,pit>=0?0:onboard?yaw:steering*.06+yaw),model=new Float32Array(base),car=playerModel(paint);if(pit>=0){if(extras.changeTires!==false)model[13]+=.13*Math.min(1,pit/.8,(8-pit)/.8);pitCrew(base,pit,extras.repair,clock,extras.changeTires!==false,extras.refueling!==false);}const motion=pit>=0?[0,0,0,0]:[(d/.47)%(Math.PI*2),steering*.16,onboard?0:body.pitch,onboard?0:body.roll];setLivery(extras.playerLivery,paint,'player');gl.uniform1f(locs.uHideHead,onboard?1:0);gl.uniform1f(locs.uBrake,extras.brakeGlow||0);gl.uniform1f(locs.uSpin,pit>=0?0:Math.max(0,Math.min(1,(velocity-35)/140)));gl.uniform2f(locs.uWear,Math.min(1,Math.max(0,1-(typeof tireCondition==='number'?tireCondition:100)/100)),raceGrime(clock,'player'));draw(car,model,1,1,motion,extras.changeTires===false?-1:pit,onboard?0:body.heave,damage,wingPose('player',!!extras.wingBoost,clock),body.wheels,extras.tireDirt);gl.uniform1f(locs.uHideHead,0);gl.uniform1f(locs.uBrake,0);if(onboard&&!extras.view){const VP=mul4(mainProj,look(eye,aim,cameraUp)),M=mul4(VP,model);const pr=q=>{const X=M[0]*q[0]+M[4]*q[1]+M[8]*q[2]+M[12],Y=M[1]*q[0]+M[5]*q[1]+M[9]*q[2]+M[13],W=M[3]*q[0]+M[7]*q[1]+M[11]*q[2]+M[15];return W>.02?[X/W*.5+.5,.5-Y/W*.5]:null;};cockpitMirrorQuads=[-1,1].map(sx=>{const M2=CARG.mirror,pts=[[sx*M2.x0,M2.y1,M2.z],[sx*M2.x1,M2.y1,M2.z],[sx*M2.x1,M2.y0,M2.z],[sx*M2.x0,M2.y0,M2.z]].map(pr);if(pts.some(p=>!p))return null;const byY=[...pts].sort((a,b)=>a[1]-b[1]),top=byY.slice(0,2).sort((a,b)=>a[0]-b[0]),bot=byY.slice(2).sort((a,b)=>a[0]-b[0]);return {tl:top[0],tr:top[1],br:bot[1],bl:bot[0],left:(top[0][0]+top[1][0])/2<.5};}).filter(Boolean);}gl.uniform1f(locs.uSpin,0);setLivery(null);gl.uniform2f(locs.uWear,0,0);if(extras.playerLivery&&!onboard)waveDriver(base,extras.cheer);if(extras.playerLivery&&!slotLivery())draw(liveryModel(extras.playerLivery),model,1,1,motion,-1,onboard?0:body.heave,damage);if(!onboard)windows.push({mesh:car.glass,model,motion,heave:body.heave,dist:0});}
   for(const bit of debris){const age=Math.max(0,clock-bit.born);if(age>=6)continue;const p=point(bit.d+bit.speed/3.6*.5*(1-Math.exp(-age*2)),bit.x*14+Math.sin(age*2)*.35);p[1]+=.1+Math.max(0,1.6*age-2*age*age);draw(debrisMesh,transform(p,Math.min(age,1)*3));}
   {const f=norm(sub(aim,eye)),R=norm(cross(f,[0,1,0])),U=cross(R,f);runFx(extras,fxDt,eye,R,U);}
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   if(extras.ghost){const g=extras.ghost,p=point(g.d,g.x*14);draw(playerModel(paint),transform(p,g.yaw||0),1,.28,[(g.d/.47)%(Math.PI*2),0,0,0]);}
   if(smokeMesh.count)draw(smokeMesh,identity());
   for(const win of windows.sort((a,b)=>b.dist-a.dist))draw(win.mesh,win.model,1,.38,win.motion,-1,win.heave||0);
   if(sparkMesh.count){gl.blendFunc(gl.SRC_ALPHA,gl.ONE);draw(sparkMesh,identity());gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
   gl.depthMask(true);gl.disable(gl.BLEND);
   if(post)finishPost(post,extras,clock);
  }
  return {render,getCockpitMirrors:()=>cockpitMirrorQuads,getSuspension:()=>suspension.state,triangles:track.count/3};
 }
 return {carTransform,projectedCarShadow,drivingCamera,closeCameraFrame,speedFeel,visibleDetails,createRoadRubber,shadeRubberPatch,resetRoadRubber,create,point,look,perspective,buildTrack,makeCar,setTrack,setAtmosphere,curvature,bank,createBodyMotion,wheelContacts,createCameraMotion};
})();
