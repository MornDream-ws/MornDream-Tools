import {Buffer} from '../../../vendor/cyberchef/node_modules/buffer/index.js';
import qrBase from '../../../vendor/cyberchef/node_modules/qr-image/lib/qr-base.js';
// CyberChef Generate QR Code 的同一矩阵编码器；只载入编码部分，避免 Node stream/zlib。
if(typeof globalThis.Buffer==='undefined')globalThis.Buffer=Buffer;
export function qrCode(text,{foreground='#000000',background='#ffffff',size=8,margin=4,correction='M'}={}){
 if(!text)throw Error('请输入二维码内容');
 if(!/^#[\da-f]{6}$/i.test(foreground)||!/^#[\da-f]{6}$/i.test(background))throw Error('颜色应为 #RRGGBB');
 if(foreground.toLowerCase()===background.toLowerCase())throw Error('前景和背景颜色不能相同');
 const matrix=qrBase.QR(text,correction),n=matrix.length+margin*2;
 const path=matrix.flatMap((row,y)=>row.flatMap((v,x)=>v?[`M${x+margin},${y+margin}h1v1h-1z`]:[])).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${n*size}" height="${n*size}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="${background}" d="M0 0h${n}v${n}H0z"/><path fill="${foreground}" d="${path}"/></svg>`;
 return {内容:text,SVG:svg,宽度:n*size};
}
export function wifiPayload(ssid,{ssidPassword='',security='WPA',hidden=false}={}){
 if(!ssid||new TextEncoder().encode(ssid).length>32)throw Error('SSID 应为 1～32 字节');
 if(security!=='nopass'&&!ssidPassword)throw Error('所选认证类型需要 Wi-Fi 密码');
 const escape=s=>s.replace(/[\\;,:\"]/g,'\\$&');
 return `WIFI:T:${security};S:${escape(ssid)};P:${escape(security==='nopass'?'':ssidPassword)};H:${hidden};;`;
}
