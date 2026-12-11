export const unavailable='不可用（浏览器未提供）';
export function deviceInformation(w){const n=w.navigator,s=w.screen,available=v=>v===undefined||v===null||v===''?unavailable:v;
 return {屏幕宽度:s.width,屏幕高度:s.height,可用屏幕宽度:s.availWidth,可用屏幕高度:s.availHeight,视口宽度:w.innerWidth,视口高度:w.innerHeight,设备像素比:w.devicePixelRatio,色深:s.colorDepth,屏幕方向:available(s.orientation?.type),语言:available(n.language),语言列表:available(n.languages?.join(', ')),时区:Intl.DateTimeFormat().resolvedOptions().timeZone,平台:available(n.userAgentData?.platform||n.platform),UserAgent:n.userAgent,逻辑处理器:available(n.hardwareConcurrency),设备内存GB:available(n.deviceMemory),触摸点:available(n.maxTouchPoints),联网:n.onLine,Cookie:n.cookieEnabled,网络类型:available(n.connection?.effectiveType),网络下行Mbps:available(n.connection?.downlink)};
}
export function keyInformation(e){return {事件:e.type,key:e.key,code:e.code,位置:e.location,Ctrl:e.ctrlKey,Alt:e.altKey,Shift:e.shiftKey,Meta:e.metaKey,重复:e.repeat,输入法组合:e.isComposing};}
export function createChronometer(now=()=>performance.now()){
 let elapsed=0,started=0,running=false,paused=false;
 const read=()=>({状态:running?'运行中':paused?'已暂停':'未开始',耗时毫秒:elapsed+(running?now()-started:0)});
 return {read,start(){if(!running){started=now();running=true;}return read();},pause(){if(running){elapsed+=now()-started;running=false;paused=true;}return read();},reset(){elapsed=0;started=0;running=false;paused=false;return read();}};
}
