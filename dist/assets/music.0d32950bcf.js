'use strict';
/* Procedural soundtrack: a synth-rock loop for racing and a calmer groove for menus.
   Uses its own AudioContext, created on the first user gesture (browser autoplay rules). */
const RaceMusic=(()=>{
 let ctx=null,out=null,noise=null,timer=null,step=0,nextTime=0,mode='menu',wanted=false,running=false;
 const freq=n=>440*Math.pow(2,(n-69)/12);
 // Am - F - G - Em, one chord per bar; 16 sixteenth-note steps per bar.
 const CHORDS=[[57,60,64],[53,57,60],[55,59,62],[52,55,59]];
 const SONGS={
  race:{bpm:140,volume:.32,kick:[0,6,8,14],snare:[4,12],hat:'all',bass:[0,2,3,6,8,10,11,14],arp:[0,1,2,1,2,0,2,1,0,1,2,1,2,1,0,2],lead:true},
  menu:{bpm:100,volume:.42,kick:[0,10],snare:[8],hat:'even',bass:[0,6,8],arp:[0,-1,2,-1,1,-1,2,-1,0,-1,2,-1,1,-1,2,-1],lead:false,pad:true}
 };
 function init(){
  if(ctx)return true;const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;
  ctx=new A();out=ctx.createGain();out.gain.value=0;const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;out.connect(comp);comp.connect(ctx.destination);
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;noise=buffer;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx.suspend();else if(running)ctx.resume();});
  return true;
 }
 function env(node,t,peak,attack,release){node.gain.setValueAtTime(0,t);node.gain.linearRampToValueAtTime(peak,t+attack);node.gain.exponentialRampToValueAtTime(.0005,t+attack+release);}
 function tone(type,f,t,peak,dur,cutoff=3000){const o=ctx.createOscillator(),g=ctx.createGain(),lp=ctx.createBiquadFilter();o.type=type;o.frequency.value=f;lp.type='lowpass';lp.frequency.value=cutoff;env(g,t,peak,.005,dur);o.connect(lp);lp.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.05);}
 function hit(t,type,peak,dur,cutoff){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type=type;f.frequency.value=cutoff;env(g,t,peak,.002,dur);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.5,dur+.05);}
 function kick(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);env(g,t,.55,.003,.2);o.connect(g);g.connect(out);o.start(t);o.stop(t+.25);}
 function schedule(s,t){
  const song=SONGS[mode],pos=s%16,chord=CHORDS[Math.floor(s/16)%4],sixteenth=60/song.bpm/4;
  if(song.kick.includes(pos))kick(t);
  if(song.snare.includes(pos))hit(t,'highpass',.22,.13,1400);
  if(song.hat==='all'||(song.hat==='even'&&pos%2===0))hit(t,'highpass',pos%4===2?.07:.04,.03,7500);
  if(song.bass.includes(pos))tone('sawtooth',freq(chord[0]-24),t,.2,sixteenth*1.7,520);
  const a=song.arp[pos];if(a>=0)tone('square',freq(chord[a]+12),t,song.lead?.035:.028,sixteenth*.9,song.lead?2600:1500);
  if(song.lead&&Math.floor(s/64)%2&&pos%4===0)tone('triangle',freq(chord[(pos/4)%3]+24),t,.04,sixteenth*3.5,3200);
  if(song.pad&&pos===0)for(const n of chord)tone('triangle',freq(n),t,.03,sixteenth*15,1200);
 }
 function tick(){while(nextTime<ctx.currentTime+.12){schedule(step,nextTime);nextTime+=60/SONGS[mode].bpm/4;step++;}}
 function play(){if(!init())return;running=true;ctx.resume().catch(()=>{});if(!timer){nextTime=ctx.currentTime+.08;step=0;timer=setInterval(tick,25);}out.gain.setTargetAtTime(SONGS[mode].volume,ctx.currentTime,.3);}
 function stop(){if(!ctx)return;running=false;out.gain.setTargetAtTime(0,ctx.currentTime,.2);clearInterval(timer);timer=null;}
 // First gesture unlocks audio; sync() then follows game state every frame.
 let gestured=false;const unlock=()=>{gestured=true;if(wanted)play();};
 for(const ev of ['pointerdown','keydown','touchstart'])window.addEventListener(ev,unlock,{once:true,passive:true});
 // iOS Safari only unlocks audio inside touchend/click and suspends it after calls or app switches: resume on every tap.
 for(const ev of ['touchend','click'])window.addEventListener(ev,()=>{gestured=true;if(ctx&&running&&ctx.state!=='running')ctx.resume().catch(()=>{});else if(wanted&&!running)play();},{passive:true});
 return {
  // Menu feedback: short tones on their own path, audible even with the soundtrack off.
  blip(kind='move'){if(!gestured||!init())return;ctx.resume().catch(()=>{});const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),[f1,f2,peak]={move:[660,660,.035],ok:[880,1320,.05],back:[700,440,.045],start:[440,1760,.06]}[kind]||[660,660,.035];
   o.type='square';o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+.09);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.005);g.gain.exponentialRampToValueAtTime(.0005,t+.12);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.14);},
  sync(nextMode,enabled){
   wanted=enabled;
   if(!enabled){if(running)stop();return;}
   if(nextMode!==mode){mode=nextMode;step=Math.ceil(step/16)*16;if(ctx&&running)out.gain.setTargetAtTime(SONGS[mode].volume,ctx.currentTime,.4);}
   if(!running&&gestured)play();
  }
 };
})();
