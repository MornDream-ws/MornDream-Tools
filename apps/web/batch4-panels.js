import {batch4ById} from '../../packages/core/src/batch4-catalog.js';
import {deviceInformation,keyInformation,createChronometer} from '../../packages/core/src/browser-tools.js';
export const batch4Samples={ulid:'',roman:'1994',emailnormalize:'Alice.Example+news@googlemail.com\nUser.Name+tag@Example.org',metatags:'MDTools "个人工具站"',deviceinfo:'',keycode:'',svgplaceholder:'Hello <世界> & "SVG"',math:'2 + 3 * (4 + sqrt(16))',percentage:'50',eta:'500',temperature:'0',chronometer:'',benchmark:'方案 A: 1, 2, 3\n方案 B: 2, 4, 6',numeronym:'internationalization',lorem:''};
export function batch4Options(id,values,esc){
 const labels={encode:'整数 → 罗马数字',decode:'罗马数字 → 整数',part:'A 的 B%',ratio:'A 占 B 的百分比',change:'A 变为 B 的百分比变化',increase:'A 增加 B%',decrease:'A 减少 B%',seconds:'秒',minutes:'分钟',hours:'小时',text:'纯文本',html:'HTML 源码',C:'摄氏 °C',F:'华氏 °F',K:'开尔文 K',R:'兰氏 °R',Re:'列氏 °Re'};
 return Object.entries(batch4ById[id].params).map(([key,p])=>{const value=values[key]??p.default;const field=p.enum?`<select data-opt="${key}" aria-label="${esc(p.label)}">${p.enum.map(v=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(labels[v]||v)}</option>`).join('')}</select>`:p.type==='boolean'?`<input type="checkbox" data-opt="${key}" aria-label="${esc(p.label)}" ${value?'checked':''}>`:`<input data-opt="${key}" aria-label="${esc(p.label)}" value="${esc(value)}" ${p.type==='integer'?`type="number" min="${p.minimum}" max="${p.maximum}"`:''}>`;return `<label>${esc(p.label)} ${field}</label>`;}).join('');
}
export function batch4Output(id,value,esc){
 if(id==='svgplaceholder')return `<div class="batch4-svg"><img alt="SVG 占位图预览" src="data:image/svg+xml;charset=utf-8,${esc(encodeURIComponent(value))}"><button data-action="placeholder-save">下载 SVG</button></div><code>${esc(value)}</code>`;
 if(id==='benchmark'){const data=JSON.parse(value);return `<button data-action="benchmark-save">下载 Markdown 表格</button><button data-action="${esc('copy-result:'+data.Markdown)}">复制 Markdown 表格</button><code class="batch4-text">${esc(data.Markdown)}</code>`;}
 if(['deviceinfo','keycode','chronometer','percentage','eta','temperature'].includes(id)){const data=JSON.parse(value);return Object.entries(data).map(([key,v])=>`<section class="batch2-result"><strong>${esc(key)}</strong><code>${esc(v)}</code></section>`).join('');}
 return `<code class="batch4-text">${esc(value)}</code>`;
}
export function browserPanel(id){
 if(id==='deviceinfo')return '<section class="batch4-interaction"><p>当前页面的浏览器信息。调整窗口后点击“运行”刷新，未开放字段显示“不可用”。</p></section>';
 if(id==='keycode')return '<section class="batch4-interaction"><button data-action="keyboard-focus">重新获取焦点</button><label for="keyboard-capture">按键捕获区（点击后按键；手机可输入文字）</label><input id="keyboard-capture" aria-label="按键捕获区" autocomplete="off" placeholder="在这里按下字母键或组合键"><p>显示最近一次 keydown / keyup。仅捕获区获得焦点时记录按键。</p></section>';
 return '<section class="batch4-interaction"><output id="chronometer-display" aria-live="off">00:00:00.000</output><p id="chronometer-state">未开始</p><div><button data-action="chrono-start">开始</button><button data-action="chrono-pause">暂停</button><button data-action="chrono-reset">重置</button></div></section>';
}
export function createBrowserTools({active,publish}){
 const chrono=createChronometer();let key={提示:'点击按键捕获区，按下字母键或组合键'};
 const snapshot=id=>id==='deviceinfo'?deviceInformation(window):id==='keycode'?key:chrono.read();
 const refresh=()=>{if(!active('chronometer'))return;const data=chrono.read(),ms=Math.floor(data.耗时毫秒),display=document.querySelector('#chronometer-display');if(display){publish(JSON.stringify(data,null,2));display.textContent=[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(ms%1000).padStart(3,'0');document.querySelector('#chronometer-state').textContent=data.状态;const start=document.querySelector('[data-action="chrono-start"]');start.textContent=data.状态==='已暂停'?'继续':'开始';start.disabled=data.状态==='运行中';document.querySelector('[data-action="chrono-pause"]').disabled=data.状态!=='运行中';}};
 // 使用绝对时间差计算；绘制频率不影响计时，后台恢复时立即刷新。
 setInterval(refresh,40);document.addEventListener('visibilitychange',refresh);
 for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{if(!active('keycode')||e.target.id!=='keyboard-capture')return;e.stopImmediatePropagation();if(e.ctrlKey||e.metaKey||e.altKey)e.preventDefault();key=keyInformation(e);publish(JSON.stringify(key,null,2));},true);
 return {read:id=>JSON.stringify(snapshot(id),null,2),refresh,action(action){if(action==='keyboard-focus'){document.querySelector('#keyboard-capture')?.focus();return true;}const op={'chrono-start':'start','chrono-pause':'pause','chrono-reset':'reset'}[action];if(!op)return false;chrono[op]();publish(JSON.stringify(chrono.read(),null,2));refresh();return true;}};
}
