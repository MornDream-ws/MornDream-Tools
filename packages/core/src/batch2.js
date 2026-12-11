import CryptoJS from '../../../vendor/cyberchef/node_modules/crypto-js/index.js';
import {v1,v3,v4,v5,NIL} from '../../../vendor/cyberchef/node_modules/uuid/dist/index.js';
import lodash from '../../../vendor/cyberchef/node_modules/lodash/lodash.js';
import convert from '../../../vendor/cyberchef/node_modules/color-convert/index.js';
import names from '../../../vendor/cyberchef/node_modules/color-name/index.js';
import {format as sqlFormat} from '../../../vendor/cyberchef/node_modules/sql-formatter/dist/esm/index.js';
import MarkdownIt from '../../../vendor/cyberchef/node_modules/markdown-it/index.mjs';
import {parseToml,stringifyToml,yaml} from './formats/toml.js';
import {xmlToJson,jsonToXml,formatXml} from './formats/xml.js';
import {batch2Defaults,hashAlgorithms} from './batch2-catalog.js';
const json=(v,indent=2)=>JSON.stringify(v,null,indent);
const digestName=name=>name.replace(/-/g,'');
const encode=(words,encoding)=>encoding==='binary'?words.toString(CryptoJS.enc.Hex).split('').map(h=>parseInt(h,16).toString(2).padStart(4,'0')).join(''):words.toString(CryptoJS.enc[{hex:'Hex',base64:'Base64',base64url:'Base64url'}[encoding]]);
export const baseDigits='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/';
export function integerBases(text,{fromBase=10,toBase=36}={}){
 let s=text.trim(),negative=s.startsWith('-');if(negative)s=s.slice(1);
 if(!s)throw Error('请输入整数');if(fromBase<=36)s=s.toLowerCase();
 let value=0n;for(const c of s){const d=baseDigits.indexOf(c);if(d<0||d>=fromBase)throw Error('字符 '+c+' 不属于 '+fromBase+' 进制数字表');value=value*BigInt(fromBase)+BigInt(d);}
 const output=base=>{let n=value,out='';do{out=baseDigits[Number(n%BigInt(base))]+out;n/=BigInt(base);}while(n);return (negative&&value?'-':'')+out;};
 return Object.fromEntries([...new Set([2,8,10,16,64,toBase])].map(base=>[base+' 进制',output(base)]));
}
export function randomToken({length,charset,customChars}){
 const sets={digits:'0123456789',letters:'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',hex:'0123456789abcdef',alphanumeric:'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',symbols:'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()-_+='};
 const chars=[...new Set([...(charset==='custom'?customChars:sets[charset])])];
 if(!chars.length)throw Error('字符集不能为空');if(chars.length>65536)throw Error('字符集不能超过 65536 个字符');
 // 拒绝采样，避免取模造成字符分布偏差；每次低于 getRandomValues 的字节上限。
 const limit=Math.floor(65536/chars.length)*chars.length;let out=[];
 while(out.length<length){const samples=crypto.getRandomValues(new Uint16Array(Math.min(4096,length-out.length)));for(const n of samples)if(n<limit)out.push(chars[n%chars.length]);}
 return out.join('');
}
export function changeCase(s,mode){
 const w=lodash.words(lodash.deburr(s)),lower=w.map(v=>v.toLowerCase()),cap=v=>v.charAt(0).toUpperCase()+v.slice(1);
 return {upper:()=>s.toUpperCase(),lower:()=>s.toLowerCase(),camel:()=>lower.map((v,i)=>i?cap(v):v).join(''),pascal:()=>lower.map(cap).join(''),snake:()=>lower.join('_'),kebab:()=>lower.join('-'),constant:()=>lower.join('_').toUpperCase(),title:()=>lower.map(cap).join(' '),sentence:()=>cap(lower.join(' ')),dot:()=>lower.join('.'),path:()=>lower.join('/'),capital:()=>lower.map(cap).join(' ')}[mode]();
}
export function colorFormats(text){
 const s=text.trim().toLowerCase();let rgb,alpha=1,match;
 if((match=s.match(/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i))){let h=match[1];if(h.length<=4)h=[...h].map(x=>x+x).join('');rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));if(h.length===8)alpha=parseInt(h.slice(6),16)/255;}
 else if(names[s])rgb=names[s];
 else if(s==='transparent'){rgb=[0,0,0];alpha=0;}
 else if((match=s.match(/^(rgba?|hsla?|hwb|cmyk)\((.*)\)$/))){
  const kind=match[1],parts=match[2].trim().split(/[\s,/]+/),base=kind==='cmyk'?4:3;
  if(parts.length<base||parts.length>base+1||parts.some(x=>!/^[-+]?(?:\d*\.)?\d+(?:%|deg)?$/.test(x)))throw Error('颜色分量格式无效');
  let values=parts.slice(0,base).map(parseFloat);
  if(parts[base]!==undefined)alpha=parseFloat(parts[base])/(parts[base].endsWith('%')?100:1);
  if(kind.startsWith('rgb')){values=values.map((v,i)=>parts[i].endsWith('%')?v*255/100:v);if(values.some(v=>v<0||v>255))throw Error('RGB 分量需在 0～255 之间');rgb=values;}
  else {if(values.slice(1).some(v=>v<0||v>100)||parts.slice(1,base).some(x=>!x.endsWith('%')))throw Error('颜色百分比需在 0～100% 之间');if(kind==='cmyk'&&(values[0]<0||values[0]>100||!parts[0].endsWith('%')))throw Error('CMYK 分量需为百分比');if(kind!=='cmyk')values[0]=(values[0]%360+360)%360;rgb=convert[kind.startsWith('hsl')?'hsl':kind].rgb.raw(values);}
 }else throw Error('无法识别颜色，请输入 HEX、RGB、HSL、HWB、CMYK 或颜色名称');
 if(alpha<0||alpha>1)throw Error('透明度需在 0～1 之间');
 rgb=rgb.map(Math.round);const round=n=>Math.round(n*1000)/1000,hex='#'+convert.rgb.hex(rgb).toLowerCase(),a=round(alpha),[h,sat,l]=convert.rgb.hsl.raw(rgb).map(round),[wh,w,b]=convert.rgb.hwb.raw(rgb).map(round);
 return {HEX:hex+(alpha<1?Math.round(alpha*255).toString(16).padStart(2,'0'):''),RGB:alpha===1?`rgb(${rgb.join(', ')})`:`rgba(${rgb.join(', ')}, ${a})`,HSL:alpha===1?`hsl(${h}, ${sat}%, ${l}%)`:`hsla(${h}, ${sat}%, ${l}%, ${a})`,HWB:`hwb(${wh} ${w}% ${b}%${alpha<1?' / '+a:''})`,CMYK:`cmyk(${convert.rgb.cmyk.raw(rgb).map(v=>round(v)+'%').join(', ')}${alpha<1?', '+a:''})`};
}
export function encryptText(s,o){
 const algorithm=CryptoJS[o.cipher],block=['AES','TripleDES'].includes(o.cipher),bytes=o.cipher==='AES'?16:8;
 if(o.salt&&!/^[\da-f]{16}$/i.test(o.salt))throw Error('固定测试盐应为 16 位 Hex');
 let key=o.password,options={};
 if(!key&&o.keyMode==='password')throw Error('请输入口令');
 if(o.keyMode==='raw'){
  if(!/^(?:[\da-f]{2})+$/i.test(o.key))throw Error('原始密钥应为偶数位 Hex');
  key=CryptoJS.enc.Hex.parse(o.key);
  const lengths={AES:[16,24,32],TripleDES:[24],Rabbit:[16],RC4:Array.from({length:256},(_,i)=>i+1)};
  if(!lengths[o.cipher].includes(key.sigBytes))throw Error('原始密钥长度不符合 '+o.cipher+' 要求');
  if((block&&o.cipherMode!=='ECB')||o.cipher==='Rabbit'){
   const ivBytes=o.cipher==='Rabbit'?8:bytes;
   if(!new RegExp('^[\\da-f]{'+ivBytes*2+'}$','i').test(o.iv))throw Error('IV 需要 '+ivBytes*2+' 位 Hex');options.iv=CryptoJS.enc.Hex.parse(o.iv);
  }
 }
 if(block){options.mode=CryptoJS.mode[o.cipherMode];options.padding=CryptoJS.pad[o.padding];}
 if(o.salt)options.salt=CryptoJS.enc.Hex.parse(o.salt);
 if(o.direction==='encode'){
  if(block&&o.padding==='NoPadding'&&['CBC','ECB'].includes(o.cipherMode)&&CryptoJS.enc.Utf8.parse(s).sigBytes%bytes)throw Error('无填充模式的文本字节数必须是分组长度的整数倍');
  const result=algorithm.encrypt(s,key,options);
  return o.keyMode==='password'?result.toString():result.ciphertext.toString(CryptoJS.enc[o.cipherEncoding==='hex'?'Hex':'Base64']);
 }
 let cipher=s.trim();
 if(o.keyMode==='password'){
  if(!/^U2FsdGVkX1[A-Za-z0-9+/]+={0,2}$/.test(cipher))throw Error('口令密文需要 OpenSSL Salted__ Base64 封装');
 }else{
  if(o.cipherEncoding==='hex'?!/^(?:[\da-f]{2})+$/i.test(cipher):! /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(cipher))throw Error('密文编码无效');
  cipher=CryptoJS.lib.CipherParams.create({ciphertext:CryptoJS.enc[o.cipherEncoding==='hex'?'Hex':'Base64'].parse(cipher)});
 }
 let plain;try{const result=algorithm.decrypt(cipher,key,options);if(result.sigBytes<0)throw Error();plain=result.toString(CryptoJS.enc.Utf8);}catch{throw Error('解密失败，请核对口令、密钥、模式和填充');}
 return plain;
}
export async function executeBatch2(id,s,params){
 const o={...batch2Defaults(id),...params};
 switch(id){
 case'hash':return o.multiple?json(Object.fromEntries(hashAlgorithms.map(a=>[a,encode(CryptoJS[digestName(a)](s),o.encoding)]))):encode(CryptoJS[digestName(o.algorithm)](s),o.encoding);
 case'hmac':return encode(CryptoJS['Hmac'+digestName(o.algorithm)](s,o.key),o.encoding);
 case'token':return randomToken(o);
 case'uuid':return Array.from({length:o.count},()=>o.version==='NIL'?NIL:o.version==='v1'?v1():o.version==='v3'?v3(s,o.namespace):o.version==='v5'?v5(s,o.namespace):v4()).join('\n');
 case'encryption':return encryptText(s,o);
 case'integerbase':return json(integerBases(s,o));
 case'color':return json(colorFormats(s));
 case'case':return changeCase(s,o.caseMode);
 case'list':{let rows=s.split(/\r?\n/);if(o.trimLines)rows=rows.map(v=>v.trim());if(!o.keepEmpty)rows=rows.filter(v=>v!=='');if(o.unique)rows=[...new Set(rows)];if(o.sortOrder!=='none')rows.sort((a,b)=>a.localeCompare(b,'zh-CN')*(o.sortOrder==='desc'?-1:1));if(o.reverse)rows.reverse();return o.listPrefix+rows.map(v=>o.prefix+v+o.suffix).join(o.separator.replace(/\\n/g,'\n').replace(/\\t/g,'\t'))+o.listSuffix;}
 case'slug':{const text=lodash.deburr(s).replace(/([a-z\d])([A-Z])/g,'$1 $2').replace(/&/g,' and ').replace(/@/g,' at ').replace(/'/g,'');const words=text.match(/[\p{L}\p{N}]+/gu)||[];return (o.lowercase?words.map(w=>w.toLowerCase()):words).join(o.separator);}
 case'mask':{const chars=[...s];if([...o.maskChar].length!==1)throw Error('遮蔽字符必须恰好为一个字符');return chars.map((c,i)=>i<o.keepStart||i>=chars.length-o.keepEnd?c:o.maskChar).join('');}
 case'yamlformat':return yaml.dump(yaml.load(s),{indent:o.indent,sortKeys:o.sort,noRefs:true});
 case'sqlformat':return sqlFormat(s,{language:o.dialect,keywordCase:o.keywordCase,tabWidth:o.indent,useTabs:o.useTabs});
 case'xmlformat':return formatXml(s,o);
 case'markdown':return new MarkdownIt({html:true}).render(s);
 case'tomljson':return json(parseToml(s),o.indent);
 case'jsontoml':return stringifyToml(JSON.parse(s));
 case'tomlyaml':return yaml.dump(parseToml(s),{indent:o.indent,noRefs:true});
 case'yamltoml':return stringifyToml(yaml.load(s));
 case'xmljson':return json(xmlToJson(s),o.indent);
 case'jsonxml':return jsonToXml(JSON.parse(s),o);
 default:throw Error('未知工具：'+id);
 }
}
