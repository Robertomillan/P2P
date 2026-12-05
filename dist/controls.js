'use strict';
/* Driver inputs as analog values: steering -1..1, throttle and brake 0..1.
   Sources: keyboard and touch (digital), any standard gamepad (analog), and phone tilt. */
const pad={active:false,id:'',steer:0,throttle:0,brake:0,prev:[],lastUse:0};
const tilt={mode:'buttons',angle:0,offset:0,ready:false,range:22,invert:false};
const deadzone=(v,dz)=>{const a=Math.abs(v);return a<dz?0:Math.sign(v)*(a-dz)/(1-dz);};

/* ---------- Values read by the physics ---------- */
function digitalSteer(){return (held('ArrowRight')||held('d')?1:0)-(held('ArrowLeft')||held('a')?1:0);}
function padRecent(){return pad.active&&performance.now()-pad.lastUse<8000;}
function tiltSteer(){if(tilt.mode!=='tilt'||!tilt.ready||!mobileInput.matches)return 0;const v=deadzone(clampValue((tilt.angle-tilt.offset)/tilt.range,-1,1),.05);return tilt.invert?-v:v;}
function inputSteer(){const k=digitalSteer();if(k)return k;if(padRecent())return pad.steer;return tiltSteer();}
function inputThrottle(){return Math.max(throttle()?1:0,padRecent()?pad.throttle:0);}
function inputBrake(){return Math.max(held('ArrowDown')||held('s')?1:0,padRecent()?pad.brake:0);}
function analogActive(){return padRecent()||(tilt.mode==='tilt'&&tilt.ready&&mobileInput.matches);}

/* ---------- Gamepad ---------- */
function synthKey(key){window.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key,bubbles:true}));}
function menuFocusables(){return [...document.querySelectorAll('#overlay button, #overlay select, #overlay input, #replay-bar button, #pilot-dialog[open] button, #pilot-dialog[open] input, #pilot-dialog[open] select')].filter(el=>el.offsetParent!==null&&!el.disabled);}
function moveFocus(dir){const list=menuFocusables();if(!list.length)return;const i=list.indexOf(document.activeElement);const next=list[(i+dir+list.length)%list.length]||list[0];next.focus();next.scrollIntoView?.({block:'nearest'});if(typeof menuBlip==='function')menuBlip('move');}
function adjustFocused(dir){const el=document.activeElement;if(!el)return;
 if(el.tagName==='SELECT'){const n=el.options.length;let i=el.selectedIndex;for(let s=0;s<n;s++){i=(i+dir+n)%n;if(!el.options[i].disabled&&!el.options[i].hidden)break;}el.selectedIndex=i;el.dispatchEvent(new Event('change',{bubbles:true}));}
 else if(el.type==='range'){el.value=clampValue(+el.value+dir*(+el.step||1),+el.min,+el.max);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}
 else if(el.type==='number'){el.value=clampValue(+el.value+dir,+el.min||1,+el.max||50);el.dispatchEvent(new Event('change',{bubbles:true}));}}
// Standard mapping: RT/LT pedals, left stick steers; A push-to-pass, B pit, X camera, LB/RB gears, Start pause.
function padPress(i){
 const driving=state==='running'||state==='countdown';
 if(driving){({0:activateP2P,1:requestPit,2:toggleCamera,3:cycleMix,4:()=>shiftGear(-1),5:()=>shiftGear(1),9:pause,8:toggleCamera})[i]?.();return;}
 if(state==='replay'){({0:()=>synthKey(' '),1:()=>synthKey('Escape'),2:()=>synthKey('c'),9:()=>synthKey('Escape'),14:()=>synthKey('ArrowLeft'),15:()=>synthKey('ArrowRight')})[i]?.();return;}
 if(typeof Intro!=='undefined'&&Intro.active){skipIntro();return;}
 if(i===12)moveFocus(-1);else if(i===13)moveFocus(1);else if(i===14)adjustFocused(-1);else if(i===15)adjustFocused(1);
 else if(i===0){const el=document.activeElement;if(el&&el!==document.body&&el.tagName!=='SELECT')el.click();else if(el?.tagName==='SELECT')adjustFocused(1);else moveFocus(1);}
 else if(i===1)synthKey('Escape');
 else if(i===9){if(state==='paused')pause();else if(!$('start').hidden)$('start').click();}
}
let stickLatch=0;
function pollPad(){
 const pads=navigator.getGamepads?.()||[];let gp=null;for(const p of pads)if(p&&p.connected){gp=p;break;}
 if(!gp){if(pad.active){pad.active=false;updatePadStatus();}return;}
 if(pad.id!==gp.id){pad.id=gp.id;updatePadStatus();}
 const axis=deadzone(gp.axes[0]||0,.08);pad.steer=Math.sign(axis)*Math.abs(axis)**1.4;
 pad.throttle=gp.buttons[7]?.value||0;pad.brake=gp.buttons[6]?.value||0;
 const pressed=gp.buttons.map(b=>b.pressed);
 if(Math.abs(axis)>.05||pad.throttle>.05||pad.brake>.05||pressed.some(Boolean)){if(!pad.active){pad.active=true;updatePadStatus();}pad.lastUse=performance.now();}
 pressed.forEach((on,i)=>{if(on&&!pad.prev[i])padPress(i);});pad.prev=pressed;
 // Left stick also moves through menus, with a latch so one flick is one step.
 if(state!=='running'&&state!=='countdown'){const v=gp.axes[1]||0,h=gp.axes[0]||0;if(Math.abs(v)<.4&&Math.abs(h)<.4)stickLatch=0;else if(!stickLatch){stickLatch=1;if(Math.abs(v)>=Math.abs(h))padPress(v>0?13:12);else padPress(h>0?15:14);}}
}
function haptic(damage){
 if(!$('vibrate-on').checked)return;
 const ms=Math.round(Math.min(250,40+damage*20)),force=Math.min(1,.3+damage/10);
 navigator.vibrate?.(ms);
 for(const p of navigator.getGamepads?.()||[])if(p&&p.connected){p.vibrationActuator?.playEffect('dual-rumble',{duration:ms,strongMagnitude:force,weakMagnitude:force}).catch(()=>{});break;}
}
function updatePadStatus(){const el=$('pad-status');if(el)el.textContent=pad.active?`Controle conectado: ${pad.id.replace(/\(.*?\)/g,'').trim().slice(0,48)||'controle'}.`:'Nenhum controle em uso. Conecte um controle Bluetooth ou USB e aperte qualquer botão.';}
window.addEventListener('gamepadconnected',()=>{pad.lastUse=performance.now();pollPad();updatePadStatus();});
window.addEventListener('gamepaddisconnected',()=>{pad.active=false;updatePadStatus();});
(function loop(){pollPad();requestAnimationFrame(loop);})();

/* ---------- Tilt steering ---------- */
function onOrientation(e){
 const angle=screen.orientation?.angle??window.orientation??0;
 // Portrait turns like a wheel around gamma; landscape around beta, signed by which side is up.
 const v=angle===90?e.beta:angle===-90||angle===270?-e.beta:angle===180?-e.gamma:e.gamma;
 if(typeof v!=='number')return;tilt.angle=v;if(!tilt.ready){tilt.ready=true;tilt.offset=v;}
}
function calibrateTilt(){if(tilt.ready)tilt.offset=tilt.angle;}
async function setSteerMode(mode){
 if(mode==='tilt'){
  const ask=window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function';
  if(ask){try{if(await DeviceOrientationEvent.requestPermission()!=='granted')throw Error('denied');}catch{notify('SEM PERMISSÃO PARA O SENSOR');mode='buttons';}}
  if(mode==='tilt')window.addEventListener('deviceorientation',onOrientation);
 }else window.removeEventListener('deviceorientation',onOrientation);
 tilt.mode=mode;$('steer-mode').value=mode;document.body.classList.toggle('tilt-steer',mode==='tilt'&&mobileInput.matches);
 $('tilt-options').hidden=mode!=='tilt';
}
function saveControls(){if(typeof Pilot!=='undefined')Pilot.settings({steerMode:tilt.mode,tiltRange:tilt.range,tiltInvert:tilt.invert});}

/* ---------- Input display (sim-style pedals and wheel) ---------- */
function controlsHUD(w,h,t,b){
 if(!analogActive()||state!=='running'||pitPhase)return;
 // Sits above the speedometer; moves higher when the push-to-pass meter already uses that corner.
 const bw=146,cx=w-12-bw/2,y=b-166<t+140?b-122:b-88;
 ctx.fillStyle='#071326b8';ctx.fillRect(cx-bw/2-8,y-10,bw+16,24);
 ctx.fillStyle='#2b3e55';ctx.fillRect(cx-bw/2,y-6,bw,4);ctx.fillStyle='#ffdf25';ctx.fillRect(cx-2+steer*bw/2,y-9,4,10);
 ctx.fillStyle='#2b3e55';ctx.fillRect(cx-bw/2,y+4,bw/2-4,5);ctx.fillRect(cx+4,y+4,bw/2-4,5);
 ctx.fillStyle='#ff5c47';const br=inputBrake();ctx.fillRect(cx-4-(bw/2-4)*br,y+4,(bw/2-4)*br,5);
 ctx.fillStyle='#6dffbb';ctx.fillRect(cx+4,y+4,(bw/2-4)*inputThrottle(),5);
}

/* ---------- Wiring ---------- */
$('steer-mode').onchange=async()=>{await setSteerMode($('steer-mode').value);saveControls();};
$('tilt-range').oninput=()=>{tilt.range=+$('tilt-range').value;$('tilt-range-value').textContent=tilt.range+'°';};
$('tilt-range').onchange=()=>{$('tilt-range').oninput();saveControls();};
$('vibrate-on').onchange=()=>{if(typeof Pilot!=='undefined')Pilot.settings({vibrate:$('vibrate-on').checked});};
$('tilt-invert').onchange=()=>{tilt.invert=$('tilt-invert').checked;saveControls();};
$('tilt-center').onclick=()=>{calibrateTilt();notify('DIREÇÃO CENTRALIZADA');};
{const s=typeof Pilot!=='undefined'?Pilot.data.settings:{};
 if(Number.isFinite(s.tiltRange)){tilt.range=clampValue(s.tiltRange,10,40);$('tilt-range').value=tilt.range;}
 if(typeof s.vibrate==='boolean')$('vibrate-on').checked=s.vibrate;
 if(typeof s.tiltInvert==='boolean'){tilt.invert=s.tiltInvert;$('tilt-invert').checked=tilt.invert;}
 $('tilt-range').oninput();
 // iOS only grants the sensor from a tap, so a saved "tilt" choice is re-armed on the first touch.
 if(s.steerMode==='tilt'){const ask=window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function';
  if(ask){$('steer-mode').value='tilt';$('tilt-options').hidden=false;window.addEventListener('touchend',()=>setSteerMode('tilt'),{once:true});}else setSteerMode('tilt');}
 else setSteerMode('buttons');}
updatePadStatus();
