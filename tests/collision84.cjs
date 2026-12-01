const fs=require('fs'),vm=require('vm'),assert=require('assert');
const node=()=>({appendChild(){},value:'medium',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},getContext(){return{};}}),nodes={};
const c={assert,console,Math,performance:{now:()=>0},document:{createElement:node,getElementById:id=>nodes[id]??=node(),querySelector:node,querySelectorAll:()=>[],addEventListener(){},documentElement:{}},window:{matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){}},requestAnimationFrame(){},lightMode(){},p2pBudget:()=>30,racecraftSpark(){},curve:()=>0};
vm.createContext(c);for(const f of ['tracks','engine3d','career','game','rules','dynamics','audio'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),c);
vm.runInContext(`
const car=(v=250)=>({speed:v,motion:{time:0,yaw:0,omega:0,slip:0,spinFree:0},lateralV:0});
// A centered bump transfers speed without adding energy or fabricated rotation.
const a=car(260),b=car(220),energy=a.speed*a.speed+b.speed*b.speed;
resolveCarContact(a,b,40/3.6,0,1,1,true,false,true);assert.equal(a.speed,240);assert.equal(b.speed,240);assert(a.speed*a.speed+b.speed*b.speed<=energy);assert.equal(a.motion.omega,0);assert.equal(b.motion.omega,0);
// Light rubbing displaces both cars but cannot create a free spin or a long speed penalty.
const tapA=car(),tapB=car();resolveCarContact(tapA,tapB,.5,.8,1,1,false,true,false);assert(tapA.speed>249);assert.equal(tapA.motion.spinFree,0);assert.equal(tapA.motion.omega,0);assert(tapA.lateralV>0&&tapB.lateralV<0);
// Player and rival have the same impulse in raw handling, with optional player assistance.
handlingMode='raw';Object.assign(playerMotion,car().motion);const player={speed:250,motion:playerMotion,lateralV:0},other=car();resolveCarContact(player,other,5,.7,1,1,false,true,true);assert.equal(player.speed,other.speed);assert(Math.abs(player.motion.omega-other.motion.omega)<1e-9);
const m=car().motion,n=car().motion;contactSpin(m,5,.7,250,true);contactSpin(n,5,-.7,250,true);assert(Math.abs(m.omega+n.omega)<1e-9);
function recovery(throttle,correct){const motion=car().motion;contactSpin(motion,4,.7,250,true);let peak=0;for(let i=0;i<120;i++){advanceSpin(motion,1/120,correct?Math.max(-1,Math.min(1,-motion.yaw*1.3-motion.omega*.45)):0,false,throttle);peak=Math.max(peak,Math.abs(motion.yaw));}return peak;}
assert(recovery(0,true)<recovery(1,false)*.8,'lift and countersteer catch slide');assert(recovery(0,true)<recovery(1,true),'lifting adds grip');
const ai=car().motion;contactSpin(ai,4,.7,250,true);assert.equal(rivalRecoveryControls(ai,.01).steer,0);for(let i=0;i<900;i++){const input=rivalRecoveryControls(ai,1/120);advanceSpin(ai,1/120,input.steer,input.brake,input.throttle);}assert.equal(ai.time,0,'AI catches and recovers');
// No discontinuity around the former severity threshold; heavy impacts still rotate visibly.
let previous=0;for(let impact=.5;impact<8;impact+=.02){const motion=car().motion;contactSpin(motion,impact,.8,250,true);assert(motion.omega>=previous);assert(motion.omega-previous<.08);previous=motion.omega;}
handlingMode='smooth';Object.assign(playerMotion,{time:0,yaw:.03,omega:.03,slip:.01,spinFree:0});assert(recoveryTraction(playerMotion)>.9);
`,c);console.log('PASS collision84: shared impulses, low-speed loss, mirrored contact, continuous yaw, player assistance, lift/countersteer and AI recovery');
