import test from 'node:test';
import assert from 'node:assert/strict';
import {executeBatch4} from '../packages/core/src/batch4.js';
import {evaluateMath} from '../packages/core/src/math-evaluator.js';
import {batch4Tools} from '../packages/core/src/batch4-catalog.js';
import {createChronometer,deviceInformation,unavailable} from '../packages/core/src/browser-tools.js';
import {tools} from '../packages/sdk/dist/index.js';
const run=executeBatch4,j=async(...args)=>JSON.parse(await run(...args));
const fail=(...args)=>assert.rejects(()=>run(...args));
test('batch4 53 ULID alphabet, timestamp decoding, sort and randomness',async()=>{
 const a=(await run('ulid','',{count:100,timestamp:'1735689600000'})).split('\n'),b=await run('ulid','',{count:1,timestamp:'1735689600001'});
 assert.equal(new Set(a).size,100);assert.ok(a.every(v=>/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(v)));assert.ok(a.every(v=>v<b));
 assert.equal([...a[0].slice(0,10)].reduce((n,c)=>n*32+'0123456789ABCDEFGHJKMNPQRSTVWXYZ'.indexOf(c),0),1735689600000);
 await fail('ulid','',{timestamp:'281474976710656'});await fail('ulid','',{timestamp:'1.5'});
});
test('batch4 54 Roman representative, every supported integer and invalid forms',async()=>{
 assert.equal(await run('roman','1994'),'MCMXCIV');assert.equal(await run('roman','MCMXCIV',{direction:'decode'}),'1994');
 for(let n=1;n<=3999;n++)assert.equal(await run('roman',await run('roman',String(n)),{direction:'decode'}),String(n));
 for(const s of ['IIII','IC','VX','MMMM',''])await fail('roman',s,{direction:'decode'});await fail('roman','4000');await fail('roman','1.2');
});
test('batch4 55 provider-specific aliases preserve unknown local parts',async()=>{
 assert.equal(await run('emailnormalize','Alice.Example+news@googlemail.com\nUser.Name+tag@Example.org\nFoo.Bar+tag@outlook.com\nAlice-news@yahoo.com'), 'aliceexample@gmail.com\nUser.Name+tag@example.org\nfoo.bar@outlook.com\nalice@yahoo.com');
 assert.equal(await run('emailnormalize','A.B-tag@icloud.com'),'a.b-tag@icloud.com');await fail('emailnormalize','a@@gmail.com');
});
test('batch4 56 meta attributes escape quotes and generate page/OG/card templates',async()=>{
 const r=await run('metatags','A "B" <C>',{description:'x & "y"'});assert.match(r,/<title>A &quot;B&quot; &lt;C&gt;<\/title>/);assert.match(r,/property="og:title"/);assert.match(r,/name="twitter:card"/);assert.match(r,/x &amp; &quot;y&quot;/);await fail('metatags','');await fail('metatags','title',{url:'javascript:alert(1)'});
});
test('batch4 57 unavailable browser fields are explicit',()=>{const data=deviceInformation({navigator:{language:'zh-CN',languages:['zh-CN'],userAgent:'test'},screen:{width:390,height:844},innerWidth:390,innerHeight:844});assert.equal(data.语言,'zh-CN');assert.equal(data.视口宽度,390);assert.equal(data.设备内存GB,unavailable);});
test('batch4 59 SVG dimensions, XML text and no raw markup',async()=>{const r=await run('svgplaceholder','<script> & "你好"',{width:321,height:123});assert.match(r,/width="321" height="123"/);assert.match(r,/&lt;script&gt; &amp; &quot;你好&quot;/);await fail('svgplaceholder','x',{background:'red'});});
test('batch4 60 math precedence, right-associative exponent, functions and syntax',()=>{
 for(const [s,n]of [['2+3*4',14],['(2+3)*4',20],['sqrt(16)+sin(pi/2)',5],['2^3^2',512],['-2^2',-4],['2^-2',.25],['max(2,3,5)+pow(2,3)',13],['1e3+0.5',1000.5],['log10(100)+log2(8)',5]])assert.equal(evaluateMath(s),n);
 for(const s of ['2+','sqrt(-1)','1/0','pow(2)','2(3)','globalThis.process','constructor(1)','sin(1,2)','1;alert(1)','()'])assert.throws(()=>evaluateMath(s));
});
test('batch4 61 percentage modes and zero bases',async()=>{assert.equal((await j('percentage','50')).结果,20);assert.equal((await j('percentage','200',{mode:'part',b:'25'})).结果,50);assert.equal((await j('percentage','50',{mode:'ratio',b:'200'})).结果,25);assert.equal((await j('percentage','50',{mode:'increase',b:'20'})).结果,60);assert.equal((await j('percentage','50',{mode:'decrease',b:'20'})).结果,40);await fail('percentage','0');await fail('percentage','1',{mode:'ratio',b:'0'});});
test('batch4 62 ETA fixed sample is 5 hours and deterministic finish',async()=>{const r=await j('eta','500',{start:'2025-01-01T00:00:00Z'});assert.equal(r.总耗时秒,18000);assert.equal(r.结束时间,'2025-01-01T05:00:00.000Z');await fail('eta','500',{amount:'0'});await fail('eta','500',{start:'bad'});});
test('batch4 63 temperature scales round trip and absolute zero',async()=>{for(const [v,unit]of [['0','C'],['32','F'],['273.15','K'],['491.67','R'],['0','Re']]){const r=await j('temperature',v,{unit});assert.equal(r['摄氏 °C'],0);assert.equal(r['华氏 °F'],32);assert.equal(r['开尔文 K'],273.15);}await fail('temperature','-1',{unit:'K'});await fail('temperature','');});
test('batch4 64 chronometer excludes paused time and catches up after no redraws',()=>{let now=0;const c=createChronometer(()=>now);c.start();now=1000;assert.equal(c.pause().耗时毫秒,1000);now=9000;assert.equal(c.read().耗时毫秒,1000);c.start();now=12000;assert.equal(c.read().耗时毫秒,4000);c.start();now=13000;assert.equal(c.pause().耗时毫秒,5000);assert.equal(c.reset().耗时毫秒,0);assert.equal(c.read().状态,'未开始');});
test('batch4 65 fixed samples population variance and unit-aware Markdown',async()=>{const r=await j('benchmark','A: 1,2,3\nB: 2,4,6');assert.equal(r.统计[0].均值,2);assert.equal(r.统计[0].总体方差,2/3);assert.equal(r.统计[1].均值,4);assert.equal(r.统计[1].总体方差,8/3);assert.match(r.Markdown,/总体方差 \(ms²\)/);assert.match((await j('benchmark','a|b: 1')).Markdown,/a\\\|b/);await fail('benchmark','A:');await fail('benchmark','A: 1, nope');});
test('batch4 66 Unicode numeronyms and short string boundaries',async()=>{assert.equal(await run('numeronym','internationalization'),'i18n');assert.equal(await run('numeronym','abc',{head:2,tail:2}),'abc');assert.equal(await run('numeronym','甲😀乙丙'),'甲2丙');assert.equal(await run('numeronym','abcd',{head:0,tail:0}),'4');});
test('batch4 67 SDK reuses native Lorem words then formats exact paragraphs/sentences',async()=>{
 const params={paragraphs:2,sentences:3,words:7,startWithLorem:true,format:'text'};const r=await tools.run({toolId:'text.lorem',input:{type:'text',value:''},params});assert.equal(r.ok,true,JSON.stringify(r));const ps=r.data.value.split('\n\n');assert.equal(ps.length,2);assert.ok(ps.every(p=>p.split('.').filter(Boolean).length===3));assert.ok(ps.every(p=>p.split('.').filter(Boolean).every(s=>s.trim().split(' ').length===7)));assert.match(ps[0],/^Lorem ipsum dolor sit amet/);
 const h=await tools.run({toolId:'text.lorem',input:{type:'text',value:''},params:{...params,format:'html'}});assert.equal((h.data.value.match(/<p>/g)||[]).length,2);
 const bad=await tools.run({toolId:'text.lorem',input:{type:'text',value:''},params:{paragraphs:100,sentences:100,words:100}});assert.equal(bad.ok,false);
});
test('batch4 SDK exposes exactly 15 searchable tools, rejects invalid params and browser-only Node calls',async()=>{assert.equal(batch4Tools.length,15);for(const t of batch4Tools){assert.equal(tools.describe(t.sdk).legacyId,t.id);assert.ok(tools.search({query:t.name,limit:100}).some(r=>r.id===t.sdk));assert.equal((await tools.run({toolId:t.sdk,input:{type:'text',value:''},params:{unexpected:true}})).ok,false);if(t.browser)assert.equal((await tools.run({toolId:t.sdk,input:{type:'text',value:''}})).error.code,'BROWSER_REQUIRED');}const r=await tools.run({toolId:'image.svg-placeholder',input:{type:'text',value:'x'},params:{width:0}});assert.equal(r.ok,false);});
