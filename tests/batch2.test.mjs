import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac,createPublicKey,createPrivateKey,sign,verify,createCipheriv} from 'node:crypto';
import {tools,recipes,buildQuickRecipe} from '../packages/sdk/dist/index.js';
import {parseToml,stringifyToml,yaml} from '../packages/core/src/formats/toml.js';
import {xmlToJson,jsonToXml,formatXml} from '../packages/core/src/formats/xml.js';
import {batch2Tools} from '../packages/core/src/batch2-catalog.js';
import {executeBatch2} from '../packages/core/src/batch2.js';
const run=(toolId,value='',params={})=>tools.run({toolId,input:{type:'text',value},params});
const text=async(...args)=>{const r=await run(...args);assert.equal(r.ok,true,JSON.stringify(r));return r.data.value;};
const fail=async(...args)=>assert.equal((await run(...args)).ok,false);
test('batch2 14 all hash algorithms, encodings and native mapping match reference vectors',async()=>{
 const results=JSON.parse(await text('crypto.hash','abc',{multiple:true}));
 for(const [name,value]of Object.entries(results))if(name!=='SHA3')assert.equal(value,createHash(name.replace('-','').toLowerCase()).update('abc').digest('hex'));
 assert.equal(results.SHA3,'18587dc2ea106b9a1563e32b3312421ca164c7f1f07bc922a9c83d77cea3a1e5d0c69910739025372dc14ac9642629379540c17e2a65b19d77aa511a9d00bb96');
 for(const encoding of ['base64','base64url'])assert.equal(await text('crypto.hash','abc',{encoding}),createHash('sha256').update('abc').digest(encoding));
 assert.equal(await text('crypto.hash','abc',{algorithm:'MD5',encoding:'binary'}),[...Buffer.from(results.MD5,'hex')].map(v=>v.toString(2).padStart(8,'0')).join(''));
 const recipe=buildQuickRecipe('hash','abc',{algorithm:'RIPEMD160'}),r=await recipes.run({input:{type:'text',value:'abc'},recipe});assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.data.value,results.RIPEMD160);
 await fail('crypto.hash','abc',{algorithm:'invalid'});
});
test('batch2 15 HMAC SHA256/SHA512 known vectors and native recipe encodings',async()=>{
 const input='The quick brown fox jumps over the lazy dog';
 for(const algorithm of ['SHA-256','SHA-512']){
  const expected=createHmac(algorithm.replace('-','').toLowerCase(),'key').update(input).digest('hex');assert.equal(await text('crypto.hmac',input,{key:'key',algorithm}),expected);
  const recipe=buildQuickRecipe('hmac',input,{key:'key',algorithm,encoding:'base64'}),r=await recipes.run({input:{type:'text',value:input},recipe});assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.data.value,Buffer.from(expected,'hex').toString('base64'));
 }
 await fail('crypto.hmac',input,{encoding:'bad'});
});
test('batch2 16 secure token respects digits, Unicode custom alphabet and length',async()=>{
 assert.match(await text('crypto.token','',{charset:'digits',length:100}),/^\d{100}$/);
 const result=await text('crypto.token','',{charset:'custom',customChars:'甲乙😀',length:37});assert.equal([...result].length,37);assert.ok([...result].every(x=>'甲乙😀'.includes(x)));
 await fail('crypto.token','',{length:0});await fail('crypto.token','',{charset:'custom',customChars:''});
});
test('batch2 17 UUID named RFC vectors, NIL, time/random variants and invalid namespace',async()=>{
 const namespace='6ba7b810-9dad-11d1-80b4-00c04fd430c8';
 for(const [version,expected]of [['v3','5df41881-3aed-3515-88a7-2f4a814cf09e'],['v5','2ed6657d-e927-568b-95e1-2665a8aea6a2']]){const out=await text('crypto.uuid','www.example.com',{namespace,version,count:2});assert.deepEqual(out.split('\n'),[expected,expected]);}
 assert.equal(await text('crypto.uuid','',{version:'NIL',count:1}),'00000000-0000-0000-0000-000000000000');
 for(const version of ['v1','v4'])assert.match(await text('crypto.uuid','',{version,count:1}),new RegExp('^[a-f0-9]{8}-[a-f0-9]{4}-'+version[1]+'[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$'));
 await fail('crypto.uuid','name',{version:'v5',namespace:'bad'});await fail('crypto.uuid','',{count:-1});
});
test('batch2 18 upstream AES OpenSSL fixture and independent raw AES, modes, other ciphers',async()=>{
 const fixture='U2FsdGVkX1/EC3+6P5dbbkZ3e1kQ5o2yzuU0NHTjmrKnLBEwreV489Kr0DIB+uBs';
 assert.equal(await text('crypto.encryption',fixture,{direction:'decode',password:'my secret key'}),'Lorem ipsum dolor sit amet');
 const emptyCipher=await text('crypto.encryption','');assert.equal(await text('crypto.encryption',emptyCipher,{direction:'decode'}),'');
 const key='000102030405060708090a0b0c0d0e0f',iv='101112131415161718191a1b1c1d1e1f',cipher=createCipheriv('aes-128-cbc',Buffer.from(key,'hex'),Buffer.from(iv,'hex')),expected=Buffer.concat([cipher.update('MDTools 测试'),cipher.final()]).toString('hex');
 assert.equal(await text('crypto.encryption','MDTools 测试',{keyMode:'raw',key,iv,cipherEncoding:'hex'}),expected);
 for(const algorithm of ['AES','TripleDES','Rabbit','RC4']){const opts={cipher:algorithm,password:'test',salt:'0001020304050607'},out=await text('crypto.encryption','Hello 测试',opts);assert.equal(await text('crypto.encryption',out,{...opts,direction:'decode'}),'Hello 测试');}
 for(const cipherMode of ['CBC','ECB','CFB','OFB','CTR']){const opts={cipherMode,keyMode:'raw',key,iv},out=await text('crypto.encryption','模式验证',opts);assert.equal(await text('crypto.encryption',out,{...opts,direction:'decode'}),'模式验证');}
 await fail('crypto.encryption','x',{keyMode:'raw',key:'00'});await fail('crypto.encryption','bad',{direction:'decode'});await fail('crypto.encryption',fixture,{direction:'decode',password:'wrong'});
});
test('batch2 19 native RSA generates matching public and private keys',async()=>{
 const pem=await text('crypto.rsa-key-pair','',{bits:1024}),pub=pem.match(/-----BEGIN PUBLIC KEY-----[\s\S]*?-----END PUBLIC KEY-----/)[0],priv=pem.match(/-----BEGIN RSA PRIVATE KEY-----[\s\S]*?-----END RSA PRIVATE KEY-----/)[0];
 assert.equal(createPrivateKey(priv).asymmetricKeyDetails.modulusLength,1024);assert.equal(createPublicKey(priv).export({format:'pem',type:'spki'}).trim(),pub.trim());assert.equal(verify('sha256',Buffer.from('temporary test'),pub,sign('sha256',Buffer.from('temporary test'),priv)),true);
 await fail('crypto.rsa-key-pair','',{bits:512});
});
test('batch2 20 integers retain precision and use upstream base64 number alphabet',async()=>{
 const n='42540766411283223938465490632011909384',out=JSON.parse(await text('number.base',n));assert.equal(out['16 进制'],'20010db8000085a300000000ac1f8908');assert.equal(JSON.parse(await text('number.base',out['64 进制'],{fromBase:64}))['10 进制'],n);assert.equal(JSON.parse(await text('number.base','zz',{fromBase:64}))['10 进制'],'2275');assert.equal(JSON.parse(await text('number.base','-FF',{fromBase:16}))['10 进制'],'-255');
 const native=await recipes.run({input:{type:'text',value:n},recipe:buildQuickRecipe('integerbase',n,{fromBase:10,toBase:16})});assert.equal(native.ok,true,JSON.stringify(native));assert.equal(native.data.value,out['16 进制']);
 await fail('number.base','102',{fromBase:2});await fail('number.base','42',{toBase:65});
});
test('batch2 21 color HEX/RGB/HSL round trip and alpha preservation',async()=>{
 const out=JSON.parse(await text('color.convert','#1ea54c'));
 for(const value of [out.RGB,out.HSL,out.HWB,out.CMYK])assert.equal(JSON.parse(await text('color.convert',value)).HEX,out.HEX);
 assert.equal(JSON.parse(await text('color.convert','rgba(255, 0, 0, 0.5)')).HEX,'#ff000080');assert.equal(JSON.parse(await text('color.convert','red')).HEX,'#ff0000');await fail('color.convert','rgb(999,0,0)');await fail('color.convert','nonsense');
});
test('batch2 22–25 naming, list pipeline, slug and Unicode masking boundaries',async()=>{
 assert.equal(await text('text.case','XMLHttpRequest hello-world 42',{caseMode:'snake'}),'xml_http_request_hello_world_42');assert.equal(await text('text.case','XMLHttpRequest hello-world 42',{caseMode:'camel'}),'xmlHttpRequestHelloWorld42');await fail('text.case','x',{caseMode:'bad'});
 assert.equal(await text('text.list','a\n\nb',{prefix:'>',reverse:true}),'>b\n>\n>a');assert.equal(await text('text.list','b\na\nb\n',{unique:true,keepEmpty:false,sortOrder:'asc',listPrefix:'[',listSuffix:']',separator:','}),'[a,b]');await fail('text.list','x',{sortOrder:'bad'});
 assert.equal(await text('text.slug','Déjà   Vu! Hello, World'),'deja-vu-hello-world');assert.equal(await text('text.slug','Crème brûlée & Café',{separator:'_'}),'creme_brulee_and_cafe');await fail('text.slug','x',{separator:'bad'});
 assert.equal(await text('text.mask','1234567890'),'12******90');assert.equal(await text('text.mask','abc'),'abc');assert.equal(await text('text.mask','😀甲乙丙丁😀',{keepStart:1,keepEnd:1,maskChar:'●'}),'😀●●●●😀');await fail('text.mask','abc',{keepStart:-1});await fail('text.mask','abc',{maskChar:''});
});
test('batch2 26–29 YAML/SQL/XML formatting options and Markdown source tags',async()=>{
 const y=await text('yaml.format','z: 1\na:\n  z: 2\n  b: true',{sort:true,indent:4});assert.ok(y.startsWith('a:'));assert.match(y,/\n    b: true/);await fail('yaml.format','a:\n  b: 1\n c: 2');await fail('yaml.format','a: 1',{indent:0});
 const pg=await text('sql.format',"select id::text from users where active = true;",{dialect:'postgresql',keywordCase:'upper',indent:4});assert.match(pg,/SELECT/);assert.match(pg,/\n    id::text/);
 const mysql=await text('sql.format','SELECT `name` FROM `users` LIMIT 3;',{dialect:'mysql',keywordCase:'lower',useTabs:true});assert.match(mysql,/select/);assert.match(mysql,/\n\t`name`/);await fail('sql.format','select (',{dialect:'postgresql'});await fail('sql.format','select 1',{dialect:'bad'});
 const xml='<r id="x"><leaf>foo</leaf><p>Hello <b>world</b>!</p></r>',collapsed=await text('xml.format',xml),expanded=await text('xml.format',xml,{collapseContent:false,indent:4});assert.match(collapsed,/<leaf>foo<\/leaf>/);assert.match(expanded,/<leaf>\n        foo\n    <\/leaf>/);for(const x of [collapsed,expanded])assert.match(x,/<p>Hello <b>world<\/b>!<\/p>/);await fail('xml.format','<r><x></r>');await fail('xml.format',xml,{indent:11});
 assert.deepEqual(xmlToJson(formatXml('<r a="A &gt; B"><x>text</x></r>')),xmlToJson('<r a="A &gt; B"><x>text</x></r>'));
 const html=await text('markdown.to-html','# Hello\n\n- item\n\n```js\nconst x = "<";\n```');assert.match(html,/<h1>Hello<\/h1>/);assert.match(html,/<ul>/);assert.match(html,/<pre><code class="language-js">/);assert.match(html,/&lt;/);
});
test('batch2 30–33 shared TOML maps tables, table arrays and dates; YAML round trips and incompatibilities',async()=>{
 const input='title="MDTools"\ncreated=1979-05-27T07:32:00Z\nday=1979-05-27\ntime=07:32:00\n[owner]\nname="Alice"\n[[items]]\nx=1\n[[items]]\nx=2',value=JSON.parse(await text('toml.to-json',input));
 assert.deepEqual(value.owner,{name:'Alice'});assert.deepEqual(value.items,[{x:1},{x:2}]);assert.equal(value.created,'1979-05-27T07:32:00.000Z');assert.equal(value.day,'1979-05-27');assert.equal(value.time,'07:32:00.000');
 const data={owner:{name:'Alice',active:true},items:[{x:1},{x:2}],tags:['a','b']};assert.deepEqual(parseToml(await text('json.to-toml',JSON.stringify(data))),data);
 assert.deepEqual(yaml.load(await text('toml.to-yaml',input)),value);assert.deepEqual(parseToml(await text('yaml.to-toml',yaml.dump(data))),data);
 for(const id of ['toml.to-json','toml.to-yaml']){await fail(id,'x = [');await fail(id,'n=9223372036854775807');await fail(id,'n=nan');}
 await fail('json.to-toml','{"a":{"b":null}}');await fail('json.to-toml','[]');await fail('yaml.to-toml','a: null');await fail('yaml.to-toml','a: .nan');await fail('yaml.to-toml','a: &a [*a]');
 assert.throws(()=>stringifyToml({a:new Set([1])}),/不支持/);assert.throws(()=>parseToml('a=1\na=2'));
});
test('batch2 34–35 XML JSON mapping attributes, repeated/mixed nodes, roots, escaping and names',async()=>{
 const xml='<root id="1"><item>A</item><item>B &amp; C</item></root>',expected={root:{'@id':'1',item:[{'#text':'A'},{'#text':'B & C'}]}},value=JSON.parse(await text('xml.to-json',xml));assert.deepEqual(value,expected);assert.deepEqual(xmlToJson(await text('json.to-xml',JSON.stringify(value))),value);
 const mixed='<p id="a">Hello <b>world</b> &amp; <i>you</i>!</p>',m=xmlToJson(mixed);assert.deepEqual(m.p['#content'],['Hello ',{b:{'#text':'world'}},' & ',{i:{'#text':'you'}},'!']);assert.deepEqual(xmlToJson(jsonToXml(m)),m);
 const escaped=await text('json.to-xml','{"@quote":"a\\\"&\\n","#text":"<tag> & text"}',{rootName:'root'});assert.match(escaped,/&quot;/);assert.match(escaped,/&lt;tag&gt;/);assert.equal(xmlToJson(escaped).root['@quote'],'a"&\n');
 await fail('xml.to-json','<r><x></r>');await fail('xml.to-json','<a/><b/>');await fail('json.to-xml','{"root":{"bad name":1}}');await fail('json.to-xml','{"a":1,"b":2}');await fail('json.to-xml','{}',{rootName:'1bad'});
 assert.deepEqual(xmlToJson(formatXml('<a xml:space="preserve">  A <b>B</b> </a>')),xmlToJson('<a xml:space="preserve">  A <b>B</b> </a>'));
});
test('batch2 catalog exposes exactly 22 scoped entries and rejects unexpected parameters',async()=>{
 assert.equal(batch2Tools.length,22);for(const t of batch2Tools){assert.equal(tools.describe(t.sdk).legacyId,t.id);assert.ok(tools.search({query:t.name,limit:100}).some(x=>x.id===t.sdk));await fail(t.sdk,'',{unexpected:true});}
});
