const str=(label,value='')=>({type:'string',default:value,label});
const num=(label,value,min,max)=>({type:'integer',default:value,minimum:min,maximum:max,label});
const choice=(label,value,values)=>({enum:values,default:value,label});
const flag=(label,value=false)=>({type:'boolean',default:value,label});
export const batch4Tools=[
 {id:'ulid',sdk:'crypto.ulid',name:'ULID 生成',en:'ULID Generator',cat:'crypto',desc:'26 位 Crockford Base32 时间排序标识，安全随机源与批量输出',params:{count:num('数量',5,1,1000),timestamp:str('Unix 毫秒（空为当前时间）')}},
 {id:'roman',sdk:'number.roman',name:'罗马数字转换',en:'Roman Numeral Converter',cat:'dev',desc:'1–3999 整数与罗马数字双向转换，1994 / MCMXCIV',params:{direction:choice('转换方向','encode',['encode','decode'])}},
 {id:'emailnormalize',sdk:'text.email-normalize',name:'邮箱规范化',en:'Email Normalizer',cat:'text',desc:'逐行规范 Gmail、Outlook、Yahoo、iCloud 别名；未知域名保留本地部分',params:{}},
 {id:'metatags',sdk:'dev.meta-tags',name:'HTML Meta 标签生成',en:'HTML Meta Tag Generator',cat:'dev',desc:'输入区为页面标题；生成页面、Open Graph 和 Twitter 社交卡片标签',params:{description:str('页面摘要','个人工具站'),url:str('页面 URL','https://example.com/'),image:str('社交图片 URL'),siteName:str('站点名称','MDTools'),author:str('作者'),keywords:str('关键词'),robots:choice('搜索索引','index, follow',['index, follow','noindex, nofollow']),ogType:choice('Open Graph 类型','website',['website','article']),card:choice('社交卡片','summary_large_image',['summary','summary_large_image']),twitterSite:str('Twitter 账号')}},
 {id:'deviceinfo',sdk:'browser.device-info',name:'设备信息查看',en:'Device Information',cat:'dev',desc:'查看屏幕、视口、语言、时区和浏览器可用字段；不支持字段明确标示',browser:true,params:{}},
 {id:'keycode',sdk:'browser.key-event',name:'键盘事件信息',en:'Keyboard Event Keycode Info',cat:'dev',desc:'聚焦输入区，查看 key、code、修饰键、重复与组合输入状态',browser:true,params:{}},
 {id:'svgplaceholder',sdk:'image.svg-placeholder',name:'SVG 占位图',en:'SVG Placeholder Generator',cat:'dev',desc:'输入区为文字（留空显示尺寸）；宽高、颜色、预览和 SVG 导出',params:{width:num('宽度',640,1,10000),height:num('高度',360,1,10000),background:str('背景颜色','#e2e8f0'),foreground:str('文字颜色','#334155'),fontSize:num('字号',32,1,1000)}},
 {id:'math',sdk:'number.math',name:'数学表达式计算',en:'Math Evaluator',cat:'dev',desc:'本地限定语法：+ - * / % ^、括号、pi / e、sqrt / sin / cos / log 等函数；三角函数用弧度',params:{}},
 {id:'percentage',sdk:'number.percentage',name:'百分比计算',en:'Percentage Calculator',cat:'dev',desc:'输入区填基数 A；B 为比例或终值，计算部分、占比、变化和增减',params:{mode:choice('计算模式','change',['part','ratio','change','increase','decrease']),b:str('数值 B','60')}},
 {id:'eta',sdk:'time.eta',name:'预计完成时间',en:'ETA Calculator',cat:'time',desc:'输入区为任务总量；按每个时间段处理数量推算耗时和结束时间',params:{amount:str('每段处理数量','5'),interval:str('每段时长','3'),unit:choice('时间单位','minutes',['seconds','minutes','hours']),start:str('开始时间（空为当前时间）')}},
 {id:'temperature',sdk:'number.temperature',name:'温度单位转换',en:'Temperature Converter',cat:'dev',desc:'摄氏、华氏、开尔文、兰氏、列氏换算，拒绝低于绝对零度',params:{unit:choice('输入温标','C',['C','F','K','R','Re'])}},
 {id:'chronometer',sdk:'browser.chronometer',name:'秒表',en:'Chronometer Stopwatch',cat:'time',desc:'开始、暂停、继续与重置；按单调时钟计算，暂停时长不计入',browser:true,params:{}},
 {id:'benchmark',sdk:'number.benchmark',name:'基准结果对比',en:'Benchmark Builder',cat:'dev',desc:'每行一组：名称: 1, 2, 3；比较均值、总体方差、标准差，导出含单位 Markdown 表格',params:{unit:str('测量单位','ms')}},
 {id:'numeronym',sdk:'text.numeronym',name:'数字缩略词',en:'Numeronym Generator',cat:'text',desc:'首尾保留、中间字符计数；internationalization → i18n，支持逐行输入',params:{head:num('保留开头字符',1,0,1000),tail:num('保留结尾字符',1,0,1000)}},
 {id:'lorem',sdk:'text.lorem',name:'Lorem Ipsum 生成',en:'Lorem Ipsum Generator',cat:'text',desc:'复用 Generate Lorem Ipsum，设置段落、每段句数、每句字数、起始语及纯文本 / HTML',params:{paragraphs:num('段落数',3,1,100),sentences:num('每段句数',3,1,100),words:num('每句字数',12,1,100),startWithLorem:flag('以 Lorem ipsum dolor sit amet 开始',true),format:choice('输出格式','text',['text','html'])}}
].map(t=>({...t,ic:t.cat==='time'?'clock':t.cat==='text'?'text':t.cat==='crypto'?'hash':'code'}));
export const batch4ById=Object.fromEntries(batch4Tools.map(t=>[t.id,t]));
export const batch4Defaults=id=>Object.fromEntries(Object.entries(batch4ById[id]?.params||{}).map(([k,v])=>[k,v.default]));
