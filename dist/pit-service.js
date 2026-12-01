'use strict';
// Player choices are frozen when the car reaches its stall; AI keeps its full-service policy.
const pitOptions={mode:'full',fuel:'100',tires:true,repairs:true};
let playerService=null;
function buildPitService(car,options=pitOptions){
 const full=options.mode!=='custom',tires=full||options.tires,repairs=full||options.repairs;
 const current=Math.max(0,Math.min(100,car.fuel??100)),remaining=Math.max(0,car.remainingMetres??(lapLimit()*LENGTH-car.d));
 const finishFuel=(remaining+(car.lapLength??LENGTH)*.3)/FUEL_RANGE_METRES*100*mixBurn();
 const requested=full?100:options.fuel==='finish'?Math.min(100,finishFuel):options.fuel==='none'?current:Number(options.fuel);
 const target=Math.max(current,Math.min(100,Number.isFinite(requested)?requested:100));
 const base=Math.max(2,tires?PIT_SECONDS:0,(target-current)/(100/PIT_SECONDS));
 const repairTime=repairs?Math.max(repairDuration(car.bodyDamage)-PIT_SECONDS,Math.ceil((100-(car.health??100))/15)):0;
 return {tires,repairs,target,startFuel:current,base,duration:base+repairTime,repairTime,elapsed:0,finishShort:options.fuel==='finish'&&finishFuel>100};
}
function selectedServiceStep(car,dt){
 const service=car.service,before=car.pitTimer;car.speed=0;car.pitTimer=Math.max(0,before-dt);
 // Time above the service duration is the stop-and-go penalty, with no work performed.
 const work=Math.max(0,service.duration-car.pitTimer)-Math.max(0,service.duration-before);
 service.elapsed=Math.min(service.duration,service.elapsed+work);
 car.fuel=Math.min(service.target,service.startFuel+Math.min(service.base,service.elapsed)*(100/PIT_SECONDS));
 if(car.pitTimer>0)return;
 car.fuel=service.target;
 if(service.tires){car.tires=100;if(car.axles)resetAxleTires(car.axles);}
 if(service.repairs){if(car.bodyDamage)Object.assign(car.bodyDamage,freshDamage());car.damage=0;}
 car.p2p=p2pBudget(totalLaps);car.boostUntil=0;p2p.left=car.p2p;p2p.active=0;p2p.cooldown=0;updateP2PButton();car.pitPhase='releaseWait';
}
function selectedPitStage(){
 if(!playerService)return null;
 const s=playerService;if(pitTimer>s.duration)return 'CUMPRINDO PUNIÇÃO';
 if(s.elapsed>=s.base&&s.repairTime)return 'REPARANDO CARRO';
 if(s.tires){const t=s.elapsed;return t<1?'EQUIPE A POSTOS':t<3?'RETIRANDO PNEUS':t<5.8?'INSTALANDO PNEUS':t<7?'APERTANDO RODAS':'LIBERANDO CARRO';}
 return s.target>s.startFuel&&s.elapsed<s.base?'ABASTECENDO':'LIBERANDO CARRO';
}
function pitAnimationTime(){return playerService?(playerService.tires?Math.min(8,playerService.elapsed):Math.min(8,playerService.elapsed/playerService.duration*8)):Math.max(0,PIT_SECONDS-pitTimer);}
function pitWorkFlags(){const s=playerService,waiting=s&&pitTimer>s.duration;return {changeTires:!waiting&&(s?s.tires:true),refueling:!waiting&&(s?s.target>s.startFuel&&s.elapsed<(s.target-s.startFuel)/(100/PIT_SECONDS):true),repair:!waiting&&(s?s.repairTime>0&&s.elapsed>=s.base:pitTimer>PIT_SECONDS)};}
function syncPitOptions(){
 const locked=pitPhase==='service',full=pitOptions.mode==='full';
 $('pit-service-mode').value=pitOptions.mode;$('pit-fuel-target').value=pitOptions.fuel;$('pit-change-tires').checked=pitOptions.tires;$('pit-repair-car').checked=pitOptions.repairs;
 $('pit-service-mode').disabled=locked;for(const id of ['pit-fuel-target','pit-change-tires','pit-repair-car'])$(id).disabled=locked||full;
 const selectedLength=TRACKS[$('track-choice').value]?.length||LENGTH,selectedLaps=Number($('laps').value)||totalLaps;
 const preview=state==='ready'?{d:0,fuel:100,health:100,bodyDamage:freshDamage(),lapLength:selectedLength,remainingMetres:selectedLength*selectedLaps}:{d:distance,fuel,health,bodyDamage:playerDamage};
 const estimate=buildPitService(preview),penalty=state==='ready'?0:rules.penalty;
 $('pit-service-estimate').textContent=locked?'Serviço confirmado. As opções ficam disponíveis após a parada.':`Estimativa agora: ${estimate.duration.toFixed(1)} s${penalty?' + '+penalty+' s de punição':''} · saída com ${Math.round(estimate.target)}% de combustível.`+(estimate.finishShort?' Um tanque não cobre a distância restante.':'');
}
function savePitOptions(){try{localStorage.setItem('indy-pit-options',JSON.stringify(pitOptions));}catch{}syncPitOptions();}
try{const saved=JSON.parse(localStorage.getItem('indy-pit-options')||'null');if(saved){pitOptions.mode=saved.mode==='custom'?'custom':'full';if(['none','50','75','100','finish'].includes(saved.fuel))pitOptions.fuel=saved.fuel;if(typeof saved.tires==='boolean')pitOptions.tires=saved.tires;if(typeof saved.repairs==='boolean')pitOptions.repairs=saved.repairs;}}catch{}
$('pit-service-mode').onchange=()=>{pitOptions.mode=$('pit-service-mode').value==='custom'?'custom':'full';savePitOptions();};
$('pit-fuel-target').onchange=()=>{pitOptions.fuel=$('pit-fuel-target').value;savePitOptions();};
$('pit-change-tires').onchange=()=>{pitOptions.tires=$('pit-change-tires').checked;savePitOptions();};
$('pit-repair-car').onchange=()=>{pitOptions.repairs=$('pit-repair-car').checked;savePitOptions();};
for(const id of ['laps','track-choice'])$(id).addEventListener('change',syncPitOptions);
syncPitOptions();
