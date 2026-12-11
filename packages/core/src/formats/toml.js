import {parse,stringify} from 'smol-toml';
import * as yaml from '../../../../vendor/cyberchef/node_modules/js-yaml/dist/js-yaml.mjs';
export {yaml};
// 两个输出方向共用 JSON 可表达的类型。日期为 ISO 字符串，不隐式改变时区。
function jsonValue(v,path='$'){
 if(v instanceof Date)return v.toISOString();
 if(typeof v==='bigint')throw Error(path+'：整数超出 JSON 安全精度');
 if(typeof v==='number'&&!Number.isFinite(v))throw Error(path+'：JSON 无法表示 NaN 或 Infinity');
 if(Array.isArray(v))return v.map((x,i)=>jsonValue(x,path+'['+i+']'));
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,jsonValue(x,path+'.'+k)]));
 return v;
}
export function parseToml(text){return jsonValue(parse(text,{integersAsBigInt:'asNeeded'}));}
export function stringifyToml(value){
 if(!value||Array.isArray(value)||typeof value!=='object'||value instanceof Date)throw Error('$：TOML 根节点必须是对象（表）');
 const ancestors=new Set();
 function visit(v,path){
  if(v===null)throw Error(path+'：TOML 无法表示 null');
  if(typeof v==='number'&&(!Number.isFinite(v)||(Number.isInteger(v)&&!Number.isSafeInteger(v))))throw Error(path+'：数值不兼容（非有限数或超出安全整数范围）');
  if(v instanceof Date){if(isNaN(v.getTime()))throw Error(path+'：日期无效');return;}
  if(typeof v==='object'){
   if(ancestors.has(v))throw Error(path+'：TOML 无法表示循环引用');
   if(!Array.isArray(v)&&Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw Error(path+'：TOML 不支持此类型');
   ancestors.add(v);for(const [k,x]of Object.entries(v))visit(x,path+'.'+k);ancestors.delete(v);
  }else if(!['string','boolean','number'].includes(typeof v))throw Error(path+'：TOML 不支持此类型');
 }
 visit(value,'$');return stringify(value);
}
