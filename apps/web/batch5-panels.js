import {batch5ById} from '../../packages/core/src/batch5-catalog.js';
export const batch5Samples={bip39:'00000000000000000000000000000000',pdfsignature:'',htmleditor:'<h2>欢迎使用 MDTools</h2><ul><li>编辑列表</li><li><a href="https://example.com/">示例链接</a></li></ul>',camera:'',emoji:'笑',asciiart:'MDTools',phone:'13800138000',iban:'DE89 3704 0044 0532 0130 00'};
export function batch5Options(id,values,esc){
 const labels={entropy:'Hex 熵 → 助记词',decode:'助记词 → 熵（校验）',generate:'安全随机生成',english:'英语',simplified:'简体中文',traditional:'繁体中文'};
 return Object.entries(batch5ById[id].params).map(([key,p])=>{const value=values[key]??p.default;return `<label>${esc(p.label)} ${p.enum?`<select data-opt="${key}" aria-label="${esc(p.label)}">${p.enum.map(v=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(labels[v]||v)}</option>`).join('')}</select>`:`<input data-opt="${key}" aria-label="${esc(p.label)}" value="${esc(value)}" ${key==='passphrase'?'type="password" autocomplete="off"':''}>`}</label>`;}).join('');
}
export function batch5Output(id,value,esc){
 if(id==='emoji'){const rows=JSON.parse(value);return `<div class="batch5-emojis">${rows.map(r=>`<button data-action="copy-result:${esc(r.emoji)}" title="${esc(r.name+' · '+r.keywords.join('、'))}"><span>${esc(r.emoji)}</span><small>${esc(r.name)}</small></button>`).join('')||'<p>没有匹配的表情，请更换关键词。</p>'}</div>`;}
 if(id==='asciiart'||id==='htmleditor')return `<code class="batch5-art">${esc(value)}</code>`;
 return `<code class="batch4-text">${esc(value)}</code>`;
}
export function batch5Panel(id,inputEditor){
 if(id==='pdfsignature')return '<section class="batch5-panel"><label>选择 PDF 文件 <input id="pdf-file" type="file" accept="application/pdf,.pdf" aria-label="选择 PDF 文件"></label><p id="pdf-info">文件仅在本地检查。</p><p>支持 CMS 分离式签名（adbe.pkcs7.detached / ETSI.CAdES.detached）。签名完整性、覆盖范围与证书信任分别展示。</p></section>';
 if(id==='camera')return '<section class="batch5-panel"><p>点击授权后才访问摄像头。停止、离开工具或关闭页面时释放设备。</p><label><input id="camera-audio" type="checkbox">同时录制麦克风</label><div class="batch5-actions"><button data-action="b5-camera-enable">授权摄像头</button><button data-action="b5-camera-start" disabled>开始录制</button><button data-action="b5-camera-stop" disabled>停止并释放设备</button><button data-action="b5-camera-save" disabled>下载录像</button></div><p id="camera-state" role="status">未授权</p><video id="camera-preview" muted autoplay playsinline aria-label="摄像头预览"></video><video id="camera-playback" controls playsinline aria-label="录像播放"></video></section>';
 if(id==='htmleditor')return `<section class="batch5-html"><div class="batch5-panel"><div class="batch5-actions"><button data-action="b5-format:bold">加粗</button><button data-action="b5-format:italic">斜体</button><button data-action="b5-format:insertUnorderedList">无序列表</button><button data-action="b5-format:insertOrderedList">有序列表</button><label>链接地址 <input id="html-link" type="url" value="https://example.com/" aria-label="链接地址"></label><button data-action="b5-link">插入链接</button></div><iframe id="html-rich" sandbox="allow-same-origin" title="富文本编辑区"></iframe></div>${inputEditor}<div class="batch5-panel"><strong>受限预览</strong><iframe id="html-preview" sandbox="" title="HTML 受限预览"></iframe></div></section>`;
 return inputEditor;
}
// 富文本与预览共用有限标签；源码中的脚本、事件、资源及样式不进入展示文档。
export function sanitizeHtml(source){
 const doc=new DOMParser().parseFromString(source,'text/html'),allowed=new Set('P DIV SPAN H1 H2 H3 H4 H5 H6 B STRONG I EM U S BR HR UL OL LI A BLOCKQUOTE PRE CODE'.split(' '));
 const clean=node=>{if(node.nodeType===Node.TEXT_NODE)return document.createTextNode(node.textContent);if(node.nodeType!==Node.ELEMENT_NODE)return document.createTextNode('');if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','TEMPLATE'].includes(node.tagName))return document.createTextNode('');const fragment=document.createDocumentFragment();for(const child of node.childNodes)fragment.append(clean(child));if(!allowed.has(node.tagName))return fragment;const el=document.createElement(node.tagName.toLowerCase());if(node.tagName==='A'){const href=node.getAttribute('href')||'';if(/^(https?:\/\/|mailto:|#)/i.test(href))el.setAttribute('href',href);}el.append(fragment);return el;};
 const holder=document.createElement('div');for(const child of doc.body.childNodes)holder.append(clean(child));return holder.innerHTML;
}
const frameDocument=body=>`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"><style>body{font:16px/1.6 system-ui;color:#243247;padding:12px;overflow-wrap:anywhere}a{color:#16804a}pre{white-space:pre-wrap}</style></head><body>${body}</body></html>`;
export function createBatch5Panels({active,getInput,setInput,publish,download,run}){
 let pdf=null,stream=null,recorder=null,chunks=[],blob=null,playUrl='',epoch=0,htmlSelection=null;
 const cameraStatus=(text,error=false)=>{const el=document.querySelector('#camera-state');if(el)el.textContent=text;if(active('camera'))publish(JSON.stringify({状态:text,录制格式:recorder?.mimeType||'未选择',文件字节数:blob?.size||0},null,2),error);};
 const buttons=()=>{const enabled=!!stream,recording=recorder?.state==='recording';for(const [action,disabled]of [['enable',enabled],['start',!enabled||recording],['stop',!enabled],['save',!blob]]){const el=document.querySelector(`[data-action="b5-camera-${action}"]`);if(el)el.disabled=disabled;}};
 const release=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;const v=document.querySelector('#camera-preview');if(v)v.srcObject=null;};
 const stop=()=>{epoch++;if(recorder&&recorder.state!=='inactive')recorder.stop();release();buttons();};
 const dispose=()=>{stop();recorder=null;blob=null;chunks=[];if(playUrl)URL.revokeObjectURL(playUrl);playUrl='';};
 window.addEventListener('pagehide',dispose);window.addEventListener('morndream:dispose',dispose);
 const preview=html=>{const frame=document.querySelector('#html-preview');if(frame)frame.srcdoc=frameDocument(html);};
 const syncHtml=source=>{if(!active('htmleditor'))return;const html=sanitizeHtml(source),frame=document.querySelector('#html-rich');if(frame?.contentDocument?.body){frame.contentDocument.body.innerHTML=html;}preview(html);publish(html);};
 const richReady=()=>{const frame=document.querySelector('#html-rich'),doc=frame?.contentDocument;if(!doc?.body)return;doc.body.contentEditable='true';doc.body.setAttribute('aria-label','富文本内容');const save=()=>{const html=sanitizeHtml(doc.body.innerHTML);setInput(html);preview(html);publish(html);};doc.addEventListener('input',save);doc.addEventListener('selectionchange',()=>{if(doc.getSelection()?.rangeCount)htmlSelection=doc.getSelection().getRangeAt(0).cloneRange();});doc.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault();});doc.addEventListener('paste',e=>{e.preventDefault();const data=e.clipboardData,html=data.getData('text/html')||data.getData('text/plain').split('\n').map(s=>{const p=document.createElement('p');p.textContent=s;return p.outerHTML;}).join('');doc.execCommand('insertHTML',false,sanitizeHtml(html));save();});};
 return {
  mount(){if(!active('camera')&&(stream||blob||playUrl))dispose();if(active('camera')){const live=document.querySelector('#camera-preview'),play=document.querySelector('#camera-playback');if(stream)live.srcObject=stream;if(playUrl)play.src=playUrl;buttons();}if(active('htmleditor')){htmlSelection=null;const frame=document.querySelector('#html-rich');frame.addEventListener('load',richReady,{once:true});frame.srcdoc=frameDocument(sanitizeHtml(getInput()));preview(sanitizeHtml(getInput()));}if(active('pdfsignature')&&pdf)document.querySelector('#pdf-info').textContent=pdf.name+' · '+pdf.bytes.length+' 字节';},
  syncHtml,
  input:()=>pdf?{type:'bytes',encoding:'base64',value:pdf.base64}:{type:'text',value:''},
  read:id=>id==='htmleditor'?sanitizeHtml(getInput()):JSON.stringify({状态:stream?(recorder?.state==='recording'?'录制中':'已授权，待录制'):blob?'已停止，设备已释放':'未授权',文件字节数:blob?.size||0},null,2),
  async file(el){if(el.id!=='pdf-file')return;const file=el.files[0];if(!file)return;const bytes=new Uint8Array(await file.arrayBuffer());let raw='';for(const b of bytes)raw+=String.fromCharCode(b);pdf={name:file.name,bytes,base64:btoa(raw)};document.querySelector('#pdf-info').textContent=file.name+' · '+bytes.length+' 字节';await run();},
  async action(action){
   if(!action.startsWith('b5-'))return false;
   if(action.startsWith('b5-format:')||action==='b5-link'){
    const frame=document.querySelector('#html-rich'),doc=frame.contentDocument;frame.focus();if(htmlSelection){const selection=doc.getSelection();selection.removeAllRanges();selection.addRange(htmlSelection);}
    if(action==='b5-link'){const href=document.querySelector('#html-link').value;if(!/^(https?:\/\/|mailto:)/i.test(href)){publish('链接须为 http、https 或 mailto 地址',true);return true;}doc.execCommand('createLink',false,href);}else doc.execCommand(action.slice(10),false);
    const html=sanitizeHtml(doc.body.innerHTML);setInput(html);preview(html);publish(html);return true;
   }
   if(action==='b5-camera-enable'){
    const generation=++epoch;if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){cameraStatus('浏览器不支持摄像头录像，请使用支持 MediaRecorder 的 HTTPS 页面',true);return true;}
    try{cameraStatus('等待摄像头授权…');const media=await navigator.mediaDevices.getUserMedia({video:true,audio:document.querySelector('#camera-audio').checked});if(generation!==epoch||!active('camera')){media.getTracks().forEach(t=>t.stop());return true;}stream=media;const video=document.querySelector('#camera-preview');video.srcObject=media;await video.play();cameraStatus('已授权，待录制');}catch(e){release();cameraStatus(e.name==='NotAllowedError'?'权限被拒绝，请在浏览器允许摄像头后重试':e.name==='NotFoundError'?'未找到摄像头，请连接设备后重试':'摄像头不可用：'+e.message,true);}buttons();return true;
   }
   if(action==='b5-camera-start'){
    if(!stream)return true;chunks=[];blob=null;const mimeType=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    try{recorder=new MediaRecorder(stream,mimeType?{mimeType}:undefined);const current=recorder;recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{if(recorder!==current)return;blob=new Blob(chunks,{type:current.mimeType});release();if(!blob.size){blob=null;cameraStatus('未录制到画面，请重新授权并等待预览后再录制',true);buttons();return;}if(playUrl)URL.revokeObjectURL(playUrl);playUrl=URL.createObjectURL(blob);const video=document.querySelector('#camera-playback');if(video)video.src=playUrl;cameraStatus('已停止，设备已释放');buttons();};recorder.onerror=e=>{stop();cameraStatus('录制失败：'+(e.error?.message||'设备错误'),true);};recorder.start(250);cameraStatus('录制中');}catch(e){stop();cameraStatus('无法开始录制：'+e.message,true);}buttons();return true;
   }
   if(action==='b5-camera-stop'){stop();cameraStatus('已停止，设备已释放');return true;}
   if(action==='b5-camera-save'&&blob)download('camera-recording.'+(blob.type.includes('mp4')?'mp4':'webm'),blob,blob.type);
   return true;
  }
 };
}
