import config from '../../../vendor/cyberchef/src/core/config/OperationConfig.json' with {type:'json'};
import translations from '../../../vendor/cyberchef/src/web/i18n/zh-CN/operations.json' with {type:'json'};
import categories from '../../../vendor/cyberchef/src/core/config/Categories.json' with {type:'json'};
import categoryNames from '../../../vendor/cyberchef/src/web/i18n/zh-CN/categories.json' with {type:'json'};
import type {RecipeStep,RecipeInput,RuntimeOptions,OperationResult} from './contracts.ts';
import {failure} from './index.ts';
export const operations=Object.entries(config).map(([id,c]:[string,any])=>({id,category:categoryNames[categories.find(g=>g.ops.includes(id))?.name]||'其他',name:translations[id]?.displayName||id,description:c.description.replace(/<[^>]*>/g,' '),args:c.args,inputType:c.inputType,outputType:c.outputType,flowControl:!!c.flowControl,network:['HTTP request','DNS over HTTPS'].includes(id)}));
export function defaultArgs(op:string):unknown[]{const item=operations.find(x=>x.id===op);if(!item)throw Error('未知配方操作：'+op);return item.args.map((a:any)=>{if(a.type==='boolean')return a.value===true||a.value==='true';if(a.type==='number')return a.value==null||a.value===''?0:Number(a.value);if(a.type==='populateOption')return a.value[a.defaultIndex??0].name;if(a.type==='option')return Array.isArray(a.value)?a.value[a.defaultIndex??0]:a.value;if(a.type==='argSelector')return Array.isArray(a.value)?a.value[a.defaultIndex??0].name:a.value;if(a.type==='editableOption')return typeof a.value==='string'?a.value:a.value[a.defaultIndex??0].value;if(a.type==='toggleString')return {option:a.toggleValues?.[0]||'UTF8',string:a.value||''};return structuredClone(a.value);});}
export function validateRecipe(request:RecipeInput,options:RuntimeOptions={}):OperationResult|{ok:true;steps:number}{if(!request||!Array.isArray(request.recipe)||request.recipe.length>1000)return failure('INVALID_RECIPE','配方应为不超过 1000 步的数组');if(!request.input||!['text','bytes'].includes(request.input.type)||typeof request.input.value!=='string'||(request.input.type==='bytes'&&request.input.encoding!=='base64'))return failure('INVALID_INPUT','需要明确的 text 或 bytes 输入');for(let i=0;i<request.recipe.length;i++){let s=request.recipe[i];let meta=operations.find(x=>x.id===s?.op);if(!meta)return {ok:false,error:{code:'UNKNOWN_OPERATION',message:'未知操作：'+s?.op,stepIndex:i}};if(!Array.isArray(s.args))return {ok:false,error:{code:'INVALID_ARGUMENTS',message:'args 必须为数组',stepIndex:i}};if(s.args.length!==meta.args.length)return {ok:false,error:{code:'INVALID_ARGUMENTS',message:meta.id+' 需要 '+meta.args.length+' 个参数',stepIndex:i}};for(let j=0;j<meta.args.length;j++){const a=meta.args[j],v=s.args[j];if((a.type==='boolean'&&typeof v!=='boolean')||(a.type==='number'&&(typeof v!=='number'||!Number.isFinite(v))))return {ok:false,error:{code:'INVALID_ARGUMENTS',message:'参数 '+a.name+' 类型错误',stepIndex:i}};}if(meta.network&&!s.disabled&&!options.allowNetwork)return {ok:false,error:{code:'NETWORK_NOT_ALLOWED',message:'此配方包含网络请求，需要明确允许网络执行',stepIndex:i}};}return {ok:true,steps:request.recipe.length};}
let executor:((input:RecipeInput,options:RuntimeOptions)=>Promise<OperationResult>)|undefined;
export function setRecipeExecutor(value:typeof executor){executor=value;}
export const recipes={
 operations:({query='',limit=50}={})=>operations.filter(o=>(o.id+' '+o.name+' '+o.description).toLowerCase().includes(query.toLowerCase())).slice(0,Math.min(600,limit)),
 defaults:defaultArgs,
 validate:validateRecipe,
 async run(input:RecipeInput,options:RuntimeOptions={}):Promise<OperationResult>{const check=validateRecipe(input,options);if(!check.ok)return check as OperationResult;if(options.signal?.aborted)return failure('CANCELLED','执行已取消');if(executor)return executor(input,options);if(typeof window!=='undefined')return failure('RUNTIME_NOT_CONFIGURED','浏览器配方运行器尚未初始化');const specifier=new URL('../../../packages/adapters/src/node-runtime.mjs',import.meta.url).href;const runtime=await import(/* @vite-ignore */ specifier);return runtime.runRecipe(input,options);}
};
const legacyNames:Record<string,string>={from64:'From Base64',to64:'To Base64',urlDecode:'URL Decode',urlEncode:'URL Encode',fromHex:'From Hex',toHex:'To Hex',json:'JSON Beautify',minify:'JSON Minify',jsoncsv:'JSON to CSV',trim:'Find / Replace',replace:'Find / Replace',extract:'Regular expression',upper:'To Upper case',lower:'To Lower case',dedupe:'Unique',sort:'Sort',sha256:'SHA2',sha512:'SHA2',gunzip:'Gunzip',timestamp:'From UNIX Timestamp'};
export function migrateLegacyStep(s:any):RecipeStep[]{if(s.op)return [{op:s.op,args:s.args||defaultArgs(s.op),disabled:!!s.disabled,breakpoint:!!s.breakpoint}];const op=legacyNames[s.type];if(!op)throw Error('无法迁移旧操作：'+s.type);let args:any[]=defaultArgs(op) as any[];const a=s.args||{};if(s.type==='trim')args=[{option:'Regex',string:'^\\s+|\\s+$'},'',true,false,false,false];if(s.type==='json'){args[0]=' '.repeat(Number(a.indent??2));args[1]=!!a.sort;args[2]=false;}if(s.type==='sha256'||s.type==='sha512')args[0]=s.type==='sha512'?'512':'256';if(s.type==='replace'){args[0]={option:a.regex?'Regex':'Simple string',string:a.find||''};args[1]=a.replace||'';}if(s.type==='timestamp')args[0]=a.unit==='milliseconds'?'Milliseconds (ms)':'Seconds (s)';if(s.type==='extract'){args[0]='User defined';args[1]=a.pattern;args[2]=(a.flags||'g').includes('i');args[3]=(a.flags||'g').includes('m');args[4]=false;args[5]=false;args[6]=false;args[7]=false;args[8]='List matches';}const result={op,args,disabled:s.enabled===false,breakpoint:!!s.breakpoint};return s.type==='gunzip'?[{op:'From Base64',args:defaultArgs('From Base64'),disabled:s.enabled===false},result]:[result];}

// 快捷表单和“添加到配方”共用原生参数映射。
export function buildQuickRecipe(id:string,input:string,params:any={}):RecipeStep[]{
 const step=(op:string,args:unknown[]=defaultArgs(op))=>({op,args});
 switch(id){
 case 'integerbase':{
  const from=Number(params.fromBase??10),to=Number(params.toBase??36),value=input.trim();
  if(from<2||to<2||from>36||to>36)throw Error('原生配方支持 2～36 进制；37～64 进制请使用快捷工具');
  if(!/^-?[0-9a-z]+$/i.test(value)||[...value.replace(/^-/,'')].some(c=>parseInt(c,36)>=from))throw Error('输入包含不属于所选进制的数字');
  return [step('From Base',[from]),step('To Base',[to])];
 }
 case 'rsa':return [step('Generate RSA Key Pair',[String(params.bits??2048),'PEM'])];
 case 'hmac':{
  const algorithm=(params.algorithm||'SHA-256').replace(/-/g,'');
  if(algorithm==='SHA3')throw Error('SHA3 HMAC 使用快捷执行器，上游原生 HMAC 操作不支持此算法');
  const recipe=[step('HMAC',[{option:'UTF8',string:params.key||''},algorithm])];
  if(params.encoding&&params.encoding!=='hex')recipe.push(step('From Hex',['Auto']),params.encoding==='binary'?step('To Binary',['None',8]):step('To Base64',[params.encoding==='base64url'?'A-Za-z0-9-_':'A-Za-z0-9+/=']));
  return recipe;
 }
 case 'hash':{
  if(params.multiple)throw Error('多结果请在快捷工具中生成；单算法可添加到配方');
  const a=params.algorithm||'SHA-256';
  if(a==='SHA3')throw Error('快捷 SHA3 与上游一致使用 Keccak-512，请使用快捷执行器');
  const op=a==='MD5'?'MD5':a==='SHA-1'?'SHA1':a==='RIPEMD160'?'RIPEMD':'SHA2';
  const args=defaultArgs(op);if(op==='SHA2')args[0]=a.slice(4);if(op==='RIPEMD')args[0]='160';
  const recipe=[step(op,args)];
  if(params.encoding&&params.encoding!=='hex')recipe.push(step('From Hex',['Auto']),params.encoding==='binary'?step('To Binary',['None',8]):step('To Base64',[params.encoding==='base64url'?'A-Za-z0-9-_':'A-Za-z0-9+/=']));
  return recipe;
 }
 case 'jsonyaml':JSON.parse(input);return [step('JSON to YAML')];
 case 'htmlentity':return [params.direction==='decode'?step('From HTML Entity'):step('To HTML Entity',[false,'Named entities'])];
 case 'binary':
  if(params.direction!=='decode')return [step('To Binary',['Space',8])];
  if(input.trim()&&!/^[01]{8}(?:\s+[01]{8})*$/.test(input.trim()))throw Error('请输入以空格或换行分隔的 8 位二进制分组（只含 0 和 1）');
  return [step('Find / Replace',[{option:'Regex',string:'\\s+'},'',true,false,false,false]),step('From Binary',['None',8])];
 case 'useragent':return [step('Parse User Agent')];
 case 'bcrypt':
  if(params.bcryptMode==='compare'){
   if(!/^\$2[aby]\$(0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/.test(params.bcryptHash||''))throw Error('请输入有效的 bcrypt 哈希（例如 $2b$10$…）');
   return [step('Bcrypt compare',[params.bcryptHash])];
  }
  return [step('Bcrypt',[Number(params.rounds??10)])];
 case 'randomport':return [step('Pseudo-Random Integer Generator',[1,1024,65535,'Space','Decimal'])];
 case 'nato':return [step('Convert to NATO alphabet')];
 case 'base64file':return [params.direction==='decode'?step('From Base64',['A-Za-z0-9+/=',false,true]):step('To Base64')];
 case 'yamljson':return [step('YAML to JSON'),step('JSON Beautify',['  ',false,false])];
 default:throw Error('此工具没有快捷配方：'+id);
 }
}
