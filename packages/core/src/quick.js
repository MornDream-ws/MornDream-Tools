import {batch5ById} from './batch5-catalog.js';
import {batch4ById} from './batch4-catalog.js';
import {batch3ById} from './batch3-catalog.js';
import {batch2ById} from './batch2-catalog.js';
export const bytesToBase64=bytes=>{let raw='';for(const b of bytes)raw+=String.fromCharCode(b);return btoa(raw);};
export const base64ToBytes=s=>Uint8Array.from(atob(s.replace(/^data:[^,]*;base64,/, '').replace(/\s/g,'')),c=>c.charCodeAt(0));
const enc64=s=>bytesToBase64(new TextEncoder().encode(s));
export const basicAuth=(username,password)=>{if(username.includes(':'))throw Error('用户名不能包含冒号');return 'Basic '+enc64(username+':'+password);};
const dec64=s=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').replace(/\s/g,'')),c=>c.charCodeAt(0)));
import JSON5 from 'json5';
export function sorted(v){if(Array.isArray(v))return v.map(sorted);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])]));return v}
export function parseCSV(s){let rows=[],row=[],field='',quoted=false;for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(field);field=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field=''}else field+=c}if(quoted)throw Error('CSV 引号未闭合');if(field||row.length){row.push(field);rows.push(row)}let head=rows.shift()||[];return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]??''])))}
export async function digest(s,algo){return [...new Uint8Array(await crypto.subtle.digest(algo,new TextEncoder().encode(s)))].map(n=>n.toString(16).padStart(2,'0')).join('')}
export async function operation(type,s,a={}){switch(type){case'from64':return dec64(s);case'to64':return enc64(s);case'urlDecode':return decodeURIComponent(s);case'urlEncode':return encodeURIComponent(s);case'toHex':return [...new TextEncoder().encode(s)].map(n=>n.toString(16).padStart(2,'0')).join(' ');case'fromHex':{let h=s.replace(/\s|0x/g,'');if(h.length%2||/[^a-f\d]/i.test(h))throw Error('请输入偶数位的有效十六进制文本');return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(h.match(/../g)||[],x=>parseInt(x,16)))}case'json':{let v=JSON5.parse(s);return JSON.stringify(a.sort?sorted(v):v,null,Math.max(0,Math.min(10,Number(a.indent??2))))}case'minify':return JSON.stringify(JSON5.parse(s));case'jsoncsv':{let rows=JSON5.parse(s);if(!Array.isArray(rows)||rows.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('输入应为 JSON 对象数组');let keys=[...new Set(rows.flatMap(Object.keys))];let cell=v=>'"'+String(v==null?'':typeof v==='object'?JSON.stringify(v):v).replace(/"/g,'""')+'"';return [keys.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\n')}case'trim':return s.trim();case'upper':return s.toUpperCase();case'lower':return s.toLowerCase();case'dedupe':return [...new Set(s.split(/\r?\n/))].join('\n');case'sort':return s.split(/\r?\n/).sort((a,b)=>a.localeCompare(b,'zh-CN')).join('\n');case'replace':return a.regex?s.replace(new RegExp(a.find,'g'),a.replace):s.split(a.find).join(a.replace);case'extract':{let re=new RegExp(a.pattern,a.flags||'g');return (s.match(re)||[]).join('\n')}case'sha256':return digest(s,'SHA-256');case'sha512':return digest(s,'SHA-512');case'timestamp':return s.trim().split(/\r?\n/).map(n=>{if(!/^-?\d+(\.\d+)?$/.test(n.trim()))throw Error('时间戳应为数字');let d=new Date(Number(n)*(a.unit==='milliseconds'?1:1000));return d.toISOString()}).join('\n');case'gunzip':{let bytes=Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0));let stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));return new Response(stream).text()}default:throw Error('不支持的操作：'+type)}}

export async function executeQuick(id,s,o={}){if(batch5ById[id])return (await import('./batch5.js')).executeBatch5(id,s,o);if(batch4ById[id])return (await import('./batch4.js')).executeBatch4(id,s,o);if(batch3ById[id])return (await import('./batch3.js')).executeBatch3(id,s,o);if(batch2ById[id])return (await import('./batch2.js')).executeBatch2(id,s,o);if(id.startsWith('security.'))return JSON.stringify(await (await import('./security/index.js')).executeSecurity(id,s,o),null,2);let out='';switch(id){case'json':case'minify':case'jsoncsv':case'dedupe':case'sort':out=await operation(id,s,o);break;case'csvjson':out=JSON.stringify(parseCSV(s),null,2);break;case'base64':out=await operation(o.direction==='encode'?'to64':'from64',s);break;case'url':out=await operation(o.direction==='encode'?'urlEncode':'urlDecode',s);break;case'hex':out=await operation(o.direction==='encode'?'toHex':'fromHex',s);break;case'unicode':if(o.direction==='encode')out=s.replace(/[^\x20-\x7e]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));else out=s.replace(/\\u([a-f\d]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)));break;case'jwt':{let a=s.trim().split('.');if(a.length!==3)throw Error('JWT 应由三个以点分隔的部分组成');out=JSON.stringify({header:JSON.parse(dec64(a[0])),payload:JSON.parse(dec64(a[1])),signature:a[2],note:'仅解码，未验证签名'},null,2);break}case'timestamp':out=JSON.stringify(convertTime(s,o),null,2);break;case'jsonview':out=JSON.stringify(JSON.parse(s),null,2);break;case'jsondiff':out=JSON.stringify(jsonDiff(JSON.parse(s),JSON.parse(o.other)),null,2);break;case'basicauth':out=basicAuth(o.username,o.password);break;case'regex':{let re=new RegExp(o.pattern,o.flags);if(o.replacement)out=s.replace(re,o.replacement);else{let flags=o.flags.includes('g')?o.flags:o.flags+'g';out=JSON.stringify([...s.matchAll(new RegExp(o.pattern,flags))].slice(0,500).map(m=>({match:m[0],index:m.index,groups:m.slice(1)})),null,2)}break}case'stats':out=JSON.stringify({字符数:[...s].length,字节数:new TextEncoder().encode(s).length,行数:s.split('\n').length,单词数:(s.match(/[A-Za-z0-9]+/g)||[]).length,汉字数:(s.match(/\p{Script=Han}/gu)||[]).length},null,2);break;case'diff':{let parts=s.split(/\r?\n---\r?\n/);if(parts.length!==2)throw Error('请用单独一行 --- 分隔两段文本');let [a,b]=parts.map(v=>v.split('\n'));out=Array.from({length:Math.max(a.length,b.length)},(_,i)=>a[i]===b[i]?'  '+(a[i]??''):(a[i]!==undefined?'- '+a[i]+'\n':'')+(b[i]!==undefined?'+ '+b[i]:'')).join('\n');break}case'urlparse':{let u=new URL(s.trim());out=JSON.stringify({protocol:u.protocol,hostname:u.hostname,port:u.port,pathname:u.pathname,query:[...u.searchParams.entries()],hash:u.hash},null,2);break}};return out;}

// JSON Pointer 路径既可定位数组，也能无歧义地表示包含 / 或 ~ 的键。
export function jsonDiff(before,after,path=''){
 if(Object.is(before,after))return [];
 const type=v=>v===null?'null':Array.isArray(v)?'array':typeof v;
 if(type(before)!==type(after)||before===null||typeof before!=='object')return [{path,type:'修改',before,after}];
 const changes=[];
 for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  const next=path+'/'+key.replace(/~/g,'~0').replace(/\//g,'~1');
  if(!Object.hasOwn(after,key))changes.push({path:next,type:'删除',before:before[key]});
  else if(!Object.hasOwn(before,key))changes.push({path:next,type:'新增',after:after[key]});
  else changes.push(...jsonDiff(before[key],after[key],next));
 }
 return changes;
}
export function convertTime(input,o={}){
 const s=input.trim(),numeric=/^-?\d+(\.\d+)?$/.test(s),format=o.format||'legacy';let ms;
 if(format==='seconds'||format==='milliseconds'||format==='excel'){
  if(!numeric)throw Error('所选格式需要数字输入');
  ms=format==='excel'?(Number(s)-25569)*86400000:Number(s)*(format==='seconds'?1000:1);
 }else if(format==='mongo'){
  if(!/^[a-f\d]{24}$/i.test(s))throw Error('Mongo ObjectID 应为 24 位十六进制字符');
  ms=parseInt(s.slice(0,8),16)*1000;
 }else if((format==='auto'||format==='legacy')&&numeric)ms=Number(s)*((format==='legacy'?(o.unit||'seconds'):(Math.abs(Number(s))<1e11?'seconds':'milliseconds'))==='seconds'?1000:1);
 else {const patterns={iso:/^\d{4}-\d{2}-\d{2}(?:T.*)?$/,iso9075:/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/,rfc3339:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/,rfc7231:/^[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/};if(patterns[format]&&!patterns[format].test(s))throw Error('输入不符合所选日期格式');ms=Date.parse(s);}
 const parts=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(parts){const y=Number(parts[1]),m=Number(parts[2]),day=Number(parts[3]),days=[31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];if(m<1||m>12||day<1||day>days[m-1])throw Error('日期中的月份或日无效');}
 const d=new Date(ms);if(!s||isNaN(d.getTime()))throw Error('请输入与所选格式匹配的有效日期时间');
 const zone=o.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone;
 const local=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(d);
 const zoned=new Date(local.replace(' ','T')+'Z'),offset=Math.round((zoned.getTime()-Math.floor(ms/1000)*1000)/60000);
 const sign=offset<0?'-':'+';const pad=n=>String(n).padStart(2,'0');
 const suffix=offset===0?'Z':sign+pad(Math.floor(Math.abs(offset)/60))+':'+pad(Math.abs(offset)%60);
 return {UTC:d.toISOString(),本地时间:d.toString(),时区:zone,时区时间:local,时区偏移:suffix,秒:Math.floor(ms/1000),毫秒:d.getTime(),格式:{'JS locale date string':d.toString(),'ISO 8601':local.replace(' ','T')+suffix,'ISO 9075':local,'RFC 3339':local.replace(' ','T')+suffix,'RFC 7231':d.toUTCString(),'UTC format':d.toUTCString(),'Mongo ObjectID':Math.floor(ms/1000).toString(16).padStart(8,'0')+'0000000000000000','Excel date/time':ms/86400000+25569}};
}
