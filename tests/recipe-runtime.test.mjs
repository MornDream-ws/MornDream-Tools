import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFile} from 'node:fs/promises';

test('Node recipe loader covers the native catalog and avoids unrelated operation modules',async()=>{
 const paths=JSON.parse(await readFile(new URL('../packages/sdk/dist/node-operations.json',import.meta.url),'utf8'));
 const config=JSON.parse(await readFile(new URL('../vendor/cyberchef/src/core/config/OperationConfig.json',import.meta.url),'utf8'));
 assert.deepEqual(Object.keys(paths).sort(),Object.keys(config).sort());
 assert.match(paths['Vigenère Decode'],/VigenèreDecode\.mjs$/);
 const loaded=[];
 const hooks=registerHooks({resolve(specifier,context,nextResolve){const result=nextResolve(specifier,context);loaded.push(result.url);return result;}});
 try{
  const {default:Chef}=await import('../packages/adapters/src/recipe-engine.mjs');
  const yaml=await new Chef().bake('items:\n  - name: Alice',[{op:'YAML to JSON',args:[]}],{returnType:'string'});
  assert.deepEqual(JSON.parse(yaml.result),{items:[{name:'Alice'}]});assert.equal(yaml.error,false);
  const hash=await new Chef().bake('abc',[{op:'RIPEMD',args:['160']}],{returnType:'string'});
  assert.equal(hash.result,'8eb208f7e05d987a9b044a8e98c6b087f15a0bfc');assert.equal(hash.error,false);
  assert.ok(loaded.some(url=>url.endsWith('/operations/YAMLToJSON.mjs')));
  assert.ok(loaded.some(url=>url.endsWith('/operations/RIPEMD.mjs')));
  assert.equal(loaded.some(url=>/\/config\/modules\/|\/tesseract.js\/|\/jimp\/|\/openpgp\//.test(url)),false);
 }finally{hooks.deregister();}
});

test('Node recipe loader preserves native Fork, disabled steps, breakpoints and error progress',async()=>{
 const {recipes,defaultArgs}=await import('../packages/sdk/dist/index.js');
 const input={type:'text',value:'a\nb'};
 const fork=await recipes.run({input,recipe:[{op:'Fork',args:['\n','\n',false]},{op:'To Upper case',args:defaultArgs('To Upper case')}]});
 assert.equal(fork.ok,true,JSON.stringify(fork));assert.equal(fork.data.value,'A\nB');
 const paused=await recipes.run({input,recipe:[{op:'To Upper case',args:defaultArgs('To Upper case'),disabled:true},{op:'To Lower case',args:defaultArgs('To Lower case'),breakpoint:true}]});
 assert.equal(paused.ok,true,JSON.stringify(paused));assert.equal(paused.data.value,'a\nb');
 const invalid=await recipes.run({input:{type:'text',value:'a:\n  b: 1\n c: 2'},recipe:[{op:'YAML to JSON',args:[]}]});
 assert.equal(invalid.ok,false);assert.equal(invalid.error.stepIndex,0);assert.match(invalid.error.message,/YAML/);
});
