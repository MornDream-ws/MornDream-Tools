import {PDFDocument,PDFDict,PDFArray,PDFHexString,PDFName} from 'pdf-lib';
import {ContentInfo,SignedData,CryptoEngine,setEngine} from 'pkijs';
import {fromBER} from 'asn1js';
import {executeSecurity} from './security/index.js';
const name=(dict,key)=>dict.get(PDFName.of(key))?.toString().replace(/^\//,'')||'';
const join=(a,b)=>{const result=new Uint8Array(a.length+b.length);result.set(a);result.set(b,a.length);return result;};
const pem=cert=>{const bytes=new Uint8Array(cert.toSchema().toBER(false));let raw='';for(const b of bytes)raw+=String.fromCharCode(b);return '-----BEGIN CERTIFICATE-----\n'+btoa(raw).match(/.{1,64}/g).join('\n')+'\n-----END CERTIFICATE-----';};
export async function checkPdfSignatures(bytes){
 if(!globalThis.crypto?.subtle)throw Error('PDF 验签需要 HTTPS 或 localhost 的 Web Crypto');
 const doc=await PDFDocument.load(bytes,{updateMetadata:false});
 const signatures=[];setEngine('WebCrypto',new CryptoEngine({name:'WebCrypto',crypto:globalThis.crypto}));
 for(const [ref,dict]of doc.context.enumerateIndirectObjects()){
  if(!(dict instanceof PDFDict))continue;
  const range=dict.lookup(PDFName.of('ByteRange')),contents=dict.lookup(PDFName.of('Contents'));
  if(!range&&!contents||name(dict,'Type')!=='Sig'&&!range)continue;
  const result={容器:ref.toString(),类型:name(dict,'Type')||'Sig',子类型:name(dict,'SubFilter'),签名完整性:'未验证',覆盖范围:[],覆盖当前文件:false,签名后追加字节:0,证书信任:'未评估（未配置可信根，未检查在线吊销）'};signatures.push(result);
  try{
   if(!(range instanceof PDFArray)||range.size()!==4||!(contents instanceof PDFHexString))throw Error('不支持的签名容器：需要四段 ByteRange 数值及 Hex Contents');
   const r=range.asArray().map(v=>v.asNumber?.());result.覆盖范围=r;
   if(r.some(n=>!Number.isSafeInteger(n)||n<0)||r[0]!==0||r[1]<=0||r[2]<=r[1]||r[3]<=0||r[2]+r[3]>bytes.length)throw Error('ByteRange 无效或超出文件边界');
   const hole=new TextDecoder('latin1').decode(bytes.subarray(r[1],r[2]));
   if(!/^<[\da-f\s]*>$/i.test(hole)||hole.slice(1,-1).replace(/\s/g,'').toLowerCase()!==contents.asString().replace(/\s/g,'').toLowerCase())throw Error('ByteRange 排除部分不是此签名的 Contents');
   result.覆盖当前文件=r[2]+r[3]===bytes.length;result.签名后追加字节=bytes.length-r[2]-r[3];
   result.覆盖说明=result.覆盖当前文件?'覆盖当前文件（仅排除签名容器）':'仅覆盖先前版本，签名后存在追加内容，当前文档未完全覆盖';
   if(!['adbe.pkcs7.detached','ETSI.CAdES.detached'].includes(result.子类型))throw Error('不支持的签名子类型：'+result.子类型);
   const raw=contents.asBytes(),asn=fromBER(raw.buffer);if(asn.offset===-1)throw Error('CMS / PKCS#7 容器无法解析');
   const info=new ContentInfo({schema:asn.result});if(info.contentType!=='1.2.840.113549.1.7.2')throw Error('容器不是 CMS SignedData');
   const signed=new SignedData({schema:info.content}),data=join(bytes.subarray(0,r[1]),bytes.subarray(r[2],r[2]+r[3]));
   const certs=(signed.certificates||[]).filter(c=>c.subject);
   if(certs.length)result.证书展示=await executeSecurity('security.certificate',certs.map(pem).join('\n'));
   if(!signed.signerInfos.length)throw Error('CMS 中没有签名者');
   result.签名者=[];
   for(let signer=0;signer<signed.signerInfos.length;signer++){
    try{result.签名者.push({序号:signer+1,通过:await signed.verify({signer,data:data.buffer,checkChain:false})});}
    catch(error){result.签名者.push({序号:signer+1,通过:false,原因:error.message});}
   }
   result.签名完整性=result.签名者.every(s=>s.通过)?'通过':'失败（内容改动或签名无效）';
  }catch(error){result.签名完整性='无法验证';result.原因=error.message;}
 }
 return {状态:signatures.length?'发现签名容器':'未签名',文件字节数:bytes.length,签名数量:signatures.length,签名:signatures,说明:'完整性、当前文件覆盖与证书信任分别判断；不验证证书信任链、时间戳可信度及在线吊销。'};
}
