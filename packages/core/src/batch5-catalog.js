const str=(label,value='')=>({type:'string',default:value,label});
const choice=(label,value,values)=>({enum:values,default:value,label});
export const batch5Tools=[
 {id:'bip39',sdk:'crypto.bip39',name:'BIP39 助记词',en:'BIP39 Mnemonic',cat:'crypto',desc:'标准熵与助记词双向映射、校验和及种子派生；英 / 简中 / 繁中词表',params:{mode:choice('操作','entropy',['entropy','decode','generate']),language:choice('词表','english',['english','simplified','traditional']),strength:choice('随机熵位数',128,[128,160,192,224,256]),passphrase:str('种子口令（可留空）')}},
 {id:'pdfsignature',sdk:'file.pdf-signature',name:'PDF 签名检查',en:'PDF Signature Checker',cat:'data',desc:'本地读取 PDF 签名容器、ByteRange 覆盖与 CMS 完整性；证书信任状态单列',file:true,params:{}},
 {id:'htmleditor',sdk:'browser.html-editor',name:'HTML 可视化编辑器',en:'HTML WYSIWYG Editor',cat:'dev',desc:'富文本、列表、链接、粘贴与 HTML 源码同步；预览禁用脚本',browser:true,params:{}},
 {id:'camera',sdk:'browser.camera-recorder',name:'摄像头录像',en:'Camera Recorder',cat:'dev',desc:'授权摄像头、录制、停止释放设备、播放与下载；需要 HTTPS 或 localhost',browser:true,params:{}},
 {id:'emoji',sdk:'text.emoji',name:'Emoji 选择器',en:'Emoji Picker',cat:'text',desc:'Unicode 17.0 / CLDR 48 静态表情，中文关键词检索；组合表情整串复制',params:{}},
 {id:'asciiart',sdk:'text.ascii-art',name:'ASCII 艺术字',en:'ASCII FIGlet Text Drawer',cat:'text',desc:'FIGlet 字符画；Standard、Small、Slant 字体按需加载，复制保留空格与换行',params:{font:choice('字体','Standard',['Standard','Small','Slant'])}},
 {id:'phone',sdk:'text.phone',name:'电话号码解析与格式化',en:'Phone Parser and Formatter',cat:'text',desc:'本地完整地区元数据；国际 / 本地 / E.164 / RFC3966 格式及号码类型',params:{country:str('默认地区（ISO 两字母）','CN')}},
 {id:'iban',sdk:'text.iban',name:'IBAN 校验与解析',en:'IBAN Validator and Parser',cat:'text',desc:'国家长度、MOD 97 校验码、BBAN 与银行 / 账户字段规则；不联网查询',params:{}}
].map(t=>({...t,ic:t.cat==='crypto'?'hash':t.cat==='text'?'text':'file'}));
export const batch5ById=Object.fromEntries(batch5Tools.map(t=>[t.id,t]));
export const batch5Defaults=id=>Object.fromEntries(Object.entries(batch5ById[id]?.params||{}).map(([k,v])=>[k,v.default]));
