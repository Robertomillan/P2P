'use strict';
/* Main WebGL shader pair (world, cars, crowd, particles), moved out of engine3d.js in v114 so it can be read
   and reviewed. engine3d.js prepends the car-geometry #defines (CAR_GEOM in reference-car.js) before compiling. */
const PTP_SHADERS={vertex:`attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec3 aWheel;
attribute float aMaterial;
attribute float aPart;
attribute vec2 aDecal;
attribute float aAO;
uniform float uClock;
uniform vec4 uDamage;
uniform vec3 uLivSec;
uniform vec3 uLivBase;
uniform vec3 uLivAcc;
uniform vec3 uLivHelm;
uniform vec3 uPaint;
uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProjection;
uniform vec4 uMotion;
uniform float uPit;
uniform float uHeave;
uniform vec4 uWheelHeights;
uniform float uWingOpen;
uniform mat4 uLightMatrix;
uniform vec3 uCrowd;
uniform float uCrowdTime;
varying vec3 vColor;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec2 vInfo;
varying vec4 vUV;
varying vec4 vShadow;
varying float vWheel;
varying float vPaint;
varying float vAO;
vec3 rx(vec3 p,float a){
 float c=cos(a),s=sin(a);
 return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
}
vec3 ry(vec3 p,float a){
 float c=cos(a),s=sin(a);
 return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
}
vec3 rz(vec3 p,float a){
 float c=cos(a),s=sin(a);
 return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
}
void main(){
 vec3 p=aPosition,n=aNormal;
 if(aMaterial>15.5&&aMaterial<16.5)p.y=.08+(p.y-.08)*(.42+.58*(.5+.5*sin(uClock*1.7+p.x*.027+p.z*.027)));
 if(aPart>2.1&&aPart<2.3){
  vec3 hinge=FLAP_HINGE;
  p=rx(p-hinge,uWingOpen*.95)+hinge;
  n=rx(n,uWingOpen*.95);
 }
 float damage=0.;
 if(aPart>.5&&aPart<1.5)damage=uDamage.x;
 else if(aPart<2.5&&aPart>1.5)damage=uDamage.y;
 else if(aPart<3.5&&aPart>2.5)damage=uDamage.z;
 else if(aPart>3.5)damage=uDamage.w;
 if(aPart>.5&&aPart<2.5){
  if(damage>=.99){
   p=vec3(0.,.2,aPart<1.5?2.1:-2.);
  }
  else{
   p.y-=abs(p.x)*damage*.28;
   p.z+=p.x*damage*.18;
  }
 }
 else if(aPart>2.5){
  p.x*=1.-damage*.32;
  p.y-=damage*.09*(.5+.5*sin(p.z*19.));
 }
 if(aWheel.z>.5){
  vec3 center=vec3(aWheel.x,WY,aWheel.y);
  p=rx(p-center,uMotion.x);
  n=rx(n,uMotion.x);
  float steer=aWheel.y>0.?uMotion.y:0.;
  p=ry(p,steer)+center;
  n=ry(n,steer);
  p.y+=aWheel.y>0.?(aWheel.x<0.?uWheelHeights.x:uWheelHeights.y):(aWheel.x<0.?uWheelHeights.z:uWheelHeights.w);
  if(uPit>=0.){
   float pull=smoothstep(1.6,3.,uPit)*(1.-smoothstep(4.2,5.8,uPit));
   p.x+=sign(aWheel.x)*pull*.72;
  }
 }
 else{
  p=rz(rx(p-vec3(0.,.49,0.),uMotion.z),uMotion.w)+vec3(0.,.49,0.);
  n=rz(rx(n,uMotion.z),uMotion.w);
  p.y+=uHeave;
 }
 vec4 world=uModel*vec4(p,1.0);
 if(aMaterial>7.28&&aMaterial<7.4){
  float ph=(aMaterial-7.3)*700.;
  float near=1.-smoothstep(30.,170.,distance(world.xz,uCrowd.xy));
  float hop=max(0.,sin(uCrowdTime*(4.+mod(ph,2.7))+ph));
  world.y+=hop*hop*(.04+.18*near*uCrowd.z);
 }
 vec4 eye=uView*world;
 vec3 ac=aColor;
 if(distance(aColor,MARK_SEC)<.004)ac=uLivSec;
 else if(distance(aColor,MARK_ACC)<.004)ac=uLivAcc;
 else if(distance(aColor,MARK_HELM)<.004)ac=uLivHelm;
 else if(distance(aColor,MARK_BASE)<.004)ac=uLivBase;
 vPaint=1.-step(.004,distance(aColor,uPaint));
 vColor=mix(ac,vec3(.08,.10,.12),damage*.62);
 vNormal=mat3(uModel)*n;
 vWorld=world.xyz;
 vLocal=aPosition;
 vUV=vec4(world.xz*.65,aDecal);
 vInfo=vec2(-eye.z,aMaterial);
 vShadow=uLightMatrix*world;
 vWheel=aWheel.z;
 vAO=aAO;
 gl_Position=uProjection*eye;
}
`,fragment:`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vColor;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec2 vInfo;
varying vec4 vUV;
varying vec4 vShadow;
varying float vWheel;
varying float vPaint;
varying float vAO;
uniform vec3 uEye;
uniform float uGloss;
uniform float uCarSurface;
uniform float uAlpha;
uniform sampler2D uGrain;
uniform sampler2D uDecals;
uniform sampler2D uShadowMap;
uniform vec3 uLight;
uniform vec3 uLightColor;
uniform float uAmbient;
uniform vec3 uEnvLow;
uniform vec3 uEnvHigh;
uniform vec3 uFogColor;
uniform vec2 uFogRange;
uniform vec3 uGrade;
uniform float uWet;
uniform float uShadowOn;
uniform float uNight;
uniform float uBrake;
uniform vec4 uTireDirt;
uniform float uRainLight;
uniform float uClock;
uniform vec4 uTunnel;
uniform float uUrban;
uniform float uExposure;
uniform float uRaw;
uniform samplerCube uEnvMap;
uniform float uEnvOn;
uniform vec2 uWear;
uniform sampler2D uDetail;
uniform float uSpin;
uniform float uHideHead;
uniform vec4 uLivery;
uniform vec4 uNum;
uniform vec3 uNumCol;
uniform sampler2D uLogos;
uniform vec3 uPatSec;
uniform vec3 uPatAcc;
vec3 filmic(vec3 c){
 vec3 x=max(c,0.);
 x=x*x*uExposure;
 x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
 return mix(clamp(c,0.,1.),sqrt(clamp(x,0.,1.)),.65);
}
vec3 grade(vec3 c){
 if(uRaw>.5)return c;
 c=filmic(c);
 c*=uGrade.z;
 float l=dot(c,vec3(.299,.587,.114));
 c=mix(vec3(l),c,uGrade.y);
 return (c-.5)*uGrade.x+.5;
}
float hash3(vec3 p){
 return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);
}
// Livery graphics in car space (x across, y up, z forward): sweep, two-tone, arrow, halftone fade.
vec3 liveryPaint(vec3 c,float depth){
 vec3 L=vLocal;
 float p=floor(uLivery.x+.5),aa=AA_WIDTH,ax=abs(L.x),sec=0.,acc=0.;
 if(p<.5){
  float e=L.y-(.56-.13*L.z);
  sec=1.-smoothstep(-aa,aa,e);
  acc=smoothstep(.024-aa,.024+aa,e)*(1.-smoothstep(.046-aa,.046+aa,e));
 }
 else if(p<1.5){
  float e=L.y-.44;
  sec=1.-smoothstep(-aa,aa,e);
  float sp=ax-(.045+.03*clamp(.6-L.z*.3,0.,1.));
  acc=(1.-smoothstep(-aa,aa,sp))*step(.5,L.y);
  acc=max(acc,smoothstep(.02-aa,.02+aa,e)*(1.-smoothstep(.036-aa,.036+aa,e)));
 }
 else if(p<2.5){
  float e=ax-max(0.,(2.55-L.z)*.17);
  acc=(1.-smoothstep(-aa,aa,e))*step(.75,L.z);
  float saw=L.z+.3-.26*abs(fract(L.y*2.6)-.5);
  sec=1.-smoothstep(-aa,aa,saw);
  acc=max(acc,smoothstep(-.03-aa,-.03+aa,saw)*(1.-smoothstep(-.012-aa,-.012+aa,saw)));
 }
 else{
  float f=clamp((.35-L.z)/2.,0.,1.);
  vec2 g=fract(vec2(L.z,L.y+ax*.6)*15.)-.5;
  float r=length(g);
  sec=max(step(.97,f),1.-smoothstep(f*.72-aa*8.,f*.72+aa*8.,r));
  float e=L.y-.47;
  acc=1.-smoothstep(.009-aa,.009+aa,abs(e));
 }
 c=mix(c,uPatSec,sec);
 return mix(c,uPatAcc,acc);
}
// What a glossy surface reflects: sky above, the stadium ring at the horizon (floodlights at night), ground below.
vec3 envSky(vec3 r){
 vec3 sky=mix(uEnvLow,uEnvHigh,smoothstep(-.02,.6,r.y));
 float band=1.-smoothstep(0.,.14,abs(r.y-.04));
 float lamps=step(.92,fract(atan(r.z,r.x)*9.549))*step(.06,r.y)*(1.-step(.14,r.y))*uNight;
 vec3 stands=mix(uEnvLow*1.6+vec3(.04),vec3(1.,.97,.88)*1.4,lamps);
 return mix(r.y>0.?sky:uEnvLow*.55,stands,band*.8);
}
vec3 envColor(vec3 r){
 if(uEnvOn>.5)return textureCube(uEnvMap,r,1.).rgb;
 return envSky(r);
}
float unpackDepth(vec4 c){
 return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));
}
// Car shadows from the light-space depth map, 4-tap PCF.
float shadowAt(float bias){
 if(uShadowOn<.5)return 0.;
 vec3 s=vShadow.xyz/vShadow.w*.5+.5;
 if(s.x<.002||s.x>.998||s.y<.002||s.y>.998||s.z>=1.)return 0.;
 // Bilinear depth comparisons: four reads, continuous edges instead of four hard levels.
 vec2 grid=s.xy*1024.-.5,weight=fract(grid),uv=(floor(grid)+.5)/1024.;
 float o=1./1024.;
 float a=step(unpackDepth(texture2D(uShadowMap,uv))+bias,s.z);
 float b=step(unpackDepth(texture2D(uShadowMap,uv+vec2(o,0.)))+bias,s.z);
 float c=step(unpackDepth(texture2D(uShadowMap,uv+vec2(0.,o)))+bias,s.z);
 float d=step(unpackDepth(texture2D(uShadowMap,uv+vec2(o,o)))+bias,s.z);
 float edge=min(min(s.x,1.-s.x),min(s.y,1.-s.y));
 return mix(mix(a,b,weight.x),mix(c,d,weight.x),weight.y)*smoothstep(.002,.055,edge);
}
void main(){
 float depth=vInfo.x,mat=vInfo.y,fog=smoothstep(uFogRange.x,uFogRange.y,depth);
 if(uHideHead>.5&&uCarSurface>.5&&distance(vLocal,HEAD)<HEAD_R)discard;
 fog=max(fog,(1.-exp(-depth/2600.))*.35);
 vec3 viewDir=normalize(vWorld-uEye);
 vec3 fogC=uFogColor+uLightColor*pow(max(dot(viewDir,normalize(uLight)),0.),5.)*.2*(1.-uNight);
 if(mat>15.5&&mat<16.5){gl_FragColor=vec4(grade(mix(vColor*(.8+.2*sin(vWorld.y*3.-uClock*9.)),fogC,fog)),1.);return;}
 if(mat>13.5&&mat<14.5){
  vec3 view=normalize(uEye-vWorld);
  vec2 w=vWorld.xz;
  vec3 wn=normalize(vec3(.12*sin(w.x*.45+uClock*.8)+.05*cos(w.y*.8-uClock),1.,.1*cos(w.y*.36+uClock*.7)));
  float f=pow(1.-max(dot(wn,view),0.),3.);
  vec3 reflection=envColor(reflect(-view,wn));
  float sun=pow(max(dot(wn,normalize(normalize(uLight)+view)),0.),100.);
  vec3 water=mix(vColor*(uAmbient+.25),reflection,.3+.5*f)+uLightColor*sun*.7;
  gl_FragColor=vec4(grade(mix(water,fogC,fog)),1.);
  return;
 }
 if(mat>14.5&&mat<15.5){
  vec3 view=normalize(uEye-vWorld),n=normalize(vNormal);
  float f=pow(1.-abs(dot(n,view)),3.);
  vec3 glass=mix(vColor*.55,envColor(reflect(-view,n)),.35+.45*f);
  gl_FragColor=vec4(grade(mix(glass,fogC,fog)),1.);
  return;
 }
 if(mat>7.5){
  if(mat>12.5){
   vec3 bq=vNormal;
   float t=clamp(bq.y,0.,1.),u=bq.x,top=bq.z,kind=floor((mat-13.)*10.+.5);
   vec3 toEye=normalize(vec3(uEye.x-vWorld.x,0.,uEye.z-vWorld.z)),Lh=normalize(vec3(uLight.x,0.,uLight.z)+vec3(1e-4));
   float facing=max(dot(toEye,Lh),0.)*(1.-uNight),detail=1.-smoothstep(500.,1700.,depth),glow=0.;
   vec3 base=vColor;
   if(kind<1.5){
    float n=texture2D(uGrain,vec2(u*.0021,vWorld.y*.0032)).r*.6+texture2D(uGrain,vec2(u*.0067,vWorld.y*.01)).r*.4-.5;
    base*=(1.+n*1.5*(.4+.6*detail))*mix(.6,1.12,smoothstep(.5,1.,t));
   }
   else if(kind<3.5){
    float n=texture2D(uGrain,vec2(u*.0002,vWorld.y*.0004)).r*.55+texture2D(uGrain,vec2(u*.00065,vWorld.y*.0013)).r*.45-.5;
    float strata=texture2D(uGrain,vec2(u*.00007,vWorld.y*.00045)).r-.5,gully=texture2D(uGrain,vec2(u*.0016,vWorld.y*.00018)).r-.5;
    float scrub=texture2D(uGrain,vec2(u*.011,vWorld.y*.017)).r-.5;
    base*=(1.+n*1.5+strata*.9+gully*.6*detail+scrub*.9*detail)*mix(.66,1.12,t);
    base=mix(base,base*vec3(1.1,.97,.8),clamp(strata*3.+.35,0.,1.)*.55);
   }
   else{
    float hsh=fract(sin(top*12.9898)*43758.5453);
    base*=mix(.68,1.20,hsh);
    vec2 cell=vec2(u/2.8,vWorld.y/3.3),f=fract(cell);
    float win=step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.8)*step(vWorld.y,top-2.)*step(2.,vWorld.y);
    float on=step(.58,fract(sin(dot(floor(cell),vec2(12.99,78.23))+top)*43758.5453));
    float cover=mix(.26,win,detail);
    base=mix(base,mix(base*.4,uEnvHigh*.75,.5),cover*(1.-uNight)*.8);
    glow=mix(.11,win*on,detail)*uNight;
    base*=1.-.5*cover*uNight;
   }
   vec3 lit=base*(uAmbient+.24+.36*uLightColor*(.72+.56*facing));
   float f=.13+.57*smoothstep(1050.,4600.,depth);
   gl_FragColor=vec4(grade(mix(lit,fogC,f)+vec3(1.,.8,.52)*glow*1.3*(1.-f*.6)),1.);
   return;
  }
  if(mat>11.5){
   gl_FragColor=vec4(grade(mix(vColor,fogC,fog*.25)),1.);
   return;
  }
  if(mat>9.5){
   gl_FragColor=vec4(vColor,clamp(mat-10.,0.,1.));
   return;
  }
  vec3 lit=vColor*(uAmbient+.22+.42*uLightColor);
  gl_FragColor=vec4(grade(mix(lit,fogC,fog)),clamp(mat-8.,0.,1.));
  return;
 }
 if(mat>5.5&&mat<6.5){
  float fade=1.-smoothstep(100.,200.,depth);
  gl_FragColor=vec4(.035,.045,.065,clamp(vColor.r,0.,1.)*fade*(uShadowOn>.5?.55:1.));
  return;
 }
 vec3 n=normalize(vNormal),light=normalize(uLight),view=normalize(uEye-vWorld);
 float ndl=max(dot(n,light),0.),sh=shadowAt(.0006+.0014*(1.-ndl)),lit=1.-mix(.75,.42,uWet)*sh;
 float diffuse=ndl*lit,fresnel=pow(1.-max(dot(n,view),0.),4.);
 vec3 environment=envColor(reflect(-view,n))*mix(.45,1.,vAO);
 float nh=max(dot(n,normalize(light+view)),0.);
 float broad=pow(nh,24.)*lit;
 float sharp=pow(nh,mix(88.,24.,smoothstep(20.,180.,depth)))*(1.-smoothstep(30.,220.,depth)*.8)*lit;
 // Baked per-vertex ambient occlusion (reference-car.js bakeCarAO); 1 for meshes without it.
 float cavity=vAO;
 // Hemisphere illumination keeps upward faces open and undersides grounded.
 float skyFacing=clamp(n.y*.5+.5,0.,1.);
 float hemisphere=mix(.64,1.08,skyFacing);
 float ambient=uAmbient*hemisphere*(1.-.20*sh)*cavity;
 vec3 rgb=vColor*(ambient+.19*max(n.y,0.)+.49*diffuse*uLightColor);
 if(mat>.5&&mat<1.5){
  vec2 world=vWorld.xz;
  float nearA=1.-smoothstep(12.,76.,depth),midA=1.-smoothstep(40.,245.,depth);
  float gravel=step(1.35,mat),concrete=step(1.23,mat)*(1.-gravel);
  vec2 turned=mat2(.8,-.6,.6,.8)*world;
  vec3 fineTex=texture2D(uDetail,world*.46).rgb;
  vec3 mediumTex=texture2D(uDetail,turned*.091+.31).rgb;
  vec3 coarseTex=texture2D(uDetail,mat2(.28,.96,-.96,.28)*world*.019+.67).rgb;
  float grain=texture2D(uGrain,world*mix(1.4,3.25,gravel)).r-.5;
  float nearDetail=mix(fineTex.r,fineTex.b,concrete)-.5;
  float mediumDetail=mix(mediumTex.r,mediumTex.b,concrete)-.5;
  float coarseDetail=mix(coarseTex.r,coarseTex.b,concrete)-.5;
  float relief=(grain*mix(.27,.78,gravel)+nearDetail*mix(1.06,.68,concrete))*nearA;
  rgb*=1.+relief*mix(1.,.63,concrete)+mediumDetail*mix(.74,.40,concrete)*midA+coarseDetail*mix(.48,.25,concrete);
  // Darker shallow pools share the material's broad texture instead of reflecting uniformly.
  float pooling=smoothstep(-.14,.14,mediumDetail*.50+coarseDetail*.76);
  float wet=uWet*mix(.54,.97,pooling)*mix(1.,.37,gravel);
  rgb*=mix(1.,.74,uNight)*(1.-wet*mix(.37,.22,concrete));
  float reflection=wet*(.09+.45*fresnel)*(1.-gravel*.53);
  rgb+=environment*(reflection+(1.-wet)*fresnel*.045);
  rgb+=uLightColor*sharp*wet*mix(.54,.30,concrete)*(1.-gravel*.67);
  rgb+=uLightColor*pow(nh,6.)*(1.-wet)*lit*.032;
 }
 else if(abs(mat-.48)<.012){
  float close=1.-smoothstep(12.,100.,depth);
  float abrasion=texture2D(uDetail,vWorld.xz*.53).b-.5;
  float chips=smoothstep(.06,.20,abrasion);
  rgb=mix(rgb,rgb*.62+vec3(.034),chips*.57*close);
  rgb*=1.-uWet*.22;
  rgb+=vColor*uNight*.09+environment*(.05+uWet*.15)*fresnel;
 }
 else if(abs(mat-.12)<.015){
  float close=1.-smoothstep(20.,130.,depth);
  float chips=smoothstep(.58,.78,texture2D(uGrain,vWorld.xz*2.4).r);
  rgb*=1.-chips*.36*close;
  rgb+=vColor*(.07+.24*uNight)*(1.-chips*.6*close);
  rgb+=uWet*environment*.12*fresnel;
 }
 else if(mat>.15&&mat<.45){
  vec2 tg=normalize(vec2(-n.z,n.x)+vec2(1e-4));
  float u=dot(vWorld.xz,tg),close=1.-smoothstep(18.,130.,depth);
  float pores=texture2D(uGrain,vec2(u*1.4,vWorld.y*1.4)).r-.5,stain=texture2D(uGrain,vec2(u*.035,vWorld.y*.3)).r-.5,streak=texture2D(uGrain,vec2(u*.45,vWorld.y*.025)).r-.5;
  float joint=(.5-abs(fract(u/6.)-.5))*6.,seam=1.-smoothstep(.015,.06,joint);
  float cw=texture2D(uDetail,vec2(u,vWorld.y)*.33).b-.5,cw2=texture2D(uDetail,vec2(u,vWorld.y)*.08+.4).b-.5;
  rgb*=1.+cw*.75*close+cw2*.45;
  rgb*=(1.+pores*.3*close+stain*.45+streak*.35)*(1.-.4*seam*close);
  if(mat>.28){
   float k=(mat-.3)/.09,rubs=texture2D(uGrain,vec2(u*.011,vWorld.y*2.4)).r+texture2D(uGrain,vec2(u*.05,vWorld.y*5.)).r*.35;
   float rub=smoothstep(.56,.68,rubs*.72+k*.06)*k;
   rgb=mix(rgb,vec3(.05,.05,.055)*(ambient+.25),rub*.75);
  }
  rgb*=1.-uWet*.22;
 }
 // Terrain uses the existing mipmapped grain at three scales; no extra geometry.
 else if(mat>1.5&&mat<1.8){
  float dry=step(1.65,mat);
  float patches=texture2D(uGrain,vWorld.xz*.0007).r-.5;
  float tufts=texture2D(uGrain,vWorld.xz*.045).r-.5;
  float close=1.-smoothstep(12.,85.,depth);
  float blades=texture2D(uGrain,vWorld.xz*vec2(.8,.28)).r-.5;
  rgb*=1.+patches*.85+tufts*.48*(1.-smoothstep(80.,260.,depth))+blades*.45*close;
  rgb=mix(rgb,rgb*vec3(1.12,.99,.82),max(0.,patches)*mix(.9,.3,dry));
  float g1=texture2D(uDetail,vWorld.xz*.55).g-.5,g2=texture2D(uDetail,mat2(.6,.8,-.8,.6)*vWorld.xz*.11+.2).g-.5;
  float nearG=1.-smoothstep(10.,70.,depth),midG=1.-smoothstep(40.,320.,depth);
  rgb*=1.+g1*1.1*nearG+g2*.8*midG;
  float mw=fract(dot(vWorld.xz,vec2(.707,.707))/10.),mow=smoothstep(.46,.54,mw)-smoothstep(.96,1.,mw);
  rgb*=mix(1.,mix(.93,1.07,mow),(1.-dry)*(1.-smoothstep(60.,420.,depth)*.6));
  float grassLuma=dot(rgb,vec3(.299,.587,.114));
  rgb=mix(rgb,vec3(grassLuma),.22*(1.-dry));
  rgb*=mix(.80,.91,dry)*mix(1.,.59,uNight);
  rgb*=1.-uWet*mix(.18,.24,dry);
 }
 else if(uAlpha<.9){
  rgb=mix(vColor*.35,environment,.48+fresnel*.35)+vec3(sharp*.8);
 }
 else if(mat>6.5){
  rgb=vColor*(ambient+.16*max(n.y,0.)+.49*diffuse*uLightColor);
  if(mat>7.05&&mat<7.25){
   // Seat plastic: gentle moulding bands and weathering, anchored in world space.
   float close=1.-smoothstep(15.,65.,depth);
   float wear=texture2D(uGrain,vec2(vWorld.x+vWorld.z,vWorld.y)*.12).r-.5;
   float ribs=.5+.5*cos(vWorld.y*32.);
   rgb*=1.+wear*.22*close-(1.-ribs)*.045*close;
  }
  if(mat>7.28&&uNight>.5){
   float fl=step(.9975,hash3(vec3(floor(vWorld.xz*.9),floor(uClock*7.))));
   rgb+=vec3(fl*3.);
  }
 }
 // Rain light: the rear LED flashes in the wet.
 else if(abs(mat-4.8)<.1){
  rgb=vColor*(.3+.4*diffuse)+vec3(1.,.08,.05)*uRainLight*1.8;
 }
 // Satin metal: tinted reflections dominate; broaden the highlight with distance.
 else if(abs(mat-5.)<.15){
  float metalF=.58+.42*fresnel;
  float spec=pow(nh,mix(70.,22.,smoothstep(8.,65.,depth)));
  rgb=vColor*(ambient*.38+.18*diffuse*uLightColor);
  rgb+=environment*vColor*metalF*.72*cavity;
  rgb+=uLightColor*vColor*(spec*.62+broad*.16)*lit;
 }
 // Brake disc: glows orange after hard braking.
 else if(abs(mat-4.4)<.15){
  rgb=vColor*(.28+.45*diffuse)+environment*.12+vec3(1.,.3,.04)*uBrake*1.8;
 }
 else if(abs(mat-4.)<.2){
  rgb+=vec3(broad*.035)+environment*fresnel*.06;
 }
 // Tyre rubber: matte, with sidewall lettering sampled in polar coordinates around the hub.
 else if(abs(mat-3.4)<.15){
  // Tread stays matte; the sidewall has only a broad, restrained rubber sheen.
  float sidewall=smoothstep(.13,.22,abs(abs(vLocal.x)-WX));
  rgb=vColor*(ambient+.62*diffuse*uLightColor);
  rgb+=environment*fresnel*mix(.012,.028,sidewall);
  rgb+=uLightColor*pow(nh,8.)*mix(.008,.026,sidewall)*lit;
  // Slick tyres retain a continuous tread, with fine rubber abrasion rather than road-car grooves.
  float tyreClose=1.-smoothstep(3.,16.,depth);
  float abrasion=texture2D(uGrain,vec2(vLocal.x*1.8,(vLocal.y+vLocal.z)*.65)).r-.5;
  float scuff=texture2D(uGrain,vec2(vLocal.x*.25,(vLocal.y+vLocal.z)*.12)).r-.5;
  rgb*=1.+(abrasion*.32+scuff*.18)*tyreClose;
  float graining=smoothstep(.55,.66,texture2D(uGrain,vec2(vLocal.x*3.2,(vLocal.y+vLocal.z)*1.7)).r);
  rgb=mix(rgb,vec3(.22,.22,.23)*(ambient+.5*diffuse*uLightColor),uWear.x*(1.-sidewall*.6)*(.45+.45*graining));
  float dirt=vLocal.z>0.?uTireDirt.x:uTireDirt.y,grass=vLocal.z>0.?uTireDirt.z:uTireDirt.w;
  float patch=.5+.25*sin(vLocal.z*41.+vLocal.y*29.)+.25*sin(vLocal.y*57.-vLocal.x*33.);
  float coating=dirt*(.3+.7*smoothstep(.2,.7,patch))*(1.-smoothstep(35.,100.,depth));
  vec3 soil=mix(vec3(.43,.34,.22),vec3(.30,.34,.15),grass);
  rgb=mix(rgb,soil*(ambient+.55*diffuse*uLightColor),coating*.8);
  float cz=vLocal.z>0.?WZF:WZR;
  vec2 q=vec2(vLocal.y-WY,vLocal.z-cz);
  float v=(length(q)-.338)/.072;
  if(v>0.&&v<1.&&abs(abs(vLocal.x)-WX)>.18&&depth<48.){
   float u=fract(-sign(vLocal.x)*atan(q.x,q.y)/6.2832*2.);
   vec4 t=texture2D(uDecals,vec2(u,.6875+(1.-v)*.0625));
   rgb=mix(rgb,t.rgb*(ambient+.3+.5*diffuse),t.a*(1.-smoothstep(26.,48.,depth))*(1.-.9*uSpin*step(.5,vWheel)));
   if(vWheel>.5)rgb+=vec3(.05)*uSpin*(1.-smoothstep(12.,25.,depth));
  }
 }
 // Resin-coated carbon: low reflectivity and a broad directional highlight.
 else if(abs(mat-3.)<.2){
  float close=1.-smoothstep(2.,9.,depth);
  float weave=.5+.5*sin(vLocal.x*150.+sin(vLocal.z*150.))*sin(vLocal.z*150.);
  float grain=(weave-.5)*.16*close;
  float resin=.025+.12*fresnel;
  rgb=vColor*(ambient+.13*max(n.y,0.)+.52*diffuse*uLightColor)*(1.+grain);
  rgb+=environment*resin*cavity*(1.+uWet*1.5);
  rgb+=uLightColor*(pow(nh,32.)*.11+sharp*.035)*lit*(1.+grain);
 }
 // Paint: pigmented base coat beneath a separate, neutral clear coat.
 else if(abs(mat-2.)<.2){
  float coatF=.04+.96*fresnel,coat=.06+.40*coatF;
  vec3 pc=vColor;
  if(vPaint>.5&&uLivery.x>-.5&&uCarSurface>.5)pc=liveryPaint(pc,depth);
  vec3 base=pc*(ambient+.17*max(n.y,0.)+.56*diffuse*uLightColor);
  // The varnish takes a little light from the base rather than simply adding white.
  rgb=base*(1.-coat*.45);
  rgb+=environment*coat*cavity*(.74+.26*skyFacing);
  float glint=pow(nh,mix(128.,38.,smoothstep(8.,85.,depth)));
  float paintClose=1.-smoothstep(2.,10.,depth);
  float finish=texture2D(uGrain,vec2(vLocal.x+vLocal.y,vLocal.z)*.8).r-.5;
  rgb*=1.+finish*.035*paintClose;
  // A narrow highlight traces the painted shell while the broad lobe preserves its colour.
  float clearCoat=glint*.38*(1.+finish*.16*paintClose)+broad*.065;
  rgb+=uLightColor*clearCoat*lit*cavity;
  if(uWet>.01&&uCarSurface>.5){
   float drops=step(.7,texture2D(uGrain,vLocal.xz*9.+vLocal.y*5.).r)*smoothstep(.2,.8,n.y)*(1.-smoothstep(4.,18.,depth));
   rgb*=1.-.1*uWet;
   rgb+=uWet*(environment*(.08+.25*fresnel)*cavity+uLightColor*pow(nh,60.)*.6*lit*drops);
  }
 }
 else{
  rgb+=uGloss*(environment*fresnel*.12+vec3(broad*.12));
 }
 // Soft sky/ground bounce is independent of the direct sun and costs no texture reads.
 vec3 bounce=mix(vec3(.085,.070,.055),mix(vec3(.12,.16,.21),vec3(.08,.10,.15),uNight),skyFacing);
 rgb+=vColor*bounce*(.45+.35*(1.-ndl))*cavity*(1.-uWet*.25);
 if(vUV.z>=9.5){
  float sl=floor((vUV.z-10.)*.5),s=clamp(vUV.z-10.-sl*2.,0.,1.),t=clamp(vUV.w,0.,1.);
  vec4 d=vec4(0.);
  if(sl>2.5&&sl<3.5){
   float nd=uNum.z,dg=uNum.y,ss=(s-.25)*2.;
   if(nd>1.5){
    dg=s<.5?uNum.x:uNum.y;
    ss=fract(s*2.);
   }
   if(nd>.5&&ss>0.&&ss<1.){
    vec4 g=texture2D(uLogos,vec2((floor(dg+.5)*102.+1.+ss*100.)/1024.,(898.+(1.-t)*124.)/1024.));
    vec3 oc=dot(uNumCol,vec3(.33))>.5?vec3(.04,.05,.07):vec3(.95);
    d=vec4((uNumCol*g.r+oc*g.g)/max(g.r+g.g,.001),g.a);
   }
  }
  else{
   float id=floor((sl<.5?uLivery.y:sl<1.5?uLivery.z:sl<2.5?uLivery.w:15.)+.5),col=mod(id,2.),row=floor(id*.5);
   d=texture2D(uLogos,vec2((col*512.+8.+s*496.)/1024.,(row*112.+8.+(1.-t)*96.)/1024.));
  }
  rgb=mix(rgb,d.rgb*(ambient+.25+.55*diffuse*uLightColor)+environment*fresnel*.25,d.a);
 }
 else if(vUV.z>=0.){
  vec4 d=texture2D(uDecals,vUV.zw);
  rgb=mix(rgb,d.rgb*(ambient+.25+.55*diffuse*uLightColor)+environment*fresnel*.25,d.a);
 }
 if(uCarSurface>.5&&uWear.y>.001&&((mat>1.8&&mat<3.2)||abs(mat-4.)<.15)){
  float gn=texture2D(uGrain,vLocal.xz*vec2(2.2,.9)+vLocal.y).r-.5;
  float grime=uWear.y*(1.-smoothstep(.25,1.05,vLocal.y))*clamp(.62+gn*2.2+(1.-smoothstep(-2.,-.3,vLocal.z))*.4,0.,1.);
  rgb=mix(rgb,vec3(.2,.17,.13)*(ambient+.45*diffuse*uLightColor),grime*.78);
  float marble=step(.655,texture2D(uGrain,vLocal.xz*7.+vLocal.y*3.).r)*uWear.y*(1.-smoothstep(.22,.7,vLocal.y))*(1.-smoothstep(4.,16.,depth));
  rgb=mix(rgb,vec3(.035),marble*.85);
 }
 if(uUrban>.5){
  vec2 axis=uTunnel.zw-uTunnel.xy,q=vWorld.xz-uTunnel.xy;
  float t=dot(q,axis)/dot(axis,axis),side=length(q-axis*t);
  if(t>0.&&t<1.&&side<10.7&&vWorld.y<8.2){
   float entry=smoothstep(0.,.06,t)*smoothstep(0.,.06,1.-t);
   float lamp=.5+.5*cos(t*length(axis)*.3927);
   rgb=mix(rgb,rgb*.35+vColor*vec3(.17,.15,.11)*lamp,entry);
  }
 }
 if(vWheel>.5&&uSpin>.01&&uCarSurface>.5){
  float czw=vLocal.z>0.?WZF:WZR;
  vec2 qw=vec2(vLocal.y-WY,vLocal.z-czw);
  float rw=length(qw);
  if(rw<.33&&abs(mat-3.4)>.15){
   float lum=dot(rgb,vec3(.3,.59,.11));
   vec3 disc=mix(vec3(lum),rgb,.2)*.78+vec3(.035);
   rgb=mix(rgb,disc*(.93+.07*sin(rw*140.)),uSpin*.95);
  }
 }
 float alpha=uAlpha<.9?min(.78,uAlpha+fresnel*.35):uAlpha;
 if(mat>6.5){
  alpha=1.-smoothstep(55.,180.,depth);
  if(alpha<.01)discard;
 }
 gl_FragColor=vec4(grade(mix(rgb,fogC,fog)),alpha);
}
`};
