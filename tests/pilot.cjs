const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/../dist/pilot.js','utf8');let stored=null;
const storage={getItem:()=>stored,setItem:(k,v)=>stored=v};
function load(localStorage=storage){const c={localStorage,console};vm.createContext(c);vm.runInContext(source,c);return vm.runInContext('Pilot',c)}
let p=load();assert.equal(p.data.mode,null);assert.equal(p.profile('  ','🏁',1),false);assert(p.profile('Roberto','🏁',5));const id=p.data.profile.id;
p.settings({'difficulty':'superhard',auto:true});p.start('daytona','superhard','race');p.finish({best:62,position:1});p.finish({best:50,position:1});assert.equal(p.data.stats.wins,1);assert.equal(p.data.records['daytona:superhard:race'],62);
p=load();assert.equal(p.data.profile.name,'Roberto');assert.equal(p.data.settings.auto,true);assert.equal(p.data.stats.completed,1);
p.profile('Millán','⚡',7);assert.equal(p.data.profile.id,id);p.start('daytona','superhard','qualifying');p.finish({best:60,position:1});assert.equal(p.data.stats.wins,1);assert.equal(p.data.records['daytona:superhard:qualifying'],60);
p.start('indianapolis','easy','race');p.finish({crashed:true,best:Infinity});assert.equal(p.data.stats.dnf,1);assert(!p.data.records['indianapolis:easy:race']);
p.guest();p.start('pocono','easy','race');p.finish({best:33,position:1});assert.equal(p.data.stats.wins,1);assert(!p.data.records['pocono:easy:race']);assert.equal(load().data.mode,'guest');
stored='{broken';assert.equal(load().data.mode,null);p=load({getItem(){throw Error('blocked')},setItem(){throw Error('quota')}});assert(p.profile('Offline','🏁',3));assert.equal(p.available,false);p.start('daytona','hard','race');p.finish({best:65,position:2});assert.equal(p.data.stats.podiums,1);
console.log('PASS: profile reload, settings, separate records, duplicate finish, guest, corrupt data and unavailable storage');
