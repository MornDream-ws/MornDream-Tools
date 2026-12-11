import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tools,http,blankRequest} from '../packages/sdk/dist/index.js';
const run=(toolId,value,params={},type='text')=>tools.run({toolId,input:type==='bytes'?{type,encoding:'base64',value}:{type,value},params});
const text=async(...args)=>{const r=await run(...args);assert.equal(r.ok,true,JSON.stringify(r));return r.data.value;};
test('batch1 JSON viewer preserves node types and diff ignores key order',async()=>{
 assert.deepEqual(JSON.parse(await text('json.view','{"a":null,"b":"null","items":[1,true]}')),{a:null,b:'null',items:[1,true]});
 assert.deepEqual(JSON.parse(await text('json.diff','{"b":2,"a":1}',{other:'{"a":1,"b":2}'})),[]);
 assert.deepEqual(JSON.parse(await text('json.diff','{"a/b":[1,2],"gone":null}',{other:'{"a/b":[1,3],"new":false}'})),[{path:'/a~1b/1',type:'修改',before:2,after:3},{path:'/gone',type:'删除',before:null},{path:'/new',type:'新增',after:false}]);
 assert.deepEqual(JSON.parse(await text('json.diff','null',{other:'"null"'})),[{path:'',type:'修改',before:null,after:'null'}]);
 assert.equal((await run('json.view','{bad')).ok,false);assert.equal((await run('json.diff','{}',{other:'bad'})).ok,false);
});
test('batch1 dates map seconds, milliseconds and ISO to one instant',async()=>{
 for(const [value,format]of [['1735689600','seconds'],['1735689600000','milliseconds'],['2025-01-01T00:00:00Z','iso'],['45658','excel'],['677485800000000000000000','mongo']]){
  const out=JSON.parse(await text('time.convert',value,{format,timezone:'Asia/Shanghai'}));assert.equal(out.UTC,'2025-01-01T00:00:00.000Z');assert.equal(out.时区时间,'2025-01-01 08:00:00');assert.equal(out.时区偏移,'+08:00');
 }
 assert.equal((await run('time.convert','2025-02-30T00:00:00Z',{format:'iso'})).ok,false);
 assert.equal((await run('time.convert','invalid',{format:'seconds'})).ok,false);assert.equal((await run('time.convert','0',{timezone:'invalid'})).ok,false);
});
test('batch1 Basic Auth shares encoding with HTTP preparation',async()=>{
 const header=await text('http.basic-auth','',{username:'alice',password:'test'});assert.equal(header,'Basic YWxpY2U6dGVzdA==');assert.equal(Buffer.from(header.slice(6),'base64').toString(),'alice:test');
 const r=blankRequest('basic');r.url='https://example.com';r.auth={type:'basic',username:'alice',password:'test'};assert.equal(http.prepare(r).data.headers.find(([k])=>k==='authorization')[1],header);
 assert.equal(Buffer.from((await text('http.basic-auth','',{username:'用户',password:'密:码'})).slice(6),'base64').toString(),'用户:密:码');assert.equal((await run('http.basic-auth','',{username:'a:b'})).ok,false);
});
test('batch1 YAML shortcut returns parseable nested lists and errors on bad indentation',async()=>{
 const out=await text('yaml.to-json','items:\n  - name: Alice\n    tags: [dev, tools]\n  - name: Bob');assert.deepEqual(JSON.parse(out).items,[{name:'Alice',tags:['dev','tools']},{name:'Bob'}]);assert.equal((await run('yaml.to-json','a:\n  b: 1\n c: 2')).ok,false);
});
test('batch1 arbitrary file Base64 retains all byte values including zero',async()=>{
 const bytes=Buffer.from(Array.from({length:256},(_,i)=>i));const encoded=await text('encoding.base64-file',bytes.toString('base64'),{direction:'encode'},'bytes');assert.equal(encoded,bytes.toString('base64'));
 const decoded=await run('encoding.base64-file','data:application/octet-stream;base64,'+encoded,{direction:'decode'});assert.equal(decoded.ok,true,JSON.stringify(decoded));assert.equal(decoded.data.type,'bytes');assert.deepEqual(Buffer.from(decoded.data.value,'base64'),bytes);assert.equal((await run('encoding.base64-file','%%%bad',{direction:'decode'})).ok,false);
});
test('batch1 native shortcuts preserve YAML types and round trip HTML and binary',async()=>{
 const original={items:[1,true,null,{name:'Alice'}]};const yaml=await text('json.to-yaml',JSON.stringify(original));assert.deepEqual(JSON.parse(await text('yaml.to-json',yaml)),original);assert.equal((await run('json.to-yaml','{bad')).ok,false);
 for(const [id,value]of [['encoding.html-entities','<p>A & B</p>'],['encoding.binary','ABC'],['encoding.binary','你好🌏']]){const encoded=await text(id,value,{direction:'encode'});assert.equal(await text(id,encoded,{direction:'decode'}),value);}
 assert.equal(await text('encoding.binary','ABC'), '01000001 01000010 01000011');assert.equal((await run('encoding.binary','01000001 010',{direction:'decode'})).ok,false);
 assert.equal((await run('encoding.html-entities','x',{direction:'invalid'})).ok,false);
 assert.equal((await text('text.nato','ABC')).trim(),'Alfa Bravo Charlie');
});
test('batch1 User-Agent shortcut translates labels while preserving iOS and unknown fields',async()=>{
 const ua=await text('user-agent.parse','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');assert.match(ua,/Chrome/);assert.match(ua,/Windows/);assert.match(await text('user-agent.parse','unrecognized-agent'),/未知（未识别）/);
 const ios=await text('user-agent.parse','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');assert.match(ios,/iOS/);
});
test('batch1 bcrypt generates, matches and rejects changed passwords or invalid parameters',async()=>{
 const hash=await text('crypto.bcrypt','MDTools-test',{rounds:4});assert.match(hash,/^\$2[ab]\$04\$/);
 assert.equal(await text('crypto.bcrypt','MDTools-test',{bcryptMode:'compare',bcryptHash:hash}),'校验通过：密码匹配');assert.equal(await text('crypto.bcrypt','MDTools-tesu',{bcryptMode:'compare',bcryptHash:hash}),'校验失败：密码不匹配');
 assert.equal((await run('crypto.bcrypt','test',{rounds:0})).ok,false);assert.equal((await run('crypto.bcrypt','test',{bcryptMode:'compare',bcryptHash:'invalid'})).ok,false);
});
test('batch1 random port is decimal and within the fixed inclusive range',async()=>{
 for(let i=0;i<3;i++){const value=await text('network.random-port','');assert.match(value,/^\d+$/);assert.ok(Number(value)>=1024&&Number(value)<=65535);}
});
