'use strict';
/* Player chassis and tyres: fuel weight, grip shared between braking and cornering, grip that falls away
   past the limit, weight transfer, lift/brake oversteer and tyre temperature. Axle temperature and wear are shared with AI cars. */
const chassis={axles:null,rearSlide:0,temp:72,long:0,shift:0,prevSpeed:0,rearSlip:0,load:0,brake:0,coldTires:false,hotWarned:false};
const clampValue=(v,a,b)=>Math.max(a,Math.min(b,v));
const smoothStep=t=>{t=clampValue(t,0,1);return t*t*(3-2*t);};

function resetChassis(){Object.assign(chassis,{axles:newAxleTires(),rearSlide:0,temp:72,long:0,shift:0,prevSpeed:ROLL_SPEED,rearSlip:0,load:0,brake:0,coldTires:false,hotWarned:false});}
// Full tank adds about 11% to the car: slower to accelerate and stop, less downforce per kilo.
function playerMass(){return 1+.11*clampValue(fuel,0,100)/100;}
function brakeMassFactor(){return 1/(1+(playerMass()-1)*.8);}
// Friction circle: hard braking (and full throttle at low speed) leaves less grip for the corner.
function gripShare(brakeAmt,gasAmt){const b=brakeAmt*.62,t=gasAmt*Math.max(0,.45-speed/600);return Math.sqrt(Math.max(.15,1-b*b-t*t));}
// Cold tyres lose up to 14%, the window is 88-108 °C, overheating costs .5% per degree.
function axleTempGrip(t){return t<50?.86:t<88?.86+.14*(t-50)/38:t<=108?1:Math.max(.8,1-(t-108)*.005);}
function newAxleTires(temp=72){return {front:{temp,condition:100,dirt:0,grass:0},rear:{temp,condition:100,dirt:0,grass:0}};}
function resetAxleTires(axles,temp=58){for(const axle of Object.values(axles))Object.assign(axle,{temp,condition:100,dirt:0,grass:0});}
function playerAxles(){return chassis.axles??=newAxleTires();}
function axleAverage(axles,key){return (axles.front[key]+axles.rear[key])/2;}
function axleGrip(axle){return tireDirtGrip(axle)*axleTempGrip(axle.temp)*(.68+.32*axle.condition/100);}
function tireTempGrip(){return axleTempGrip(playerAxles().front.temp)*tireDirtGrip(playerAxles().front,handlingProfile().oversteer);}
function rearDriveFactor(){return (.85+.15*axleTempGrip(playerAxles().rear.temp)*(.68+.32*playerAxles().rear.condition/100))*tireDirtGrip(playerAxles().rear,handlingProfile().oversteer);}
function stepAxleTires(axles,dt,vKmh,load,brake,throttle,slide){
 const v=Math.max(0,vKmh)/3.6,corner=Math.max(0,load),slipping=Math.abs(slide),ambient=raceWet?16:raceTime==='night'?24:raceTime==='dusk'?27:31;
 for(const [key,axle] of Object.entries(axles)){
  const effort=key==='front'?brake*.9:throttle*Math.max(0,1-vKmh/260)*.65;
  const heat=v*.012+corner*v*.022+slipping*1.8+effort*v*.035,cool=(axle.temp-ambient)*(.012+v*.00018)*(raceWet?1.6:1);
  axle.temp=clampValue(axle.temp+(heat-cool)*dt,ambient,160);
  axle.condition=clampValue(axle.condition-v*dt/LENGTH*(14+Math.min(8,Math.max(0,corner-.85)*8)+Math.min(25,slipping*12)+effort*3),0,100);
 }
}
// Contamination follows the surface under each axle's two tyres, including yaw.
function tireSurface(d,lateral,inPit=false){
 if(inPit)return 0;
 const def=OvalTracks.definitions[selectedTrack],raw=d+OvalTracks.startLine(),length=def.length,sd=((raw%length)+length)%length;
 if(def.urban)return 0;
 const pit=OvalTracks.pit(selectedTrack);
 if(lateral<0&&sd>=pit.paveStart&&sd<=pit.paveEnd&&lateral>=-35)return 0;
 if(Math.abs(lateral)<=18)return 0; // asphalt apron and kerbs remain clean
 if(def.kind==='road'&&Math.abs(lateral)<OvalTracks.boundary(sd)-.4)return 1; // gravel
 return selectedTrack==='phoenix'?1:2; // dry earth or grass outside the paved footprint
}
function stepTireDirt(axles,dt,vKmh,d,lane,yaw=0,inPit=false){
 const metres=Math.max(0,vKmh)/3.6*Math.max(0,dt);if(!metres)return;
 for(const [key,z] of [['front',1.42],['rear',-1.34]]){
  const axle=axles[key];let dirty=0,grass=0;
  for(const side of [-1.08,1.08]){const along=z*Math.cos(yaw)-side*Math.sin(yaw),across=lane*14+side*Math.cos(yaw)+z*Math.sin(yaw),surface=tireSurface(d+along,across,inPit);if(surface){dirty+=.5;if(surface===2)grass+=.5;}}
  const old=clampValue(axle.dirt||0,0,1);
  if(dirty){axle.dirt=1-(1-old)*Math.exp(-metres*dirty/22);const mix=1-Math.exp(-metres*dirty/12);axle.grass=(axle.grass||0)+(grass/dirty-(axle.grass||0))*mix;}
  else axle.dirt=Math.max(0,old-metres/210);
 }
}
function tireDirtGrip(axle,assist=1){return 1-clampValue(axle?.dirt||0,0,1)*(.035+.065*clampValue(assist,0,1));}
function tireDirtVisual(axles){return [axles?.front?.dirt||0,axles?.rear?.dirt||0,axles?.front?.grass||0,axles?.rear?.grass||0];}
function tireTempColor(){const t=chassis.temp;return t<75?'#7fc8ff':t<=110?'#6dffbb':'#ff7a5c';}
// Past the limit the tyre slides: available grip drops, so an overdriven car keeps sliding wider.
function slideFalloff(tire,structural){
 if(tire.load<=1)return;
 const fall=1-.18*smoothStep((tire.load-1)/.6),capacity=tire.capacity*structural,lateral=tire.load*capacity;
 tire.excess=Math.max(tire.excess,lateral-capacity*fall);tire.grip=Math.max(.28,Math.min(1,fall/tire.load));
}
// Weight transfer from the car's own acceleration; returns +1 when the load is fully on the front axle.
function chassisStep(dt,tire,k,brakeAmt){
 const accel=(speed-chassis.prevSpeed)/3.6/Math.max(dt,1e-4);chassis.prevSpeed=speed;
 chassis.long+=(clampValue(accel,-40,20)-chassis.long)*(1-Math.exp(-dt*6));
 chassis.shift=clampValue(-chassis.long/30,-1,1);chassis.load=tire.load;chassis.brake=brakeAmt;
 // Braking or lifting mid-corner unloads the rear: past a threshold the tail steps out into the turn.
 const risk=handlingProfile().oversteer;
 const axles=playerAxles(),imbalance=Math.max(0,axleGrip(axles.front)-axleGrip(axles.rear));
 const rearTarget=clampValue(imbalance*Math.max(0,tire.load-.7)*5*risk,0,1);chassis.rearSlide+=(rearTarget-chassis.rearSlide)*(1-Math.exp(-dt*4));
 if(risk&&speed>140&&!playerMotion.time&&chassis.shift>.35&&tire.load>.95)chassis.rearSlip+=dt*(chassis.shift-.35)*(tire.load-.95)*8*risk;
 else if(chassis.rearSlide>.45&&speed>100&&!playerMotion.time)chassis.rearSlip+=dt*(chassis.rearSlide-.45)*risk;
 else chassis.rearSlip*=Math.exp(-3*dt);
 if(chassis.rearSlip>.25){setSpin(playerMotion,Math.sign(k)||-1,6+chassis.rearSlip*20);chassis.rearSlip=0;notify('TRASEIRA ESCAPOU · CONTRAESTERCE');}
 return chassis.shift;
}
// Tyre temperature: rolling, cornering load, sliding and braking heat it; speed and air cool it.
function dynamicsStep(dt){
 if(pitPhase==='service'){if(typeof playerService==='undefined'||!playerService||playerService.tires){chassis.coldTires=true;chassis.hotWarned=false;}return;}
 if(pitPhase)return;
 const v=speed/3.6;chassis.temp=axleAverage(playerAxles(),'temp');
 // Brake discs: heat with braking effort at speed, glow fades within a couple of seconds.
 chassis.brakeHeat=clampValue((chassis.brakeHeat||0)+(chassis.brake*v/80*2.4-(chassis.brakeHeat||0)*.9)*dt,0,1);
 if(chassis.coldTires&&speed>80){chassis.coldTires=false;notify('PNEUS NOVOS FRIOS · ESQUENTE COM CUIDADO');}
 if(chassis.temp>118&&!chassis.hotWarned){chassis.hotWarned=true;notify('PNEUS SUPERAQUECIDOS · ALIVIE');}
 if(chassis.temp<108)chassis.hotWarned=false;
}
