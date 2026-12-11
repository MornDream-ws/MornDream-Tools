const json=value=>JSON.stringify(value,null,2);
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
export async function bip39(text,o){
 const {entropyToMnemonic,mnemonicToEntropy,mnemonicToSeed,generateMnemonic}=await import('@scure/bip39');
 const lists={english:()=>import('@scure/bip39/wordlists/english.js'),simplified:()=>import('@scure/bip39/wordlists/simplified-chinese.js'),traditional:()=>import('@scure/bip39/wordlists/traditional-chinese.js')};
 if(!lists[o.language])throw Error('请选择有效词表');
 const {wordlist}=await lists[o.language]();let mnemonic,entropy;
 if(o.mode==='entropy'){
  const input=text.trim();if(!/^(?:[a-f\d]{32}|[a-f\d]{40}|[a-f\d]{48}|[a-f\d]{56}|[a-f\d]{64})$/i.test(input))throw Error('熵须为 128/160/192/224/256 位 Hex（32/40/48/56/64 个字符）');
  entropy=Uint8Array.from(input.match(/../g),v=>parseInt(v,16));mnemonic=entropyToMnemonic(entropy,wordlist);
 }else if(o.mode==='decode'){
  mnemonic=text.normalize('NFKD').trim().split(/\s+/u).join(' ');
  try{entropy=mnemonicToEntropy(mnemonic,wordlist);}catch{throw Error('助记词数量、词表或校验和无效');}
 }else if(o.mode==='generate'){
  if(![128,160,192,224,256].includes(Number(o.strength)))throw Error('随机熵位数无效');
  mnemonic=generateMnemonic(wordlist,Number(o.strength));entropy=mnemonicToEntropy(mnemonic,wordlist);
 }else throw Error('操作无效');
 return {助记词:mnemonic,熵Hex:hex(entropy),熵位数:entropy.length*8,词数:mnemonic.split(' ').length,校验和:'通过',种子Hex:hex(await mnemonicToSeed(mnemonic,o.passphrase||''))};
}
export async function phone(text,country){
 const {parsePhoneNumberFromString,isSupportedCountry}=await import('libphonenumber-js/max');
 country=country.trim().toUpperCase();if(!isSupportedCountry(country))throw Error('默认地区须为支持的 ISO 两字母代码，如 CN / US / GB');
 const number=parsePhoneNumberFromString(text.trim(),{defaultCountry:country,extract:false});
 if(!number?.isValid())throw Error('无效电话号码：请检查地区、长度和号码前缀');
 return {地区:number.country||'非地理号码',国家区号:'+'+number.countryCallingCode,本地号码:number.nationalNumber,国际格式:number.formatInternational(),本地格式:number.formatNational(),'E.164':number.number,'RFC3966':number.getURI(),分机:number.ext||'无',类型:number.getType()||'未知',有效:true};
}
export function ibanRemainder(value){let n=0;for(const c of value.slice(4)+value.slice(0,4)){for(const d of /[A-Z]/.test(c)?String(c.charCodeAt(0)-55):c)n=(n*10+Number(d))%97;}return n;}
export async function iban(text){
 const {electronicFormatIBAN,validateIBAN,extractIBAN,getCountrySpecifications,friendlyFormatIBAN}=await import('ibantools');
 const value=electronicFormatIBAN(text);if(!value||!/^\p{Lu}{2}\d{2}[A-Z\d]+$/u.test(value))throw Error('请输入国家代码、两位校验码和银行账号组成的 IBAN');
 const spec=getCountrySpecifications()[value.slice(0,2)];if(!spec?.chars)throw Error('不支持的 IBAN 国家代码');
 const checked=validateIBAN(value),parts=extractIBAN(value);
 return {有效:checked.valid,校验结果:checked.valid?'通过':'未通过（长度、BBAN 字段或校验码不符）',标准格式:value,分组格式:friendlyFormatIBAN(value),国家:value.slice(0,2),规定长度:spec.chars,实际长度:value.length,校验码:value.slice(2,4),'MOD 97':ibanRemainder(value)===1?'通过':'失败',BBAN:value.slice(4),银行标识:parts.bankIdentifier||'规则未提供',分行标识:parts.branchIdentifier||'规则未提供',账户号码:parts.accountNumber||'规则未提供',错误代码:checked.errorCodes};
}
const fonts={Standard:()=>import('./data/batch5/font-standard.js'),Small:()=>import('./data/batch5/font-small.js'),Slant:()=>import('./data/batch5/font-slant.js')};
export async function asciiArt(text,font){
 if(!fonts[font])throw Error('请选择有效字体');if(!text||/[^\x20-\x7e\r\n]/.test(text))throw Error('请输入可打印 ASCII 英文、数字或标点');
 const {default:figlet}=await import('figlet');figlet.parseFont(font,(await fonts[font]()).default);return figlet.textSync(text,{font});
}
export async function executeBatch5(id,text,o={}){
 if(id==='bip39')return json(await bip39(text,o));
 if(id==='phone')return json(await phone(text,o.country));
 if(id==='iban')return json(await iban(text));
 if(id==='asciiart')return asciiArt(text,o.font);
 if(id==='emoji'){
  const {default:data}=await import('./data/batch5/emoji.json',{with:{type:'json'}}),words=text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return json(data.filter(row=>words.every(w=>(row.emoji+' '+row.name+' '+row.keywords.join(' ')+' '+row.en+' '+row.group).toLowerCase().includes(w))));
 }
 if(id==='pdfsignature'){
  const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));return json(await (await import('./pdf-signature.js')).checkPdfSignatures(bytes));
 }
 throw Error('请在工具页面使用交互控件');
}
