import ipaddr from '../../../vendor/cyberchef/node_modules/ipaddr.js/lib/ipaddr.js';
// 36–38 共用严格的 IPv4 解析：不接受隐式八进制或越界截断。
export function parseIPv4(text){
 const s=text.trim();let n;
 if(/^(?:\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split('.').every(v=>Number(v)<=255))n=ipaddr.IPv4.parse(s.split('.').map(Number).join('.')).octets.reduce((n,v)=>n*256+v,0);
 else if(/^0x[\da-f]{1,8}$/i.test(s)||/^0b[01]{1,32}$/i.test(s)||/^\d+$/.test(s))n=Number(s);
 else throw Error('请输入有效 IPv4、32 位无符号整数、0x 十六进制或 0b 二进制');
 if(!Number.isInteger(n)||n<0||n>0xffffffff)throw Error('IPv4 地址超出 0～4294967295 范围');return n;
}
export const dotted=n=>[24,16,8,0].map(b=>Math.floor(n/2**b)%256).join('.');
export function ipv4Formats(text){const n=parseIPv4(text),ip=dotted(n),hex=n.toString(16).padStart(8,'0');return {IPv4:ip,十进制:String(n),十六进制:'0x'+hex,二进制:'0b'+n.toString(2).padStart(32,'0'),'IPv6 映射':'::ffff:'+ip,'IPv6 映射 Hex':'::ffff:'+hex.slice(0,4)+':'+hex.slice(4)};}
export function subnet(text){
 const [ip,p,...rest]=text.trim().split('/');if(rest.length||!/^\d+$/.test(p)||Number(p)>32)throw Error('请输入 IPv4/CIDR，例如 192.0.2.9/24');
 const n=parseIPv4(ip),prefix=Number(p),size=2**(32-prefix),start=Math.floor(n/size)*size,end=start+size-1,hosts=prefix>=31?size:size-2;
 return {CIDR:dotted(start)+'/'+prefix,掩码:dotted(2**32-size),反掩码:dotted(size-1),网络地址:dotted(start),广播地址:dotted(end),首个主机:dotted(start+(prefix>=31?0:1)),末个主机:dotted(end-(prefix>=31?0:1)),地址数:size,可用主机数:hosts,说明:prefix===31?'RFC 3021 点到点，两端均可用':prefix===32?'单主机路由':'网络地址与广播地址不计入主机数'};
}
export function ipRange(text,endText){
 const start=parseIPv4(text),end=parseIPv4(endText);if(start>end)throw Error('起始地址不能大于结束地址');
 let prefix=32,size=1;while(Math.floor(start/size)!==Math.floor(end/size)){size*=2;prefix--;}
 const low=Math.floor(start/size)*size,high=low+size-1,cidrs=[];let current=start;
 while(current<=end){let block=1,p=32;while(p>0&&current%(block*2)===0&&current+block*2-1<=end){block*=2;p--;}cidrs.push(dotted(current)+'/'+p);current+=block;}
 return {起始地址:dotted(start),结束地址:dotted(end),地址数:end-start+1,覆盖CIDR:dotted(low)+'/'+prefix,扩展起始:dotted(low),扩展结束:dotted(high),向前多出:start-low,向后多出:high-end,精确CIDR:cidrs.join('\n')};
}
export function chmod(text){
 const s=text.trim();let n;if(/^[0-7]{3,4}$/.test(s))n=parseInt(s,8);else if(/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(s)){n=0;for(let i=0;i<9;i++)if(s[i]!=='-'&&!/[ST]/.test(s[i]))n|=1<<(8-i);for(const [i,bit]of [[2,2048],[5,1024],[8,512]])if(/[sStT]/.test(s[i]))n|=bit;}else throw Error('请输入 755 / 4755 或 rwxr-xr-x 权限');
 let symbolic=Array.from({length:9},(_,i)=>n&(1<<(8-i))?'rwx'[i%3]:'-');for(const [i,bit,c]of [[2,2048,'s'],[5,1024,'s'],[8,512,'t']])if(n&bit)symbolic[i]=symbolic[i]==='x'?c:c.toUpperCase();
 return {八进制:n.toString(8).padStart(3,'0'),符号:symbolic.join(''),命令:'chmod '+n.toString(8).padStart(3,'0')+' 文件名'};
}
export function normalizeMac(text,{partial=false,upstream=false}={}){
 const s=text.trim();if(upstream&&!/^([\da-f]{2}[:-]){2,5}[\da-f]{2}$/i.test(s))throw Error('MAC 应为 3～6 组 Hex 字节，使用冒号或连字符（与上游一致）');
 if(!/^[\da-f: .-]*$/i.test(s))throw Error('MAC 只能包含十六进制字节和分隔符');
 const raw=s.replace(/[: .-]/g,'').toLowerCase();if(raw.length%2||raw.length>12||(!partial&&!upstream&&raw.length!==12)||(!partial&&!raw))throw Error('请输入完整的 6 字节 MAC，前缀须按整字节填写');return raw;
}
