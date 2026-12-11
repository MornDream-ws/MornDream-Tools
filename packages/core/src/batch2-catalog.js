// 本批表单与 SDK 共用参数定义，默认值在打开工具时载入。
const str=(label,value='')=>({type:'string',default:value,label});
const num=(label,value,min,max)=>({type:'integer',default:value,minimum:min,maximum:max,label});
const flag=(label,value=false)=>({type:'boolean',default:value,label});
const choice=(label,value,values)=>({enum:values,default:value,label});
export const hashAlgorithms=['MD5','SHA-1','SHA-224','SHA-256','SHA-384','SHA-512','SHA3','RIPEMD160'];
const encoding=()=>choice('输出编码','hex',['hex','base64','base64url','binary']);
const indent=()=>num('缩进空格数',2,0,10);
export const batch2Tools=[
 {id:'hash',sdk:'crypto.hash',name:'文本哈希',en:'Hash Text',cat:'crypto',desc:'MD5、SHA、RIPEMD160 摘要，多结果和编码；SHA3 沿用上游 Keccak-512',params:{algorithm:choice('摘要算法','SHA-256',hashAlgorithms),encoding:encoding(),multiple:flag('同时显示全部算法')}},
 {id:'hmac',sdk:'crypto.hmac',name:'HMAC 生成',en:'HMAC Generator',cat:'crypto',desc:'选择摘要算法和输出编码，使用密钥生成消息认证码',params:{key:str('密钥'),algorithm:choice('摘要算法','SHA-256',hashAlgorithms),encoding:encoding()}},
 {id:'token',sdk:'crypto.token',name:'随机 Token',en:'Random Token Generator',cat:'crypto',desc:'浏览器安全随机源，数字、字母、符号或自定义字符集',params:{length:num('长度',32,1,100000),charset:choice('字符集','alphanumeric',['alphanumeric','digits','letters','hex','symbols','custom']),customChars:str('自定义字符集','abc123')}},
 {id:'uuid',sdk:'crypto.uuid',name:'UUID 生成',en:'UUID NIL / v1 / v3 / v4 / v5',cat:'crypto',desc:'随机或按名称、命名空间生成 UUID；名称使用左侧输入',params:{version:choice('版本','v4',['NIL','v1','v3','v4','v5']),count:num('生成数量',5,1,1000),namespace:str('命名空间 UUID','6ba7b810-9dad-11d1-80b4-00c04fd430c8')}},
 {id:'encryption',sdk:'crypto.encryption',name:'文本加解密',en:'AES / TripleDES / Rabbit / RC4',cat:'crypto',desc:'口令模式兼容上游 OpenSSL Salted__ Base64；也支持原始 Hex 密钥与 IV',params:{direction:choice('操作','encode',['encode','decode']),cipher:choice('算法','AES',['AES','TripleDES','Rabbit','RC4']),password:str('口令','my secret key'),keyMode:choice('密钥方式','password',['password','raw']),key:str('原始密钥（Hex）'),iv:str('IV（Hex）'),cipherMode:choice('分组模式','CBC',['CBC','ECB','CFB','OFB','CTR']),padding:choice('填充','Pkcs7',['Pkcs7','NoPadding']),cipherEncoding:choice('原始密钥模式密文编码','base64',['base64','hex']),salt:str('固定测试盐（16 位 Hex，可空）')}},
 {id:'rsa',sdk:'crypto.rsa-key-pair',name:'RSA 密钥对生成',en:'RSA Key Pair Generator',cat:'crypto',desc:'使用 Generate RSA Key Pair Worker，输出 PEM 公钥和私钥',recipe:true,params:{bits:choice('密钥位数',2048,[1024,2048,4096])}},
 {id:'integerbase',sdk:'number.base',name:'整数进制转换',en:'Integer Base Converter',cat:'encoding',desc:'任意精度整数，多进制并排输出；数字表 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/',params:{fromBase:num('输入进制',10,2,64),toBase:num('自定义输出进制',36,2,64)}},
 {id:'color',sdk:'color.convert',name:'颜色格式转换',en:'Color Converter HEX RGB HSL',cat:'dev',desc:'直接输入 HEX、RGB、HSL 色值，多格式输出，也可使用取色器',params:{}},
 {id:'case',sdk:'text.case',name:'命名格式转换',en:'Change Case Converter',cat:'text',desc:'大小写、camelCase、PascalCase、snake_case、kebab-case，识别缩写和数字边界',params:{caseMode:choice('命名格式','upper',['upper','lower','camel','pascal','snake','kebab','constant','title','sentence','dot','path','capital'])}},
 {id:'list',sdk:'text.list',name:'列表转换',en:'List Converter',cat:'text',desc:'按空行、去重、排序、反转、前后缀的顺序编排逐行文本',params:{keepEmpty:flag('保留空行',true),trimLines:flag('去除每行首尾空格'),unique:flag('去重'),sortOrder:choice('排序','none',['none','asc','desc']),reverse:flag('反转顺序'),prefix:str('每行前缀'),suffix:str('每行后缀'),listPrefix:str('整体前缀'),listSuffix:str('整体后缀'),separator:str('输出分隔符（支持 \\n）','\\n')}},
 {id:'slug',sdk:'text.slug',name:'URL 短名生成',en:'Slugify String',cat:'text',desc:'合并重复空格和标点，移除变音符号，选择短名分隔符',params:{separator:choice('分隔符','-',['-','_']),lowercase:flag('转为小写',true)}},
 {id:'mask',sdk:'text.mask',name:'字符串遮蔽',en:'String Obfuscator',cat:'text',desc:'按 Unicode 字符保留首尾，遮蔽中间内容；短串保留原文',params:{keepStart:num('首部保留长度',2,0,100000),keepEnd:num('尾部保留长度',2,0,100000),maskChar:str('遮蔽字符','*')}},
 {id:'yamlformat',sdk:'yaml.format',name:'YAML 格式化',en:'YAML Formatter',cat:'data',desc:'校验 YAML，调整缩进和嵌套键排序，可复制结果',params:{indent:num('缩进空格数',2,1,10),sort:flag('排序键名')}},
 {id:'sqlformat',sdk:'sql.format',name:'SQL 格式化',en:'SQL Beautify Formatter',cat:'data',desc:'选择 SQL 方言、关键字大小写与空格或 Tab 缩进',params:{dialect:choice('SQL 方言','sql',['sql','mysql','postgresql','sqlite','transactsql','plsql','bigquery']),keywordCase:choice('关键字大小写','upper',['upper','lower','preserve']),indent:indent(),useTabs:flag('使用 Tab 缩进')}},
 {id:'xmlformat',sdk:'xml.format',name:'XML 格式化',en:'XML Beautify Formatter',cat:'data',desc:'校验 XML，保留属性和混合内容，设置缩进与 collapse content',params:{indent:indent(),collapseContent:flag('折叠文本内容',true)}},
 {id:'markdown',sdk:'markdown.to-html',name:'Markdown 转 HTML',en:'Markdown to HTML',cat:'data',desc:'标题、列表、围栏代码转为可复制 HTML 源码',params:{}},
 {id:'tomljson',sdk:'toml.to-json',name:'TOML 转 JSON',en:'TOML to JSON',cat:'data',desc:'共享 TOML 解析器；日期映射为原始 ISO 字符串，拒绝超出 JSON 精度的整数及非有限数',params:{indent:indent()}},
 {id:'jsontoml',sdk:'json.to-toml',name:'JSON 转 TOML',en:'JSON to TOML',cat:'data',desc:'共享 TOML 序列化器；根须为对象，null 和不兼容类型明确报错',params:{}},
 {id:'tomlyaml',sdk:'toml.to-yaml',name:'TOML 转 YAML',en:'TOML to YAML',cat:'data',desc:'共享 TOML 解析与 YAML 输出；日期按 ISO 字符串保留',params:{indent:num('缩进空格数',2,1,10)}},
 {id:'yamltoml',sdk:'yaml.to-toml',name:'YAML 转 TOML',en:'YAML to TOML',cat:'data',desc:'YAML 接共享 TOML 序列化器；null、循环引用与不兼容值报错',params:{}},
 {id:'xmljson',sdk:'xml.to-json',name:'XML 转 JSON',en:'XML to JSON',cat:'data',desc:'属性为 @属性名，文本为 #text，同名节点为数组；混合内容以 #content 顺序数组保留',params:{indent:indent()}},
 {id:'jsonxml',sdk:'json.to-xml',name:'JSON 转 XML',en:'JSON to XML',cat:'data',desc:'共用 @属性名 / #text / #content 映射；根元素留空时使用唯一顶层键，值均按文本处理',params:{rootName:str('根元素（可空）'),indent:indent()}}
].map(t=>({...t,ic:t.cat==='crypto'?'hash':t.cat==='text'?'text':'code'}));
export const batch2ById=Object.fromEntries(batch2Tools.map(t=>[t.id,t]));
export const batch2Defaults=id=>Object.fromEntries(Object.entries(batch2ById[id]?.params||{}).map(([k,v])=>[k,v.default]));
