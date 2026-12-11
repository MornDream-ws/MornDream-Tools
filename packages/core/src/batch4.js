import {batch4Defaults} from './batch4-catalog.js';
import {evaluateMath} from './math-evaluator.js';
export const escapeMarkup=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numeric=(value,label)=>{if(String(value).trim()===''||!Number.isFinite(Number(value)))throw Error(label+'应为有限数字');return Number(value);};
export function generateUlids(o){
 const time=o.timestamp===''?Date.now():numeric(o.timestamp,'时间戳');if(!Number.isSafeInteger(time)||time<0||time>281474976710655)throw Error('ULID 时间戳应为 0–281474976710655 的整数毫秒');
 const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ',encode=(value,length)=>{let s='';for(let i=0;i<length;i++){s=alphabet[Number(value&31n)]+s;value>>=5n;}return s;};
 return Array.from({length:o.count},()=>{let random=0n;for(const b of crypto.getRandomValues(new Uint8Array(10)))random=(random<<8n)|BigInt(b);return encode(BigInt(time),10)+encode(random,16);}).join('\n');
}
const romanParts=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
function toRoman(n){let out='';for(const [v,s]of romanParts)while(n>=v){out+=s;n-=v;}return out;}
export function roman(text,direction){
 if(direction==='encode'){if(!/^\d+$/.test(text.trim()))throw Error('请输入 1–3999 的整数');const n=Number(text);if(n<1||n>3999)throw Error('请输入 1–3999 的整数');return toRoman(n);}
 const s=text.trim().toUpperCase();if(!s||!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s))throw Error('请输入有效的标准罗马数字（I–MMMCMXCIX）');
 let n=0,rest=s;for(const [v,r]of romanParts)while(rest.startsWith(r)){n+=v;rest=rest.slice(r.length);}return String(n);
}
export function normalizeEmail(text){return text.split(/\r?\n/).filter(s=>s.trim()).map(line=>{
 const s=line.trim(),at=s.indexOf('@');if(at<1||at!==s.lastIndexOf('@')||/\s/.test(s)||!s.slice(at+1).includes('.')||s.endsWith('.'))throw Error('无效邮箱：'+line);
 let local=s.slice(0,at),domain=s.slice(at+1).toLowerCase();
 if(['gmail.com','googlemail.com'].includes(domain)){domain='gmail.com';local=local.toLowerCase().split('+')[0].replace(/\./g,'');}
 else if(['outlook.com','hotmail.com','live.com','msn.com','icloud.com','me.com','mac.com','fastmail.com','proton.me','protonmail.com'].includes(domain))local=local.toLowerCase().split('+')[0];
 else if(['yahoo.com','ymail.com','rocketmail.com'].includes(domain))local=local.toLowerCase().split('-')[0];
 if(!local)throw Error('邮箱本地部分不能为空');return local+'@'+domain;
 }).join('\n');}
export function metaTags(title,o){
 if(!title.trim())throw Error('请输入页面标题');for(const key of ['url','image'])if(o[key]){const u=new URL(o[key]);if(!['http:','https:'].includes(u.protocol))throw Error('URL 应为 HTTP/HTTPS 网址');}
 const e=escapeMarkup,tag=(name,value,property=false)=>value?`<meta ${property?'property':'name'}="${name}" content="${e(value)}">`:'';
 return ['<meta charset="UTF-8">','<meta name="viewport" content="width=device-width, initial-scale=1.0">',`<title>${e(title)}</title>`,tag('description',o.description),tag('author',o.author),tag('keywords',o.keywords),tag('robots',o.robots),o.url?`<link rel="canonical" href="${e(o.url)}">`:'',tag('og:type',o.ogType,true),tag('og:title',title,true),tag('og:description',o.description,true),tag('og:url',o.url,true),tag('og:image',o.image,true),tag('og:site_name',o.siteName,true),tag('twitter:card',o.card),tag('twitter:title',title),tag('twitter:description',o.description),tag('twitter:image',o.image),tag('twitter:site',o.twitterSite)].filter(Boolean).join('\n');
}
export function svgPlaceholder(text,o){
 for(const key of ['background','foreground'])if(!/^#[\da-f]{6}$/i.test(o[key]))throw Error('颜色应为 #RRGGBB');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" viewBox="0 0 ${o.width} ${o.height}"><rect width="100%" height="100%" fill="${o.background}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="${o.fontSize}" fill="${o.foreground}">${escapeMarkup(text||o.width+' × '+o.height)}</text></svg>`;
}
export function percentage(text,o){const a=numeric(text,'A'),b=numeric(o.b,'B');let result,formula;
 switch(o.mode){case'part':result=a*b/100;formula=`${a} × ${b}%`;break;case'ratio':if(b===0)throw Error('总量 B 不能为零');result=a/b*100;formula=`${a} ÷ ${b} × 100%`;break;case'change':if(a===0)throw Error('零基数无法计算百分比变化');result=(b-a)/a*100;formula=`(${b} − ${a}) ÷ ${a} × 100%`;break;case'increase':result=a*(1+b/100);formula=`${a} × (1 + ${b}%)`;break;case'decrease':result=a*(1-b/100);formula=`${a} × (1 − ${b}%)`;break;}
 if(!Number.isFinite(result))throw Error('结果超出数值范围');return {结果:Number(result.toPrecision(14)),单位:['ratio','change'].includes(o.mode)?'%':'',公式:formula};
}
export function eta(text,o){const total=numeric(text,'任务总量'),amount=numeric(o.amount,'每段处理数量'),interval=numeric(o.interval,'每段时长');if(total<0||amount<=0||interval<=0)throw Error('总量不能为负，处理数量和时长必须大于零');const seconds=total/amount*interval*{seconds:1,minutes:60,hours:3600}[o.unit],start=o.start?new Date(o.start):new Date(),end=new Date(start.getTime()+seconds*1000);if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime()))throw Error('开始时间无效或结束时间超出日期范围');return {总耗时秒:seconds,总耗时小时:seconds/3600,开始时间:start.toISOString(),结束时间:end.toISOString()};}
export function temperature(text,o){const v=numeric(text,'温度'),k={C:()=>v+273.15,F:()=>(v-32)*5/9+273.15,K:()=>v,R:()=>v*5/9,Re:()=>v*1.25+273.15}[o.unit]();if(k < -1e-10)throw Error('温度不能低于绝对零度（0 K）');const kelvin=Math.max(0,k),c=kelvin-273.15,round=n=>Number(n.toFixed(10));return {'摄氏 °C':round(c),'华氏 °F':round(c*9/5+32),'开尔文 K':round(kelvin),'兰氏 °R':round(kelvin*9/5),'列氏 °Re':round(c*.8)};}
export function benchmark(text,o){
 const lines=text.split(/\r?\n/).filter(s=>s.trim());if(!lines.length)throw Error('请每行输入一组：名称: 1, 2, 3');
 const rows=lines.map((line,index)=>{const at=line.indexOf(':');if(at<1)throw Error('第 '+(index+1)+' 行缺少组名或冒号');const name=line.slice(0,at).trim(),raw=line.slice(at+1).trim();if(!raw)throw Error('第 '+(index+1)+' 组没有测量值');const values=raw.split(/[\s,，]+/).map(v=>numeric(v,'测量值'));let mean=0,m2=0;values.forEach((v,i)=>{const delta=v-mean;mean+=delta/(i+1);m2+=delta*(v-mean);});const variance=m2/values.length;if(!Number.isFinite(mean)||!Number.isFinite(variance))throw Error('统计结果超出数值范围');return {组名:name,样本数:values.length,均值:mean,总体方差:variance,标准差:Math.sqrt(variance),最小值:Math.min(...values),最大值:Math.max(...values)};});
 const cell=s=>String(s).replace(/\\/g,'\\\\').replace(/\|/g,'\\|').replace(/[\r\n]/g,' '),unit=cell(o.unit),fmt=n=>Number.isInteger(n)?String(n):String(Number(n.toPrecision(12)));
 const markdown=[`| 组名 | 样本数 | 均值 (${unit}) | 总体方差 (${unit}²) | 标准差 (${unit}) | 最小值 (${unit}) | 最大值 (${unit}) |`,'| --- | ---: | ---: | ---: | ---: | ---: | ---: |',...rows.map(r=>'| '+[cell(r.组名),r.样本数,...[r.均值,r.总体方差,r.标准差,r.最小值,r.最大值].map(fmt)].join(' | ')+' |')].join('\n');return {单位:o.unit,统计:rows,Markdown:markdown};
}
export function numeronym(text,o){return text.split(/\r?\n/).map(line=>{const a=Array.from(line);return a.length<=o.head+o.tail?line:a.slice(0,o.head).join('')+(a.length-o.head-o.tail)+(o.tail?a.slice(-o.tail).join(''):'');}).join('\n');}
export function formatLorem(raw,o){
 let words=(raw.toLowerCase().match(/[a-z]+/g)||[]);if(!o.startWithLorem)words=words.slice(5).concat(words.slice(0,5));words=words.slice(0,o.paragraphs*o.sentences*o.words);if(o.startWithLorem){const start=['lorem','ipsum','dolor','sit','amet'];for(let i=0;i<Math.min(words.length,start.length);i++)words[i]=start[i];}
 const paragraphs=[];let offset=0;for(let p=0;p<o.paragraphs;p++){const sentences=[];for(let s=0;s<o.sentences;s++){const sentence=words.slice(offset,offset+o.words).join(' ');offset+=o.words;sentences.push(sentence.charAt(0).toUpperCase()+sentence.slice(1)+'.');}const paragraph=sentences.join(' ');paragraphs.push(o.format==='html'?'<p>'+escapeMarkup(paragraph)+'</p>':paragraph);}return paragraphs.join(o.format==='html'?'\n':'\n\n');
}
export async function executeBatch4(id,text,params={}){const o={...batch4Defaults(id),...params};let value;
 switch(id){case'ulid':return generateUlids(o);case'roman':return roman(text,o.direction);case'emailnormalize':return normalizeEmail(text);case'metatags':return metaTags(text,o);case'svgplaceholder':return svgPlaceholder(text,o);case'math':return String(evaluateMath(text));case'percentage':value=percentage(text,o);break;case'eta':value=eta(text,o);break;case'temperature':value=temperature(text,o);break;case'benchmark':value=benchmark(text,o);break;case'numeronym':return numeronym(text,o);default:throw Error('此工具需要浏览器页面或原生配方执行器');}return JSON.stringify(value,null,2);}
