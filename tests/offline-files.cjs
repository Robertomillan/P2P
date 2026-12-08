// O service worker usa addAll: um unico arquivo ausente impede o modo offline inteiro.
const fs=require('fs'),assert=require('assert');
const files=JSON.parse(fs.readFileSync('dist/sw.js','utf8').match(/FILES=(\[[^\]]*\])/)[1]);
const missing=files.filter(f=>!fs.existsSync('dist/'+f.split('?')[0]));
assert.deepStrictEqual(missing,[],'ausentes no sw.js: '+missing.join(', '));
// addAll tambem rejeita a lista inteira se houver repeticao.
assert.deepStrictEqual(files.filter((f,i)=>files.indexOf(f)!==i),[],'repetidos no sw.js');
// Tudo que a pagina carrega precisa estar guardado.
for(const [,src] of fs.readFileSync('dist/index.html','utf8').matchAll(/<script src="([^"]+)"/g))assert(files.includes(src),'fora do cache: '+src);
console.log('PASS offline-files ('+files.length+' arquivos)');
