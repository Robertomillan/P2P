'use strict';
function trafficAudioTargets(list,d,lateral,velocity,yaw,length){
 const origin=OvalTracks.point(d,lateral),a=Math.atan2(origin[3],origin[4])+yaw,tx=Math.sin(a),tz=Math.cos(a);
 return list.filter(c=>!c.removed&&!c.retired&&(c.fuel??100)>0&&Math.abs(((c.d-d+length/2)%length+length)%length-length/2)<90).map(c=>{
  const p=OvalTracks.point(c.d,c.x*14),dx=p[0]-origin[0],dz=p[2]-origin[2],side=dx*tz-dz*tx,forward=dx*tx+dz*tz,range=Math.hypot(side,forward);
  const radial=((c.speed||0)-velocity)/3.6*forward/Math.max(2,range),doppler=Math.max(.9,Math.min(1.1,343/(343+radial)));
  const gear=Math.min(6,Math.max(1,Math.floor((c.speed||0)/58)+1)),rpm=c.pitPhase==='service'?1500:Math.max(1800,Math.min(11600,(c.speed||0)/(gear*58)*11600));
  return {id:c.id,side,forward,range,hz:rpm/60*4*doppler,gain:.11/(1+(range/12)**2),tone:forward<0?1500:2800};
 }).filter(c=>c.range<80).sort((a,b)=>a.range-b.range).slice(0,4);
}
class RaceAudio {
 constructor(){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('Áudio indisponível');this.context=new Audio();const a=this.context;this.master=a.createGain();this.master.gain.value=0;const compressor=a.createDynamicsCompressor();compressor.threshold.value=-15;compressor.knee.value=12;compressor.ratio.value=5;this.master.connect(compressor);compressor.connect(a.destination);
  this.filter=a.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=2500;this.filter.Q.value=.6;this.filter.connect(this.master);
  const real=new Float32Array(25),imag=new Float32Array(25);for(let i=1;i<25;i++)imag[i]=(i%2?1:.62)/Math.pow(i,1.05);const wave=a.createPeriodicWave(real,imag);this.voices=[];
  for(const [ratio,volume,type] of [[1,.19,'pulse'],[.5,.1,'sawtooth'],[2,.045,'triangle'],[.25,.12,'triangle']]){const osc=a.createOscillator(),gain=a.createGain();if(type==='pulse')osc.setPeriodicWave(wave);else osc.type=type;gain.gain.value=volume;osc.connect(gain);gain.connect(this.filter);osc.start();this.voices.push({osc,ratio,gain,volume});}
  const buffer=a.createBuffer(1,a.sampleRate*2,a.sampleRate),samples=buffer.getChannelData(0);let last=0;for(let i=0;i<samples.length;i++){last=(last+(Math.random()*2-1)*.2)/1.2;samples[i]=last*3;}const noise=a.createBufferSource();noise.buffer=buffer;noise.loop=true;this.noiseFilter=a.createBiquadFilter();this.noiseFilter.type='bandpass';this.noiseFilter.frequency.value=1400;this.noiseFilter.Q.value=.6;this.noiseGain=a.createGain();this.noiseGain.gain.value=0;noise.connect(this.noiseFilter);this.noiseFilter.connect(this.noiseGain);this.noiseGain.connect(this.master);noise.start();this.noise=noise;this.currentRPM=1800;
  this.roadFilter=a.createBiquadFilter();this.roadFilter.type='lowpass';this.roadFilter.frequency.value=420;
  this.roadGain=a.createGain();this.roadGain.gain.value=0;noise.connect(this.roadFilter);this.roadFilter.connect(this.roadGain);this.roadGain.connect(this.master);
  this.jointFilter=a.createBiquadFilter();this.jointFilter.type='lowpass';this.jointFilter.frequency.value=180;
  this.jointGain=a.createGain();this.jointGain.gain.value=0;noise.connect(this.jointFilter);this.jointFilter.connect(this.jointGain);this.jointGain.connect(this.master);this.roadPrevious=null;
  this.tireFilter=a.createBiquadFilter();this.tireFilter.type='bandpass';this.tireFilter.frequency.value=1800;this.tireFilter.Q.value=3;this.tireGain=a.createGain();this.tireGain.gain.value=0;noise.connect(this.tireFilter);this.tireFilter.connect(this.tireGain);this.tireGain.connect(this.master);
  this.windFilter=a.createBiquadFilter();this.windFilter.type='highpass';this.windFilter.frequency.value=1500;this.windGain=a.createGain();this.windGain.gain.value=0;noise.connect(this.windFilter);this.windFilter.connect(this.windGain);this.windGain.connect(this.master);
  this.squeal=a.createOscillator();this.squeal.type='triangle';this.squeal.frequency.value=720;this.squealGain=a.createGain();this.squealGain.gain.value=0;this.squeal.connect(this.squealGain);this.squealGain.connect(this.master);this.squeal.start();
  this.hitFilter=a.createBiquadFilter();this.hitFilter.type='lowpass';this.hitFilter.frequency.value=600;this.hitGain=a.createGain();this.hitGain.gain.value=0;noise.connect(this.hitFilter);this.hitFilter.connect(this.hitGain);this.hitGain.connect(this.master);this.lastHit=-1;
  this.trafficBus=a.createGain();this.trafficBus.gain.value=0;this.trafficBus.connect(compressor);this.trafficNext=0;
  this.trafficVoices=Array.from({length:4},()=>{const osc=a.createOscillator(),filter=a.createBiquadFilter(),gain=a.createGain(),panner=a.createPanner();
   osc.setPeriodicWave(wave);filter.type='lowpass';filter.frequency.value=2200;gain.gain.value=0;
   panner.panningModel='equalpower';panner.rolloffFactor=0;
   osc.connect(filter);filter.connect(gain);gain.connect(panner);panner.connect(this.trafficBus);osc.start();return {id:null,osc,filter,gain,panner};
  });

 }
 traffic(list,d,lateral,velocity,yaw,length,enabled){
  const t=this.context.currentTime;this.trafficBus.gain.setTargetAtTime(enabled?1:0,t,.03);
  if(!enabled){this.trafficNext=0;return;}
  if(t<this.trafficNext)return;this.trafficNext=t+.08;
  const targets=trafficAudioTargets(list,d,lateral,velocity,yaw,length),ids=new Set(targets.map(c=>c.id));
  for(const voice of this.trafficVoices)if(!ids.has(voice.id)){voice.id=null;voice.gain.gain.setTargetAtTime(0,t,.07);}
  for(const target of targets){const voice=this.trafficVoices.find(v=>v.id===target.id)||this.trafficVoices.find(v=>v.id===null);if(!voice)continue;voice.id=target.id;
   voice.osc.frequency.setTargetAtTime(target.hz,t,.08);voice.filter.frequency.setTargetAtTime(target.tone,t,.1);voice.gain.gain.setTargetAtTime(target.gain,t,.07);
   const p=voice.panner;if(p.positionX){p.positionX.setTargetAtTime(target.side,t,.06);p.positionY.setTargetAtTime(0,t,.06);p.positionZ.setTargetAtTime(-target.forward,t,.06);}else p.setPosition(target.side,0,-target.forward);
  }
 }
 silence(){const t=this.context.currentTime;for(const gain of [this.master.gain,this.trafficBus.gain]){gain.cancelScheduledValues(t);gain.setTargetAtTime(0,t,.02);}this.trafficNext=0;}
 surface(d,lateral,speed,enabled){
  const t=this.context.currentTime,s=OvalTracks.surfaceSample(d,lateral),on=enabled&&s.enabled&&speed>5;
  const movement=Math.min(1,speed/280),previous=this.roadPrevious;
  this.roadGain.gain.setTargetAtTime(on?movement*(.025+s.roughness*.05+Math.min(.05,Math.abs(s.front-s.rear)*3)):0,t,.06);
  this.roadFilter.frequency.setTargetAtTime(260+speed*1.4+s.roughness*450,t,.08);
  if(on&&previous&&d>previous.d&&d-previous.d<40&&s.joint!==previous.joint){
   this.jointGain.gain.cancelScheduledValues(t);this.jointGain.gain.setValueAtTime(.07*movement*s.jointVolume,t);this.jointGain.gain.setTargetAtTime(0,t+.012,.025);
  }
  if(!on){this.jointGain.gain.cancelScheduledValues(t);this.jointGain.gain.setTargetAtTime(0,t,.02);}
  this.roadPrevious=on?{d,joint:s.joint}:null;
 }
 resume(){return this.context.resume();}
 // Push-to-pass: a rising band of air noise over the engine.
 whoosh(){const a=this.context,t=a.currentTime,f=a.createBiquadFilter(),g=a.createGain();f.type='bandpass';f.Q.value=.9;f.frequency.setValueAtTime(350,t);f.frequency.exponentialRampToValueAtTime(4200,t+.7);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+1);this.noise.connect(f);f.connect(g);g.connect(this.master);setTimeout(()=>{try{this.noise.disconnect(f);}catch{}},1200);}
 // Spotter fallback when no speech engine exists: short radio tones.
 beep(freq,count=2){const a=this.context,t=a.currentTime;for(let i=0;i<count;i++){const o=a.createOscillator(),g=a.createGain(),s=t+i*.14;o.type='square';o.frequency.value=freq;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.1,s+.01);g.gain.setTargetAtTime(0,s+.07,.02);o.connect(g);g.connect(this.master);o.start(s);o.stop(s+.2);}}
 impact(strength){const t=this.context.currentTime;if(t-this.lastHit<.12)return;this.lastHit=t;this.hitGain.gain.cancelScheduledValues(t);this.hitGain.gain.setValueAtTime(Math.min(.8,Math.max(.08,strength*.05)),t);this.hitGain.gain.setTargetAtTime(0,t+.015,.045);}
 update(speed,throttle,active,muted,pit,skid=0,boost=0,rpmFrac=null){const a=this.context,t=a.currentTime;const load=Math.max(0,Math.min(1,Number(throttle)||0)),dt=Math.min(.1,Math.max(0,t-(this.prevAudioTime??(t-1/60))));this.prevAudioTime=t;const intensity=active&&!muted&&!pit?Math.max(0,Math.min(1,skid)):0;const squeal=Math.max(0,(intensity-.32)/.68);this.tireGain.gain.setTargetAtTime(intensity*.16,t,.09);this.tireFilter.frequency.setTargetAtTime(1000+intensity*1700,t,.1);this.squealGain.gain.setTargetAtTime(squeal*squeal*.07,t,.09);this.squeal.frequency.setTargetAtTime(620+speed*1.3+intensity*160,t,.08);const gear=speed<5?0:Math.min(6,Math.floor(speed/58)+1);const ratioTop=[1,58,116,174,232,290,360][gear];let rpm=gear?Math.max(2200,Math.min(11600,speed/ratioTop*11600)):1800+load*2200;if(rpmFrac!=null&&speed>=5)rpm=rpmFrac>=1?11600-(Math.sin(t*70)>0?1400:0):Math.max(2200,rpmFrac*11600);if(pit==='service')rpm=1500;this.currentRPM+=(rpm-this.currentRPM)*(1-Math.exp(-dt*(rpm<this.currentRPM?13:9)));const firing=this.currentRPM/60*4;
  for(const voice of this.voices){voice.osc.frequency.setTargetAtTime(firing*voice.ratio,t,.035);const weight=voice.ratio<=.5?1.25-.36*load:.63+.52*load;voice.gain.gain.setTargetAtTime(voice.volume*weight,t,.055);}
  this.windGain.gain.setTargetAtTime(active&&!muted&&!pit?Oval3D.speedFeel(speed).wind*.35:0,t,.12);this.windFilter.frequency.setTargetAtTime(1200+speed*5,t,.1);
  const previous=this.lastDriveRPM??rpm;if(active&&!muted&&!pit&&load>.45&&speed>30&&previous-rpm>1150&&(t-(this.lastShiftTime??-1))>.24)this.lastShiftTime=t;this.lastDriveRPM=rpm;
  const cut=1-.38*Math.exp(-Math.max(0,t-(this.lastShiftTime??-1))/.065);
  this.filter.frequency.setTargetAtTime(700+this.currentRPM*.38+load*1900+boost*1400,t,.08);this.master.gain.setTargetAtTime(active&&!muted?((.43+.25*load)*cut):0,t,.035);this.noiseGain.gain.setTargetAtTime(pit==='service'?(Math.sin(t*32)>0?.26:.02):.025+speed/340*.13+boost*.07,t,.025);this.noiseFilter.frequency.setTargetAtTime(pit==='service'?3200:700+speed*6,t,.06);
 }
}
