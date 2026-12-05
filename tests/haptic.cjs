// haptic(): vibra celular e controle conforme o dano; respeita a opcao desligada e aparelhos sem suporte.
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync('dist/controls.js','utf8').match(/function haptic\(damage\)\{[\s\S]*?\n\}/)[0];
const calls=[],box={checked:true};
const nav={vibrate:ms=>calls.push(['phone',ms]),getGamepads:()=>[null,{connected:true,vibrationActuator:{playEffect:(t,o)=>{calls.push(['pad',o.duration,o.strongMagnitude]);return Promise.resolve();}}}]};
const make=n=>new Function('$','navigator',src+';return haptic;')(()=>box,n);
make(nav)(2);assert.deepStrictEqual(calls,[['phone',80],['pad',80,.5]]);
calls.length=0;make(nav)(99);assert.deepStrictEqual(calls,[['phone',250],['pad',250,1]]);
calls.length=0;box.checked=false;make(nav)(5);assert.strictEqual(calls.length,0);
box.checked=true;make({})(5); // sem suporte: nao pode lancar
assert.ok(/haptic\(beforeHealth-health\)/.test(fs.readFileSync('dist/game.js','utf8')),'game.js nao chama haptic');
console.log('PASS haptic');
