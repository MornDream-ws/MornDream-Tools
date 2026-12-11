const str=(label,value='')=>({type:'string',default:value,label});
const num=(label,value,min,max)=>({type:'integer',default:value,minimum:min,maximum:max,label});
const flag=(label,value=false)=>({type:'boolean',default:value,label});
const choice=(label,value,values)=>({enum:values,default:value,label});
const qrParams={foreground:str('前景颜色','#000000'),background:str('背景颜色','#ffffff'),size:num('模块像素',8,2,24),margin:num('留白模块',4,0,20),correction:choice('纠错等级','M',['L','M','Q','H'])};
export const batch3Tools=[
 {id:'ipv4',sdk:'network.ipv4',name:'IPv4 地址格式转换',en:'IPv4 Address Converter',cat:'dev',desc:'点分十进制、整数、Hex、二进制与 IPv6 映射并列复制',params:{}},
 {id:'subnet',sdk:'network.ipv4-subnet',name:'IPv4 子网计算',en:'IPv4 Subnet Calculator',cat:'dev',desc:'CIDR、掩码、网络、广播和主机范围；支持 /31 与 /32',params:{}},
 {id:'iprange',sdk:'network.ipv4-range',name:'IPv4 起止范围与 CIDR',en:'IPv4 Range Expander',cat:'dev',desc:'起始地址使用输入区；计算地址数、最小覆盖 CIDR、精确 CIDR 和扩展边界',params:{end:str('结束 IPv4','192.0.2.20')}},
 {id:'chmod',sdk:'system.chmod',name:'chmod 权限计算',en:'Chmod Calculator',cat:'dev',desc:'755 与 rwxr-xr-x 双向同步，读写执行复选框；支持特殊权限位',params:{}},
 {id:'otp',sdk:'crypto.otp',name:'OTP 生成与校验',en:'TOTP Generator Validator',cat:'crypto',desc:'Base32 密钥、固定测试时间、时间步与容差校验；RFC 6238',params:{timestamp:str('Unix 秒（空为当前时间）'),period:num('时间步（秒）',30,1,86400),epoch:num('起点 T0（秒）',0,0,2147483647),digits:choice('验证码长度',6,[6,7,8]),algorithm:choice('摘要算法','SHA1',['SHA1','SHA256','SHA512']),token:str('待校验验证码（可空）'),window:num('校验容差（前后步）',0,0,10)}},
 {id:'mime',sdk:'lookup.mime',name:'MIME 类型查询',en:'MIME Types Lookup',cat:'dev',desc:'扩展名与 MIME 静态双向索引，png / image/png，一对多查询',params:{}},
 {id:'qrcode',sdk:'image.qrcode',name:'二维码生成',en:'QR Code Generator',cat:'dev',desc:'文字或 URL 生成二维码，颜色、纠错、预览和 SVG / PNG 下载',params:qrParams},
 {id:'wifiqr',sdk:'network.wifi-qr',name:'Wi-Fi 二维码',en:'WiFi QR Code Generator',cat:'dev',desc:'SSID 使用输入区；WPA、WEP、无密码、隐藏网络和特殊字符转义',params:{ssidPassword:str('Wi-Fi 密码','test-password'),security:choice('认证类型','WPA',['WPA','WEP','nopass']),hidden:flag('隐藏网络'),...qrParams}},
 {id:'safelink',sdk:'url.safelink',name:'Outlook Safe Links 解码',en:'Outlook Safe Links Decoder',cat:'dev',desc:'识别 safelinks.protection.outlook.com，提取包含查询参数的原始 URL',params:{}},
 {id:'crontab',sdk:'dev.crontab',name:'Crontab 表达式生成',en:'Crontab Generator',cat:'dev',desc:'五字段计划：每分钟、每天、工作日、每周或自定义；分钟 小时 日 月 星期',params:{schedule:choice('计划','weekdays',['everyMinute','daily','weekdays','weekly','custom']),minute:str('分钟（0–59）','0'),hour:str('小时（0–23）','9'),day:str('日（1–31）','*'),month:str('月（1–12）','*'),weekday:str('星期（0–7，0/7 为周日）','1-5')}},
 {id:'dockercompose',sdk:'dev.docker-compose',name:'docker run 转 Compose',en:'Docker Run to Docker Compose',cat:'dev',desc:'命令分词，端口、挂载、环境变量、网络、重启策略映射为 YAML；未知参数提示',params:{}},
 {id:'httpstatus',sdk:'lookup.http-status',name:'HTTP 状态码查询',en:'HTTP Status Codes',cat:'dev',desc:'本地码表：429 Too Many Requests 请求过多、限流；可从 API 响应进入',params:{}},
 {id:'gitmemo',sdk:'lookup.git',name:'Git 命令速查',en:'Git Cheatsheet Memo',cat:'dev',desc:'按任务检索中文命令和适用场景；撤销暂存、分支、提交、合并、远程',params:{}},
 {id:'regexmemo',sdk:'lookup.regex',name:'正则语法速查',en:'Regex Cheatsheet Memo',cat:'text',desc:'语法、例子、中文说明；捕获组、断言、量词；带样例进入正则测试器',params:{}},
 {id:'maclookup',sdk:'network.mac-lookup',name:'MAC 厂商查询',en:'MAC Address Vendor Lookup',cat:'dev',desc:'本地 IEEE MA-L / MA-M / MA-S 注册前缀，最长前缀匹配；离线查询',params:{}},
 {id:'macgen',sdk:'network.mac-generate',name:'MAC 地址生成',en:'MAC Address Generator',cat:'dev',desc:'安全随机源、固定前缀、大小写和分隔符；无前缀时生成本地单播地址',params:{prefix:str('固定前缀（可空）','02:ab'),separator:choice('分隔符',':',[':', '-', '.', 'none']),uppercase:flag('大写'),count:num('数量',5,1,1000)}},
 {id:'ula',sdk:'network.ipv6-ula',name:'IPv6 ULA 生成',en:'IPv6 ULA Generator',cat:'dev',desc:'按上游时间戳 + MAC 的 SHA1 低 40 位派生 fd /48，子网 /64 与 EUI-64 地址',params:{timestamp:str('Unix 毫秒（空为当前时间）'),subnetId:str('子网 ID（1–4 位 Hex）','0')}}
].map(t=>({...t,ic:t.cat==='crypto'?'hash':t.cat==='text'?'text':'network'}));
export const batch3ById=Object.fromEntries(batch3Tools.map(t=>[t.id,t]));
export const batch3Defaults=id=>Object.fromEntries(Object.entries(batch3ById[id]?.params||{}).map(([k,v])=>[k,v.default]));
