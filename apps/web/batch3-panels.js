import {batch3ById} from '../../packages/core/src/batch3-catalog.js';
import {chmod} from '../../packages/core/src/network.js';
import macSources from '../../packages/core/src/data/mac-sources.json' with {type:'json'};
export const batch3Samples={ipv4:'192.0.2.1',subnet:'192.0.2.9/24',iprange:'192.0.2.9',chmod:'755',otp:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ',mime:'png',qrcode:'https://example.com/?q=你好',wifiqr:'MDTools;Guest',safelink:'https://nam01.safelinks.protection.outlook.com/?url='+encodeURIComponent('https://example.com/search?q=hello&lang=zh')+'&data=test',crontab:'',dockercompose:'docker run -d --name web -p 8080:80 -v "/tmp/site data:/usr/share/nginx/html:ro" -e "TITLE=Hello world" nginx:alpine',httpstatus:'429',gitmemo:'撤销暂存',regexmemo:'捕获组',maclookup:'00:1B:63:00:00:01',macgen:'',ula:'20:37:06:12:34:56'};
export function batch3Options(id,values,esc){
 const fields=Object.entries(batch3ById[id].params).map(([key,p])=>{
  const value=values[key]??p.default;
  const labels={everyMinute:'每分钟',daily:'每天',weekdays:'工作日',weekly:'每周',custom:'自定义五字段',nopass:'无密码',none:'无分隔符'};
  const field=p.enum?`<select data-opt="${key}" aria-label="${esc(p.label)}">${p.enum.map(v=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(labels[v]||v)}</option>`).join('')}</select>`:p.type==='boolean'?`<input type="checkbox" data-opt="${key}" aria-label="${esc(p.label)}" ${value?'checked':''}>`:`<input data-opt="${key}" aria-label="${esc(p.label)}" value="${esc(value)}" ${p.type==='integer'?`type="number" min="${p.minimum}" max="${p.maximum}"`:key==='ssidPassword'?'type="password" autocomplete="off"':''}>`;
  return `<label>${esc(p.label)} ${field}</label>`;
 }).join('');
 if(id==='chmod')return '<div id="chmod-fields">'+chmodFields('755',esc)+'</div><span class="muted">输入八进制或符号权限；勾选后实时同步</span>';
 if(id==='maclookup')return `<span class="muted">IEEE MA-L / MA-M / MA-S · 快照 ${esc(macSources.retrieved)} · ${macSources.sources.reduce((n,s)=>n+s.entries,0)} 条注册记录 · 本地查询</span>`;
 if(['mime','httpstatus','gitmemo','regexmemo'].includes(id))return '<span class="muted">在输入区填写关键词；留空显示全部条目</span>';
 return fields+(id==='crontab'?'<span class="muted">Cron 使用运行环境时区；日与星期同时受限时按 OR 匹配</span>':'');
}
export function chmodFields(text,esc){let n;try{n=parseInt(chmod(text).八进制,8);}catch{return '<span class="muted">输入有效权限后显示复选框</span>';}
 return [['所有者',6],['用户组',3],['其他人',0],['特殊位',9]].map(([label,shift])=>`<fieldset><legend>${label}</legend>${(shift===9?['setuid','setgid','sticky']:['读','写','执行']).map((name,i)=>{const bit=shift+2-i;return `<label><input type="checkbox" data-chmod-bit="${bit}" aria-label="${label}${name}" ${n&(1<<bit)?'checked':''}>${name}</label>`;}).join('')}</fieldset>`).join('');
}
const copy=(value,esc)=>`<button class="quiet" data-action="${esc('copy-result:'+value)}">复制</button>`;
export function batch3Output(id,value,esc){
 let data;try{data=JSON.parse(value);}catch{return esc(value);}
 if(['qrcode','wifiqr'].includes(id))return `<div class="batch3-qr"><img id="qr-preview" alt="二维码预览" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.SVG)}"><div><button class="quiet" data-action="qr-svg">下载 SVG</button><button class="quiet" data-action="qr-png">下载 PNG</button></div><p>编码内容 ${copy(data.内容,esc)}</p><code>${esc(data.内容)}</code></div>`;
 if(Array.isArray(data)){
  if(!data.length)return '<p class="muted">未找到匹配条目</p>';
  return data.map(row=>`<section class="batch2-result">${Object.entries(row).map(([k,v])=>`<div><strong>${esc(({code:'状态码',name:'名称',description:'说明',task:'任务',command:'命令',topic:'主题',syntax:'语法',pattern:'示例表达式',sample:'示例文本',flags:'标志'})[k]||k)}</strong><code>${esc(v)}</code>${['command','syntax','MIME'].includes(k)?copy(v,esc):''}</div>`).join('')}${id==='regexmemo'?`<button class="quiet" data-action="regex-example:${encodeURIComponent(JSON.stringify(row))}">在正则测试器中打开</button>`:''}</section>`).join('');
 }
 return Object.entries(data).map(([k,v])=>`<section class="batch2-result"><div><strong>${esc(k)}</strong>${copy(String(v),esc)}</div><code>${esc(v===null?'—':v)}</code></section>`).join('');
}
export async function downloadQr(value,format,download){
 const {SVG}=JSON.parse(value);if(format==='svg'){download('qrcode.svg',SVG,'image/svg+xml');return;}
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(SVG);await img.decode();const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;canvas.getContext('2d').drawImage(img,0,0);const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='qrcode.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
