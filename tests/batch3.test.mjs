import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac} from 'node:crypto';
import {executeBatch3} from '../packages/core/src/batch3.js';
import {batch3Tools} from '../packages/core/src/batch3-catalog.js';
import {tools} from '../packages/sdk/dist/index.js';
import {qrCode,wifiPayload} from '../packages/core/src/qrcode.js';
import jsQR from '../vendor/cyberchef/node_modules/jsqr/dist/jsQR.js';
import {shellWords} from '../packages/core/src/docker-compose.js';
import {chmod} from '../packages/core/src/network.js';
import * as yaml from '../vendor/cyberchef/node_modules/js-yaml/dist/js-yaml.mjs';
import prefixes from '../packages/core/src/data/mac-prefixes.json' with {type:'json'};
const run=executeBatch3,j=async(...args)=>JSON.parse(await run(...args));
const fail=(...args)=>assert.rejects(()=>run(...args));
test('batch3 36 unified IPv4 input formats, unsigned boundaries and mapped address',async()=>{
 for(const text of ['192.0.2.1','3221225985','0xc0000201','0b11000000000000000000001000000001']){const r=await j('ipv4',text);assert.equal(r.十进制,'3221225985');assert.equal(r['IPv6 映射'],'::ffff:192.0.2.1');}
 assert.equal((await j('ipv4','4294967295')).IPv4,'255.255.255.255');for(const text of ['999.0.0.1','4294967296','-1','1.2.3'])await fail('ipv4',text);
});
test('batch3 37 subnet /0 /24 /31 /32 RFC3021 semantics',async()=>{
 const r=await j('subnet','192.0.2.9/24');assert.equal(r.网络地址,'192.0.2.0');assert.equal(r.广播地址,'192.0.2.255');assert.equal(r.可用主机数,254);
 const a=await j('subnet','192.0.2.9/31');assert.equal(a.首个主机,'192.0.2.8');assert.equal(a.末个主机,'192.0.2.9');assert.equal(a.可用主机数,2);
 assert.equal((await j('subnet','192.0.2.9/32')).可用主机数,1);assert.equal((await j('subnet','0.0.0.0/0')).地址数,4294967296);await fail('subnet','192.0.2.9/33');
});
test('batch3 38 non-aligned range distinguishes covering and exact CIDRs',async()=>{
 const r=await j('iprange','192.0.2.9',{end:'192.0.2.20'});assert.equal(r.地址数,12);assert.equal(r.覆盖CIDR,'192.0.2.0/27');assert.equal(r.向前多出,9);assert.equal(r.向后多出,11);assert.equal(r.精确CIDR,'192.0.2.9/32\n192.0.2.10/31\n192.0.2.12/30\n192.0.2.16/30\n192.0.2.20/32');
 assert.equal((await j('iprange','0.0.0.0',{end:'255.255.255.255'})).覆盖CIDR,'0.0.0.0/0');await fail('iprange','192.0.2.20',{end:'192.0.2.9'});
});
test('batch3 39 chmod every octal mode round trips including special bits',()=>{for(let n=0;n<4096;n++){const octal=n.toString(8).padStart(3,'0');assert.equal(chmod(chmod(octal).符号).八进制,octal);}assert.equal(chmod('755').符号,'rwxr-xr-x');assert.throws(()=>chmod('888'));});
test('batch3 40 RFC6238 vectors, independent SHA256/512, epoch and exact boundaries',async()=>{
 const secret='GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';for(const [time,expected]of [[59,'94287082'],[1111111109,'07081804'],[1111111111,'14050471'],[20000000000,'65353130']])assert.equal((await j('otp',secret,{timestamp:String(time),digits:8})).验证码,expected);
 for(const algorithm of ['SHA256','SHA512']){const counter=Buffer.alloc(8);counter.writeBigUInt64BE(1n);const h=createHmac(algorithm.toLowerCase(),Buffer.from('12345678901234567890')).update(counter).digest(),offset=h.at(-1)&15,expected=String((h.readUInt32BE(offset)&0x7fffffff)%1e6).padStart(6,'0');assert.equal((await j('otp',secret,{timestamp:'59',algorithm})).验证码,expected);}
 const old=(await j('otp',secret,{timestamp:'59'})).验证码;assert.equal((await j('otp',secret,{timestamp:'60',token:old})).校验,'校验失败');assert.equal((await j('otp',secret,{timestamp:'60',token:old,window:1})).匹配偏移,-1);assert.equal((await j('otp',secret,{timestamp:'60'})).剩余秒数,30);assert.equal((await j('otp',secret,{timestamp:'60',epoch:1})).验证码,old);await fail('otp','bad!');await fail('otp',secret,{timestamp:'-1'});
});
test('batch3 41 MIME uses complete static bidirectional one-to-many index',async()=>{
 const rows=await j('mime','png');assert.ok(rows.some(r=>r.MIME==='image/png'));assert.ok((await j('mime','image/png'))[0].扩展名.includes('png'));assert.ok((await j('mime','xml')).length>1);assert.deepEqual(await j('mime','no-such-extension'),[]);
});
// 独立 jsQR 解码器读取实际 SVG 路径光栅化结果，不依赖生成器的矩阵。
export function decodeSvg(svg){const n=Number(svg.match(/viewBox="0 0 (\d+)/)[1]),size=8,width=n*size,data=new Uint8ClampedArray(width*width*4).fill(255);const fg=svg.match(/<path fill="(#[\da-f]+)" d="(M[^\"]*h1v1h-1z[^\"]*)"/i);assert.ok(fg);const rgb=fg[1].slice(1).match(/../g).map(h=>parseInt(h,16));for(const [,x,y]of fg[2].matchAll(/M(\d+),(\d+)h1v1h-1z/g))for(let dy=0;dy<size;dy++)for(let dx=0;dx<size;dx++){const p=((Number(y)*size+dy)*width+Number(x)*size+dx)*4;data.set([...rgb,255],p);}return jsQR(data,width,width)?.data;}
test('batch3 42 QR SVG has configured colors and independent decoder restores Unicode text',()=>{const text='https://example.com/?q=你好&x=1',r=qrCode(text,{foreground:'#123456',background:'#fefefe'});assert.ok(r.SVG.includes('#123456'));assert.ok(r.SVG.includes('#fefefe'));assert.equal(decodeSvg(r.SVG),text);assert.throws(()=>qrCode(''));assert.throws(()=>qrCode('hi',{foreground:'red'}));});
test('batch3 43 Wi-Fi escapes separators, hidden network and no-password',()=>{
 const ssid='Guest;:,,"\\',payload=wifiPayload(ssid,{ssidPassword:'p;a:ss\\',hidden:true});assert.equal(payload,'WIFI:T:WPA;S:Guest\\;\\:\\,\\,\\"\\\\;P:p\\;a\\:ss\\\\;H:true;;');assert.equal(decodeSvg(qrCode(payload).SVG),payload);assert.equal(wifiPayload('open',{security:'nopass',ssidPassword:'ignored'}),'WIFI:T:nopass;S:open;P:;H:false;;');assert.throws(()=>wifiPayload('a'.repeat(33)));
});
test('batch3 44 Safe Links extracts exactly one URL encoding layer',async()=>{const target='https://example.com/?q=%25&lang=zh#hash';assert.equal(await run('safelink','https://nam.safelinks.protection.outlook.com/?url='+encodeURIComponent(target)+'&data=x'),target);await fail('safelink','https://example.com');await fail('safelink','https://safelinks.protection.outlook.com.evil.test/?url=x');});
test('batch3 45 cron static schedules and five-field validation',async()=>{assert.equal(await run('crontab',''),'0 9 * * 1-5');assert.equal(await run('crontab','',{schedule:'custom',minute:'*/15',hour:'9-17',weekday:'1,3,5'}),'*/15 9-17 * * 1,3,5');assert.equal(await run('crontab','',{schedule:'everyMinute'}),'* * * * *');await fail('crontab','',{minute:'60'});await fail('crontab','',{schedule:'custom',minute:'*/0'});});
test('batch3 46 shell quotes, escapes, attached options, booleans and YAML semantics',async()=>{
 const r=yaml.load(await run('dockercompose','docker run -dit --name web -p8080:80 -v "/tmp/site data:/data:ro" -e "TITLE=Hello world" --restart=always nginx sh -c "echo hello"'));const s=r.services.web;assert.equal(s.image,'nginx');assert.deepEqual(s.ports,['8080:80']);assert.deepEqual(s.volumes,['/tmp/site data:/data:ro']);assert.deepEqual(s.environment,['TITLE=Hello world']);assert.deepEqual(s.command,['sh','-c','echo hello']);assert.equal(s.tty,true);assert.deepEqual(shellWords("'a b' \"c\\q\" a\\ b"),['a b','c\\q','a b']);await fail('dockercompose','docker run --unknown x nginx');await fail('dockercompose','docker run -e "bad');
});
test('batch3 47–49 static references search by code, task and topic',async()=>{assert.equal((await j('httpstatus','104'))[0].name,'Upload Resumption Supported');assert.match((await j('httpstatus','306'))[0].description,/未使用/);assert.deepEqual(await j('httpstatus','429'),await j('httpstatus','Too Many Requests'));assert.match((await j('gitmemo','撤销暂存'))[0].command,/restore --staged/);const rows=await j('regexmemo','捕获组');assert.ok(rows.length>1);for(const row of await j('regexmemo',''))assert.doesNotThrow(()=>new RegExp(row.pattern,row.flags));});
test('batch3 50 IEEE longest prefix match and unknown result stay local',async()=>{assert.equal((await j('maclookup','00:1b:63:00:00:01')).厂商,'Apple, Inc.');for(const length of [7,9]){const prefix=Object.keys(prefixes).find(p=>p.length===length),mac=prefix.padEnd(12,'0');assert.equal((await j('maclookup',mac)).厂商,prefixes[prefix]);}assert.match((await j('maclookup','02:00:00:00:00:01')).厂商,/未知/);await fail('maclookup','zz:00:00');});
test('batch3 51 MAC prefix, case, separators and local unicast random generation',async()=>{const rows=(await run('macgen','',{prefix:'ab-cd-ef',uppercase:true,separator:'-',count:20})).split('\n');assert.ok(rows.every(r=>/^AB-CD-EF(?:-[A-F0-9]{2}){3}$/.test(r)));const local=await run('macgen','',{prefix:'',separator:'none',count:1});assert.equal(parseInt(local.slice(0,2),16)&3,2);assert.match(await run('macgen','',{separator:'.',count:1}),/^02ab\.[\da-f]{4}\.[\da-f]{4}$/);await fail('macgen','',{prefix:'abc'});});
test('batch3 52 ULA upstream hash, /48 /64, subnet and EUI64; upstream MAC rules',async()=>{const mac='20:37:06:12:34:56',time='1735689600000',r=await j('ula',mac,{timestamp:time,subnetId:'abcd'}),h=createHash('sha1').update(time+mac).digest('hex').slice(-10),p=`fd${h.slice(0,2)}:${h.slice(2,6)}:${h.slice(6)}`;assert.equal(r.ULA,p+'::/48');assert.equal(r.子网,p+':abcd::/64');assert.equal(r.地址,p+':abcd:2237:6ff:fe12:3456');assert.match((await j('ula','20:37:06',{timestamp:time})).说明,/3～6/);await fail('ula','203706123456');await fail('ula',mac,{subnetId:'10000'});});
test('batch3 SDK catalog covers exactly 17 tools and validates params',async()=>{assert.equal(batch3Tools.length,17);for(const t of batch3Tools){assert.equal(tools.describe(t.sdk).legacyId,t.id);assert.ok(tools.search({query:t.name,limit:100}).some(r=>r.id===t.sdk));const result=await tools.run({toolId:t.sdk,input:{type:'text',value:''},params:{unexpected:true}});assert.equal(result.ok,false);}});
