import * as OTPAuth from '../../../vendor/cyberchef/node_modules/otpauth/dist/otpauth.esm.js';
import CryptoJS from '../../../vendor/cyberchef/node_modules/crypto-js/index.js';
import mimeDB from '../../../vendor/cyberchef/node_modules/mime-db/db.json' with {type:'json'};
import {batch3Defaults} from './batch3-catalog.js';
import {ipv4Formats,subnet,ipRange,chmod,normalizeMac} from './network.js';
import {qrCode,wifiPayload} from './qrcode.js';
import {dockerCompose} from './docker-compose.js';
import {httpStatuses,gitMemo,regexMemo,searchRows} from './data/references.js';
export function totp(secret,o){
 const s=secret.replace(/\s/g,'').toUpperCase();if(!/^[A-Z2-7]+={0,6}$/.test(s))throw Error('密钥应为有效 Base32（A–Z、2–7）');
 const time=o.timestamp===''?Date.now()/1000:Number(o.timestamp);if(!Number.isFinite(time)||time<o.epoch)throw Error('时间应为不小于 T0 的 Unix 秒');
 const otp=new OTPAuth.TOTP({secret:OTPAuth.Secret.fromBase32(s),period:o.period,digits:o.digits,algorithm:o.algorithm}),timestamp=(time-o.epoch)*1000;
 const start=Math.floor((time-o.epoch)/o.period)*o.period+o.epoch,token=otp.generate({timestamp});
 let validation='未校验',delta=null;if(o.token){if(!new RegExp('^\\d{'+o.digits+'}$').test(o.token))throw Error('验证码应为 '+o.digits+' 位数字');delta=otp.validate({token:o.token,timestamp,window:o.window});if(delta!==null&&Math.floor((time-o.epoch)/o.period)+delta<0)delta=null;validation=delta===null?'校验失败':'校验通过';}
 return {验证码:token,时间步开始:start,下次切换:start+o.period,剩余秒数:Math.ceil(start+o.period-time),校验:validation,匹配偏移:delta};
}
// MIME 主索引与反向扩展名索引只建立一次，多个 MIME 可共用同一扩展名。
const mimeRows=Object.entries(mimeDB).map(([mime,v])=>({MIME:mime,扩展名:(v.extensions||[]).join(', ')}));
const mimeByName=new Map(mimeRows.map(row=>[row.MIME,row])),mimeByExtension=new Map();
for(const row of mimeRows)for(const ext of mimeDB[row.MIME].extensions||[]){if(!mimeByExtension.has(ext))mimeByExtension.set(ext,[]);mimeByExtension.get(ext).push(row);}
export function mimeLookup(text){
 const q=text.trim().toLowerCase().replace(/^\./,'');
 if(!q)return mimeRows.filter(row=>row.扩展名);
 return mimeByName.has(q)?[mimeByName.get(q)]:mimeByExtension.get(q)||[];
}
export function safeLink(text){const u=new URL(text.trim());if(!['https:','http:'].includes(u.protocol)||!(u.hostname==='safelinks.protection.outlook.com'||u.hostname.endsWith('.safelinks.protection.outlook.com')))throw Error('类型不符：请输入 Outlook Safe Links 网址');const target=u.searchParams.get('url');if(!target)throw Error('Safe Links 缺少 url 参数');const t=new URL(target);if(!['https:','http:'].includes(t.protocol))throw Error('目标不是 HTTP/HTTPS 网址');return target;}
function cronField(value,min,max,label){
 if(!value||!value.split(',').every(part=>{const [base,step,...extra]=part.split('/');if(extra.length||(step!==undefined&&(!/^\d+$/.test(step)||Number(step)<1||Number(step)>max-min+1)))return false;if(base==='*')return true;if(!/^\d+(?:-\d+)?$/.test(base))return false;const [a,b=a]=base.split('-').map(Number);return a>=min&&b<=max&&a<=b;}))throw Error(label+'字段无效');return value;
}
export function crontab(o){
 const fields=o.schedule==='everyMinute'?['*','*','*','*','*']:o.schedule==='daily'?[o.minute,o.hour,'*','*','*']:o.schedule==='weekdays'?[o.minute,o.hour,'*','*','1-5']:o.schedule==='weekly'?[o.minute,o.hour,'*','*',o.weekday]:[o.minute,o.hour,o.day,o.month,o.weekday];
 return fields.map((v,i)=>cronField(v,[0,0,1,1,0][i],[59,23,31,12,7][i],['分钟','小时','日','月','星期'][i])).join(' ');
}
export function generateMac(o){
 const prefix=normalizeMac(o.prefix,{partial:true}),out=[];
 for(let i=0;i<o.count;i++){const bytes=crypto.getRandomValues(new Uint8Array(6));for(let j=0;j<prefix.length/2;j++)bytes[j]=parseInt(prefix.slice(j*2,j*2+2),16);if(!prefix)bytes[0]=(bytes[0]|2)&254;let raw=Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');if(o.uppercase)raw=raw.toUpperCase();out.push(o.separator==='none'?raw:o.separator==='.'?raw.match(/.{4}/g).join('.'):raw.match(/../g).join(o.separator));}return out.join('\n');
}
export function ula(text,o){
 const raw=normalizeMac(text,{upstream:true}),timestamp=o.timestamp===''?Date.now():Number(o.timestamp);if(!Number.isSafeInteger(timestamp)||timestamp<0)throw Error('时间戳应为非负安全整数毫秒');if(!/^[\da-f]{1,4}$/i.test(o.subnetId))throw Error('子网 ID 应为 1～4 位十六进制');
 // 与 IT-Tools d505845 相同：保留用户 MAC 字符串参与哈希。
 const hex=CryptoJS.SHA1(String(timestamp)+text).toString().slice(-10),prefix=`fd${hex.slice(0,2)}:${hex.slice(2,6)}:${hex.slice(6)}`,id=parseInt(o.subnetId,16).toString(16);
 const result={ULA:prefix+'::/48',首个子网:prefix+':0::/64',最后子网:prefix+':ffff::/64',子网:prefix+':'+id+'::/64'};
 if(raw.length===12){const eui=(parseInt(raw.slice(0,2),16)^2).toString(16).padStart(2,'0')+raw.slice(2,6)+'fffe'+raw.slice(6);result.地址=prefix+':'+id+':'+eui.match(/.{4}/g).map(h=>parseInt(h,16).toString(16)).join(':');}else result.说明='上游允许 3～6 字节 MAC；提供完整 6 字节可派生 EUI-64 地址';return result;
}
export async function macLookup(text){
 const raw=normalizeMac(text,{partial:true});if(raw.length<6)throw Error('请至少输入 3 字节注册前缀');
 const {default:data}=await import('./data/mac-prefixes.json',{with:{type:'json'}});
 for(const length of [9,7,6])if(raw.length>=length&&data[raw.slice(0,length)])return {前缀:raw.slice(0,length).toUpperCase(),厂商:data[raw.slice(0,length)],注册类型:{9:'MA-S /36',7:'MA-M /28',6:'MA-L /24'}[length]};
 return {前缀:raw.toUpperCase(),厂商:'未知前缀（本地 IEEE 快照中未登记）',说明:(parseInt(raw.slice(0,2),16)&2)?'本地管理地址通常没有对应厂商':'请检查地址或更新本地注册表'};
}
export async function executeBatch3(id,text,params={}){
 const o={...batch3Defaults(id),...params};let value;
 switch(id){
 case'ipv4':value=ipv4Formats(text);break;case'subnet':value=subnet(text);break;case'iprange':value=ipRange(text,o.end);break;case'chmod':value=chmod(text);break;
 case'otp':value=totp(text,o);break;case'mime':value=mimeLookup(text);break;case'qrcode':value=qrCode(text,o);break;case'wifiqr':value=qrCode(wifiPayload(text,o),o);break;
 case'safelink':return safeLink(text);case'crontab':return crontab(o);case'dockercompose':return dockerCompose(text);
 case'httpstatus':value=searchRows(httpStatuses,text);break;case'gitmemo':value=searchRows(gitMemo,text);break;case'regexmemo':value=searchRows(regexMemo,text);break;
 case'maclookup':value=await macLookup(text);break;case'macgen':return generateMac(o);case'ula':value=ula(text,o);break;
 default:throw Error('未知工具：'+id);
 }
 return JSON.stringify(value,null,2);
}
