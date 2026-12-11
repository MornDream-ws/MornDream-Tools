import {batch5Tools} from './batch5-catalog.js';
import {batch4Tools} from './batch4-catalog.js';
import {batch3Tools} from './batch3-catalog.js';
import {batch2Tools} from './batch2-catalog.js';
const previousTools=[
['json','JSON 格式化','JSON Beautify','data','格式化、排序与校验 JSON','code'],['minify','JSON 压缩','JSON Minify','data','移除 JSON 中的多余空白','code'],['jsoncsv','JSON 转 CSV','JSON to CSV','data','将对象数组转换为 CSV 表格','grid'],['csvjson','CSV 转 JSON','CSV to JSON','data','解析带引号的 CSV 数据','grid'],['base64','Base64 编解码','Base64','encoding','UTF-8 与 URL 安全编码转换','swap'],['url','URL 编解码','URL Encode / Decode','encoding','处理网址和参数中的编码','swap'],['hex','Hex 编解码','To / From Hex','encoding','文本与十六进制互转','swap'],['unicode','Unicode 转义','Unicode Escape','encoding','字符与 Unicode 转义互转','code'],['hash','哈希计算','SHA-256 / SHA-512','crypto','计算文本摘要与校验值','hash'],['hmac','HMAC 生成','HMAC SHA-256','crypto','使用密钥生成消息认证码','hash'],['uuid','UUID 生成','UUID v4','crypto','生成随机唯一标识符','hash'],['jwt','JWT 解析','JWT Decode','crypto','查看 Header 与 Payload，不验证签名','code'],['timestamp','日期时间转换','Date Time / Unix Timestamp','time','Unix 时间戳（秒/毫秒）与日期互转；无时区日期按浏览器本地时区解析','calendar'],['regex','正则表达式','Regular Expression','text','测试匹配、捕获组与替换','code'],['case','大小写转换','Change Case','text','大小写、camelCase 与 snake_case','text'],['dedupe','文本去重','Unique Lines','text','逐行去重，保留原有顺序','text'],['sort','文本排序','Sort Lines','text','按行排序并保留内容','text'],['stats','文本统计','Text Statistics','text','字符、行数与单词统计','text'],['diff','文本对比','Text Diff','text','逐行查看两段文本的区别','layers'],['urlparse','URL 解析','URL Parser','dev','分解协议、域名、路径和查询参数','network']
].map(([id,name,en,cat,desc,ic])=>({id,name,en,cat,desc,ic}));

previousTools.push({id:'yamljson',name:'YAML 转 JSON',en:'YAML to JSON',cat:'data',desc:'将 YAML 对象与嵌套列表转换为可复制的 JSON',ic:'swap',recipe:true});

previousTools.push(
 {id:'jsonview',name:'JSON 查看器',en:'JSON Viewer',cat:'data',desc:'逐层折叠对象和数组，查看节点类型',ic:'layers'},
 {id:'jsondiff',name:'JSON 结构化差异',en:'JSON Diff',cat:'data',desc:'按字段路径对比 JSON，忽略对象键顺序',ic:'layers'},
 {id:'base64file',name:'通用文件 Base64 转换',en:'Base64 File Converter',cat:'encoding',desc:'任意二进制文件转 Base64，或解码下载原始字节',ic:'file',recipe:true,file:true},
 {id:'basicauth',name:'Basic Auth 生成',en:'Basic Authentication Generator',cat:'dev',desc:'用户名和密码生成可复制的 Authorization 头',ic:'shield'}
);

previousTools.push(...[
 ['jsonyaml','JSON 转 YAML','JSON to YAML','data','保留数组、布尔值与空值的类型','swap'],
 ['htmlentity','HTML 实体编解码','HTML Entities Encode / Decode','encoding','HTML 实体编码与解码，尖括号和 & 互转','swap'],
 ['binary','文本与二进制互转','Text to Binary','encoding','UTF-8 文本与 8 位二进制分组互转','swap'],
 ['useragent','User-Agent 解析','User Agent Parser','dev','解析 UA 中的浏览器、操作系统、设备与 CPU','network'],
 ['bcrypt','bcrypt 生成与比对','Bcrypt Generate / Compare','crypto','设置轮数生成哈希，或校验密码是否匹配','hash'],
 ['randomport','随机端口生成','Random Port Generator','dev','生成 1024 至 65535 之间可复制的十进制端口','network'],
 ['nato','北约拼读字母表','NATO Phonetic Alphabet','text','英文字符转北约拼读词，也可搜索 NATO 字母表','text']
].map(([id,name,en,cat,desc,ic])=>({id,name,en,cat,desc,ic,recipe:true})));

export const quickTools=previousTools.map(t=>batch2Tools.find(b=>b.id===t.id)||t).concat(batch2Tools.filter(b=>!previousTools.some(t=>t.id===b.id))).concat(batch3Tools).concat(batch4Tools).concat(batch5Tools);
