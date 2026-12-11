import xmldom from '../../../../vendor/cyberchef/node_modules/@xmldom/xmldom/lib/index.js';
const {DOMParser,XMLSerializer}=xmldom;
const serializer=new XMLSerializer();
export function parseXml(text){
 const errors=[];
 const doc=new DOMParser({errorHandler:{warning:m=>errors.push(m),error:m=>errors.push(m),fatalError:m=>errors.push(m)}}).parseFromString(text,'application/xml');
 if(errors.length||!doc?.documentElement)throw Error('XML 无效：'+(errors[0]||'需要根元素'));
 const roots=Array.from(doc.childNodes).filter(n=>n.nodeType===1);
 if(roots.length!==1||Array.from(doc.childNodes).some(n=>n.nodeType===3&&n.data.trim()))throw Error('XML 需要唯一根元素');
 return doc;
}
const textNode=n=>n.nodeType===3||n.nodeType===4;
function readElement(node){
 const value=Object.fromEntries(Array.from(node.attributes).map(a=>['@'+a.name,a.value]));
 const children=Array.from(node.childNodes),elements=children.filter(n=>n.nodeType===1),texts=children.filter(textNode);
 if(elements.length&&texts.some(n=>n.data.trim())){
  value['#content']=children.filter(n=>n.nodeType===1||textNode(n)).map(n=>textNode(n)?n.data:{[n.nodeName]:readElement(n)});
 }else{
  if(texts.length&&!elements.length)value['#text']=texts.map(n=>n.data).join('');
  for(const child of elements){const k=child.nodeName,v=readElement(child);if(Object.hasOwn(value,k))value[k]=Array.isArray(value[k])?[...value[k],v]:[value[k],v];else Object.defineProperty(value,k,{value:v,enumerable:true,writable:true,configurable:true});}
 }
 return value;
}
export function xmlToJson(text){const root=parseXml(text).documentElement;return {[root.nodeName]:readElement(root)};}
const escapeText=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escapeAttribute=s=>escapeText(s).replace(/"/g,'&quot;').replace(/\r/g,'&#13;').replace(/\n/g,'&#10;').replace(/\t/g,'&#9;');
const namePattern=/^[\p{L}_][\p{L}\p{N}_.:\-\p{M}]*$/u;
function checkName(name,path){if(!namePattern.test(name))throw Error(path+'：非法 XML 节点名 '+name);}
function scalar(v,path){if(v===null||!['string','number','boolean'].includes(typeof v))throw Error(path+'：XML 值应为文本、数字或布尔值');if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(String(v)))throw Error(path+'：XML 含无效控制字符');return String(v);}
export function jsonToXml(value,{rootName='',indent=2}={}){
 if(!rootName){if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==1)throw Error('$：请指定根元素，或提供唯一顶层键');rootName=Object.keys(value)[0];value=value[rootName];}
 function element(name,v,path){
  checkName(name,path);if(Array.isArray(v))throw Error(path+'：根节点或 #content 项不能为数组');
  if(v===null||typeof v!=='object')return '<'+name+'>'+escapeText(scalar(v,path))+'</'+name+'>';
  let attrs='',body='';
  for(const [k,x]of Object.entries(v))if(k.startsWith('@')){checkName(k.slice(1),path+'.'+k);attrs+=' '+k.slice(1)+'="'+escapeAttribute(scalar(x,path+'.'+k))+'"';}
  if(Object.hasOwn(v,'#content')){
   if(!Array.isArray(v['#content'])||Object.keys(v).some(k=>!k.startsWith('@')&&k!=='#content'))throw Error(path+'：#content 必须是数组且不能与子节点或 #text 混用');
   body=v['#content'].map((x,i)=>{if(typeof x==='string')return escapeText(scalar(x,path+'.#content['+i+']'));if(!x||Array.isArray(x)||typeof x!=='object'||Object.keys(x).length!==1)throw Error(path+'.#content['+i+']：需要字符串或单节点对象');const k=Object.keys(x)[0];return element(k,x[k],path+'.'+k);}).join('');
  }else for(const [k,x]of Object.entries(v)){
   if(k.startsWith('@'))continue;
   if(k==='#text')body+=escapeText(scalar(x,path+'.#text'));
   else {if(k.startsWith('#'))throw Error(path+'.'+k+'：未知 XML 映射字段');for(const item of Array.isArray(x)?x:[x])body+=element(k,item,path+'.'+k);}
  }
  return '<'+name+attrs+(body?'>'+body+'</'+name+'>':'/>');
 }
 return formatXml(element(rootName,value,'$.'+rootName),{indent,collapseContent:true});
}
export function formatXml(text,{indent=2,collapseContent=true}={}){
 const doc=parseXml(text),pad=' '.repeat(indent);
 function write(node,level){
  if(node.nodeType!==1)return serializer.serializeToString(node);
  const raw=serializer.serializeToString(node),children=Array.from(node.childNodes);
  if(!children.length)return raw;
  // 混合内容以及 xml:space="preserve" 不插入空白，避免改变文本语义。
  if(node.getAttribute('xml:space')==='preserve'||(children.some(n=>n.nodeType===1)&&children.some(n=>textNode(n)&&n.data.trim())))return raw;
  if(collapseContent&&children.every(textNode))return raw;
  const start=serializer.serializeToString(node.cloneNode(false)).replace(/\/>$/,'>'),end='</'+node.nodeName+'>';
  const content=children.filter(n=>!textNode(n)||n.data.trim());
  return start+'\n'+content.map(n=>pad.repeat(level+1)+write(n,level+1)).join('\n')+'\n'+pad.repeat(level)+end;
 }
 return Array.from(doc.childNodes).filter(n=>!textNode(n)||n.data.trim()).map(n=>write(n,0)).join('\n');
}
