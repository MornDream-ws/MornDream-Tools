import {chromium} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=path.resolve('dist'),prefix='/MornDream-Tools/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{try{const name=decodeURIComponent(req.url.split('?')[0]);if(!name.startsWith(prefix))throw Error('outside project path');const relative=name.slice(prefix.length)||'index.html',file=path.resolve(root,relative);if(!file.startsWith(root+path.sep))throw Error('invalid path');res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write'],acceptDownloads:true});const page=await context.newPage(),errors=[],records=[];
page.on('pageerror',e=>errors.push(e.message));
const open=async(id,query)=>{await page.locator('[data-action="search"]').click();await page.getByLabel('全站搜索').fill(query);await page.locator(`.search-result[data-action="tool:${id}"]`).click();await page.locator('h1').filter({hasText:query}).waitFor();};
const run=async(value)=>{if(value!==undefined)await page.locator('#input').fill(value);await page.locator('[data-action="run"]').click();await page.waitForFunction(()=>/处理完成|处理失败/.test(document.querySelector('#tool-status')?.textContent));return page.locator('#output').innerText();};
const pass=(id,result)=>{records.push({id,status:'通过',result});console.log('PASS '+id+' '+result);};
try{
 await page.goto(`http://127.0.0.1:${server.address().port}${prefix}`);await page.locator('#tool-status').waitFor();
 await open('yamljson','YAML 转 JSON');
 const yaml='project: MDTools\nitems:\n  - name: Alice\n    tags: [dev, tools]\n  - name: Bob';
 const out=await run(yaml);assert.deepEqual(JSON.parse(out).items,[{name:'Alice',tags:['dev','tools']},{name:'Bob'}]);
 await page.locator('[data-action="copy"]').click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),out);
 await run('a:\n  b: 1\n c: 2');assert.match(await page.locator('#tool-status').innerText(),/YAML|缩进/);assert.equal(await page.locator('#output').innerText(),'');
 pass('01','中文搜索 → 快捷表单 → Worker 配方 → 复制；嵌套列表及非法缩进');
 if(!process.env.BATCH1_YAML_ONLY){
 await open('jsonyaml','JSON 转 YAML');const original={items:[1,true,null,{name:'Alice'}]};const yamlOut=await run(JSON.stringify(original));
 await open('yamljson','YAML 转 JSON');assert.deepEqual(JSON.parse(await run(yamlOut)),original);await open('jsonyaml','JSON 转 YAML');await run('{bad');assert.match(await page.locator('#tool-status').innerText(),/处理失败/);pass('02','数组、布尔值、null 往返类型一致；非法 JSON 报错');
 await open('htmlentity','HTML 实体编解码');const html='<p>A & B</p>',entities=await run(html);assert.match(entities,/&lt;/);assert.match(entities,/&amp;/);await page.locator('[data-opt="direction"]').selectOption('decode');assert.equal(await run(entities),html);
 const invalidDirection=await page.evaluate(()=>window.MornDreamTools.tools.run({toolId:'encoding.html-entities',input:{type:'text',value:'x'},params:{direction:'invalid'}}));assert.equal(invalidDirection.ok,false);pass('03','尖括号与 & 双向还原；非法方向参数被拒绝');
 await open('binary','文本与二进制互转');const bits=await run('ABC');assert.equal(bits,'01000001 01000010 01000011');await page.locator('[data-opt="direction"]').selectOption('decode');assert.equal(await run(bits),'ABC');await run('01000001 010');assert.match(await page.locator('#tool-status').innerText(),/8 位/);pass('04','ABC 双向还原；8 位分组默认值和非法分组提示');
 await open('useragent','User-Agent 解析');const agent=await run('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');assert.match(agent,/Chrome/);assert.match(agent,/131/);assert.match(agent,/Windows/);assert.match(await run('unrecognized-agent'),/未知（未识别）/);pass('05','Chrome 131 / Windows 固定样例正确；未知字段有中文说明');
 await open('bcrypt','bcrypt 生成与比对');await page.locator('[data-opt="rounds"]').fill('4');const hash=await run('MDTools-test');assert.match(hash,/^\$2[ab]\$04\$/);
 await page.locator('[data-opt="rounds"]').fill('0');await run();assert.match(await page.locator('#tool-status').innerText(),/处理失败/);
 await page.locator('[data-opt="rounds"]').fill('4');await page.locator('[data-opt="bcryptMode"]').selectOption('compare');await page.locator('[data-opt="bcryptHash"]').fill(hash);assert.match(await run('MDTools-test'),/校验通过/);assert.match(await run('MDTools-tesu'),/校验失败/);
 await page.locator('[data-opt="bcryptHash"]').fill('invalid');await run();assert.match(await page.locator('#tool-status').innerText(),/有效的 bcrypt/);pass('06','生成哈希可校验；改一字符不匹配；非法轮数和哈希报错');
 await open('randomport','随机端口生成');for(let i=0;i<5;i++){const port=await run();assert.match(port,/^\d+$/);assert.ok(Number(port)>=1024&&Number(port)<=65535);}
 const portText=await page.locator('#output').innerText();await page.locator('[data-action="copy"]').click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),portText);pass('07','连续生成 5 次均在 1024～65535，十进制输出可复制');
 await open('nato','北约拼读字母表');assert.equal((await run('ABC')).trim(),'Alfa Bravo Charlie');pass('08','ABC → Alfa Bravo Charlie；中文搜索打开成功');
 // 快捷入口与配方工作台复用同一份参数映射。
 await open('binary','文本与二进制互转');await run('ABC');await page.locator('[data-action="to-recipe"]').click();await page.waitForFunction(()=>document.querySelector('#recipe-status')?.textContent.includes('完成'));assert.equal(await page.locator('#r-output').innerText(),'01000001 01000010 01000011');

 await open('jsonview','JSON 查看器');await run('{"items":[{"value":null},{"value":"null"}],"enabled":true}');
 assert.equal(await page.locator('#output > details').getAttribute('open'),'');
 await page.locator('#output details').filter({has:page.locator(':scope > summary .json-key').filter({hasText:/^items$/})}).locator(':scope > summary').click();
 await page.locator('[data-action="tree-expand"]').click();assert.equal(await page.locator('#output details:not([open])').count(),0);
 assert.equal(await page.locator('#output .json-null').innerText(),'null');assert.equal(await page.locator('#output .json-string').innerText(),'"null"');
 await page.locator('[data-action="tree-collapse"]').click();assert.equal(await page.locator('#output details[open]').count(),0);
 await run('{bad');assert.match(await page.locator('#tool-status').innerText(),/处理失败/);pass('09','对象、数组逐层展开；null 与字符串类型区分；非法 JSON 报错');
 await open('jsondiff','JSON 结构化差异');await page.locator('#diff-other').fill('{"a":1,"b":2}');await run('{"b":2,"a":1}');assert.match(await page.locator('#output').innerText(),/结构相同/);
 await page.locator('#diff-other').fill('{"items":[1,3]}');await run('{"items":[1,2]}');assert.match(await page.locator('#output').innerText(),/\/items\/1/);
 await page.locator('[data-action="copy"]').click();assert.deepEqual(JSON.parse(await page.evaluate(()=>navigator.clipboard.readText())),[{path:'/items/1',type:'修改',before:2,after:3}]);
 await page.locator('#diff-other').fill('{bad');await run();assert.match(await page.locator('#tool-status').innerText(),/处理失败/);pass('10','键顺序不误报；数组变化定位 /items/1；双输入和可复制差异');
 await open('base64file','通用文件 Base64 转换');
 const bytes=Buffer.from(Array.from({length:256},(_,i)=>i));const chooser=page.waitForEvent('filechooser');await page.locator('[data-action="file-pick"]').click();await (await chooser).setFiles({name:'bytes.bin',mimeType:'application/octet-stream',buffer:bytes});
 await page.waitForFunction(()=>document.querySelector('#tool-status')?.textContent.includes('处理完成'));assert.equal(await page.locator('#output').innerText(),bytes.toString('base64'));
 await page.locator('[data-opt="direction"]').selectOption('decode');await run('data:application/octet-stream;base64,'+bytes.toString('base64'));
 let event=page.waitForEvent('download');await page.locator('[data-action="file-save"]').click();let downloaded=await event;assert.equal(downloaded.suggestedFilename(),'bytes.bin');assert.deepEqual(await readFile(await downloaded.path()),bytes);
 await run('%%%invalid');assert.match(await page.locator('#tool-status').innerText(),/处理失败/);pass('11','0–255 全字节文件与 Data URL 往返；下载逐字节一致；非法 Base64 报错');
 await open('timestamp','日期时间转换');await page.locator('[data-opt="timezone"]').fill('Asia/Shanghai');
 for(const [value,format]of [['1735689600','seconds'],['1735689600000','milliseconds'],['2025-01-01T00:00:00Z','iso']]){
  await page.locator('[data-opt="format"]').selectOption(format);const valueOut=JSON.parse(await run(value));assert.equal(valueOut.UTC,'2025-01-01T00:00:00.000Z');assert.equal(valueOut.时区时间,'2025-01-01 08:00:00');
 }
 await page.locator('[data-opt="format"]').selectOption('seconds');await run('invalid');assert.match(await page.locator('#tool-status').innerText(),/处理失败/);pass('12','秒、毫秒、ISO 同一时刻；Asia/Shanghai 展示 +08:00；非法格式报错');
 await open('basicauth','Basic Auth 生成');await page.getByLabel('用户名',{exact:true}).fill('alice');await page.getByLabel('密码',{exact:true}).fill('test');assert.equal(await run(),'Basic YWxpY2U6dGVzdA==');
 await page.locator('[data-action="copy"]').click();assert.equal(Buffer.from((await page.evaluate(()=>navigator.clipboard.readText())).slice(6),'base64').toString(),'alice:test');
 await page.getByLabel('用户名',{exact:true}).fill('alice:bad');await run();assert.match(await page.locator('#tool-status').innerText(),/冒号/);
 await page.getByLabel('用户名',{exact:true}).fill('alice');await page.locator('[data-action="basic-api"]').click();await page.locator('[data-api-field="auth.type"]').waitFor();assert.equal(await page.locator('[data-api-field="auth.type"]').inputValue(),'basic');assert.equal(await page.locator('[data-api-field="auth.username"]').inputValue(),'alice');assert.equal(await page.locator('[data-api-field="auth.password"]').inputValue(),'test');pass('13','alice/test 可逆 Basic 头；复制及 API Auth 面板复用；非法用户名报错');
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:1000});await open('timestamp','日期时间转换');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 pass('布局','390 / 768 / 1440px 无页面横向溢出；所有请求均在项目子路径加载');
 }

 assert.deepEqual(errors,[]);
 await mkdir('artifacts/batch1',{recursive:true});await writeFile('artifacts/batch1/browser-results.json',JSON.stringify(records,null,2));
}catch(error){await mkdir('artifacts/batch1',{recursive:true});await page.screenshot({path:'artifacts/batch1/failure.png',fullPage:true});console.error('Status:',await page.locator('#tool-status').innerText().catch(()=>''),'Errors:',errors);throw error;}finally{await browser.close();await new Promise(r=>server.close(r));}
