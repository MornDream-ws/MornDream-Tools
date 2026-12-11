import {batch5Tools,batch5ById} from './batch5-catalog.js';
import {batch4Tools,batch4ById} from './batch4-catalog.js';
import {batch3Tools} from './batch3-catalog.js';
import {batch2Tools} from './batch2-catalog.js';
import Ajv from 'ajv';
import {recipes,buildQuickRecipe} from './recipes.ts';
import {securityTools} from './security/catalog.js';
import {quickTools} from './catalog.js';
import {base64ToBytes,bytesToBase64,executeQuick} from './quick.js';
import type {RunInput,RuntimeOptions,OperationResult} from './contracts.ts';
export type * from './contracts.ts';
const canonical:Record<string,string>={jsonyaml:'json.to-yaml',htmlentity:'encoding.html-entities',binary:'encoding.binary',useragent:'user-agent.parse',bcrypt:'crypto.bcrypt',randomport:'network.random-port',nato:'text.nato',jsonview:'json.view',jsondiff:'json.diff',base64file:'encoding.base64-file',basicauth:'http.basic-auth',yamljson:'yaml.to-json',json:'json.format',minify:'json.minify',jsoncsv:'json.to-csv',csvjson:'csv.to-json',base64:'encoding.base64',url:'encoding.url',hex:'encoding.hex',unicode:'encoding.unicode',hash:'crypto.hash',hmac:'crypto.hmac',uuid:'crypto.uuid',jwt:'jwt.decode',timestamp:'time.convert',regex:'text.regex',case:'text.case',dedupe:'text.unique',sort:'text.sort',stats:'text.stats',diff:'text.diff',urlparse:'url.parse'};
const properties:Record<string,Record<string,unknown>>={json:{indent:{type:'integer',minimum:0,maximum:10,default:2},sort:{type:'boolean',default:false}},csvjson:{},hash:{algorithm:{enum:['SHA-1','SHA-256','SHA-512'],default:'SHA-256'}},hmac:{key:{type:'string',default:''}},timestamp:{unit:{enum:['seconds','milliseconds'],default:'seconds'},format:{enum:['legacy','auto','locale','iso','iso9075','rfc3339','rfc7231','seconds','milliseconds','utc','mongo','excel'],default:'legacy'},timezone:{type:'string',default:'UTC'}},regex:{pattern:{type:'string',default:''},flags:{type:'string',pattern:'^[dgimsuvy]*$',default:'g'},replacement:{type:'string',default:''}},case:{caseMode:{enum:['upper','lower','camel','snake'],default:'upper'}}};
properties.htmlentity={direction:{enum:['encode','decode'],default:'encode'}};
properties.binary={direction:{enum:['encode','decode'],default:'encode'}};
properties.bcrypt={bcryptMode:{enum:['generate','compare'],default:'generate'},rounds:{type:'integer',minimum:4,maximum:31,default:10},bcryptHash:{type:'string',default:''}};
properties.jsondiff={other:{type:'string',default:'{}'}};
properties.basicauth={username:{type:'string',default:''},password:{type:'string',default:''}};
properties.base64file={direction:{enum:['encode','decode'],default:'encode'}};
for(const id of ['base64','url','hex','unicode'])properties[id]={direction:{enum:['encode','decode'],default:'encode'}};
for(const t of securityTools){canonical[t.id]=t.id;properties[t.id]=t.params;}
for(const t of [...batch2Tools,...batch3Tools,...batch4Tools,...batch5Tools]){canonical[t.id]=t.sdk;properties[t.id]=Object.fromEntries(Object.entries(t.params).map(([k,{label,...schema}]:[string,any])=>[k,schema]));}
const ajv=new Ajv({allErrors:true,useDefaults:true});
const bytesSchema={type:'object',properties:{type:{const:'bytes'},encoding:{const:'base64'},value:{type:'string'}},required:['type','encoding','value'],additionalProperties:false};
const dataSchema={type:'object',properties:{type:{const:'text'},value:{type:'string'}},required:['type','value'],additionalProperties:false};
export const catalog=[...quickTools,...securityTools].map((t:any)=>({...t,id:canonical[t.id],legacyId:t.id,version:'1.0.0',runtimes:t.browser?['browser']:['browser','node'],effects:[],inputSchema:{type:'object',properties:{input:t.id.startsWith('security.')?{type:'object',properties:{type:{const:'text'},value:{type:'string'}},required:['type','value'],additionalProperties:false}:t.file?{anyOf:[dataSchema,bytesSchema]}:dataSchema,params:{type:'object',properties:properties[t.id]||{},additionalProperties:false,default:{}}},required:['input'],additionalProperties:false},outputSchema:t.file?{anyOf:[dataSchema,bytesSchema]}:dataSchema}));
const validators=new Map(catalog.map(t=>[t.id,ajv.compile(t.inputSchema)]));
let toolExecutor:any;export function setToolExecutor(executor:any){toolExecutor=executor;}
export const tools={
 search:({query='',limit=30}:{query?:string;limit?:number}={})=>catalog.filter(t=>(t.id+' '+t.name+' '+t.en+' '+t.desc).toLowerCase().includes(query.toLowerCase())).slice(0,Math.min(100,Math.max(1,limit))),
 describe:(id:string)=>catalog.find(t=>t.id===id||t.legacyId===id),
 async run(request:RunInput,options:RuntimeOptions={}):Promise<OperationResult>{
  const started=performance.now(),descriptor=tools.describe(request?.toolId);
  if(!descriptor)return failure('TOOL_NOT_FOUND','未知工具：'+request?.toolId);
  const args=structuredClone({input:request.input,params:request.params||{}}),validate=validators.get(descriptor.id)!;
  if(!validate(args))return failure('INVALID_INPUT','输入或参数无效：'+ajv.errorsText(validate.errors),validate.errors?.[0]?.instancePath);
  if(options.signal?.aborted)return failure('CANCELLED','执行已取消');
  try{
   if(batch5ById[descriptor.legacyId]?.browser)return failure('BROWSER_REQUIRED','请在工具页面使用交互控件');
   if(descriptor.legacyId==='pdfsignature'&&args.input.type!=='bytes')throw Error('请选择 PDF 文件');
   if(batch4ById[descriptor.legacyId]?.browser){
    if(typeof window==='undefined')return failure('BROWSER_REQUIRED','此工具需要浏览器页面');
    const browser=await import('./browser-tools.js');
    if(descriptor.legacyId!=='deviceinfo')return failure('BROWSER_REQUIRED','请在工具页面使用交互控件');
    return {ok:true,data:{type:'text',value:JSON.stringify(browser.deviceInformation(window),null,2)},meta:{toolId:descriptor.id,durationMs:Math.round(performance.now()-started)}};
   }
   if(descriptor.legacyId==='lorem'){
    const o=args.params,total=Number(o.paragraphs)*Number(o.sentences)*Number(o.words);
    if(total>100000)throw Error('总字数不能超过 100000');
    const result=await recipes.run({input:{type:'text',value:''},recipe:[{op:'Generate Lorem Ipsum',args:[Math.max(10,total),'Words']}]},options);
    if(!result.ok)return result;
    const {formatLorem}=await import('./batch4.js');
    return {...result,data:{type:'text',value:formatLorem(result.data.value,o)},meta:{...result.meta,toolId:descriptor.id}};
   }
   if(descriptor.recipe){
    let input=args.input;
    if(descriptor.file){
     if(args.params.direction==='encode'&&input.type!=='bytes')throw Error('请选择需要编码的文件');
     if(args.params.direction==='decode'){
      if(input.type!=='text')throw Error('请输入 Base64 文本');
      input={type:'text',value:bytesToBase64(base64ToBytes(input.value))};
     }
    }
    const recipe=buildQuickRecipe(descriptor.legacyId,input.value,args.params);
    const result=await recipes.run({input,recipe},options);
    if(!result.ok||descriptor.file)return result;
    let value=result.data.type==='bytes'?new TextDecoder().decode(Uint8Array.from(atob(result.data.value),c=>c.charCodeAt(0))):result.data.value;
    if(descriptor.legacyId==='rsa')value=value.replace(/\r\n/g,'\n');
    if(descriptor.legacyId==='bcrypt'&&args.params.bcryptMode==='compare')value=value.startsWith('Match:')?'校验通过：密码匹配':'校验失败：密码不匹配';
    if(descriptor.legacyId==='useragent'){const labels={Browser:'浏览器',Device:'设备',Engine:'引擎',OS:'操作系统',CPU:'CPU',Name:'名称',Version:'版本',Model:'型号',Type:'类型',Vendor:'厂商',Architecture:'架构',unknown:'未知（未识别）'};value=value.replace(/^(\s*)(Browser|Device|Engine|OS|CPU|Name|Version|Model|Type|Vendor|Architecture)(?=:|$)/gm,(_,space,key)=>space+labels[key]).replace(/\bunknown\b/g,labels.unknown);}
    return {...result,data:{type:'text',value},meta:{...result.meta,toolId:descriptor.id}};
   }
   if(toolExecutor)return toolExecutor(descriptor.legacyId,args.input.value,args.params,options);
   if(typeof window==='undefined'){
    const url=new URL('../../../packages/adapters/src/node-runtime.mjs',import.meta.url).href;
    const runtime=await import(/* @vite-ignore */ url);
    return runtime.runQuick({legacyId:descriptor.legacyId,value:args.input.value,params:args.params},options);
   }
   const output=await executeQuick(descriptor.legacyId,args.input.value,args.params);
   return {ok:true,data:{type:'text',value:String(output)},meta:{toolId:descriptor.id,durationMs:Math.round(performance.now()-started)}};
  }catch(e){return failure('EXECUTION_ERROR',e instanceof Error?e.message:String(e));}
 }
};
export function failure(code:string,message:string,path?:string):OperationResult{return {ok:false,error:{code,message,...(path?{path}:{})}};}
