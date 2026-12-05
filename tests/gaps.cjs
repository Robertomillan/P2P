// towerStep(): diferenca para o carro imediatamente a frente e atras do jogador (ignora abandonos).
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync('dist/racecraft.js','utf8').match(/function towerStep\(\)\{[\s\S]*?\n\}/)[0];
const run=order=>{const cache={};new Function('sessionType','liveOrder','gapTo','towerCache','elapsed',src+';towerStep();')('race',()=>order,(r,lead)=>r===lead?null:r.laps?{laps:r.laps}:{seconds:r.t-lead.t},cache,10);return [cache.ahead,cache.behind];};
const car=(t,more)=>({t,color:'#fff',...more});
assert.deepStrictEqual(run([car(0),car(1),car(2.5,{player:true}),car(2.7,{out:true}),car(4)]),['1.5 s','1.5 s']);
assert.deepStrictEqual(run([car(0,{player:true}),car(.8)]),['','0.8 s']);          // lider
assert.deepStrictEqual(run([car(0),car(3,{player:true})]),['3.0 s','']);           // ultimo
assert.deepStrictEqual(run([car(0),car(1,{player:true,out:true}),car(2)]),['','']); // jogador fora
assert.deepStrictEqual(run([car(0),car(9,{player:true,laps:1})]),['1 v','']);       // uma volta atras
console.log('PASS gaps');
