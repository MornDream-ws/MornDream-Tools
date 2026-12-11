export function jsonTree(value,esc,key='$',root=true){
 const type=value===null?'null':Array.isArray(value)?'array':typeof value;
 const label=`<span class="json-key">${esc(key)}</span> <span class="node-type">${type}</span>`;
 if(value===null||typeof value!=='object')return `<div class="json-node">${label} <span class="json-${type}">${esc(JSON.stringify(value))}</span></div>`;
 const entries=Object.entries(value);
 return `<details class="json-node" ${root?'open':''}><summary>${label} <span class="muted">${entries.length} 项</span></summary><div class="json-children">${entries.map(([k,v])=>jsonTree(v,esc,k,false)).join('')}</div></details>`;
}
export function diffTable(changes,esc){
 if(!changes.length)return '<div class="success">结构相同（忽略对象键顺序）</div>';
 return `<table class="json-diff"><thead><tr><th>字段路径（JSON Pointer）</th><th>变化</th><th>原值</th><th>新值</th></tr></thead><tbody>${changes.map(c=>`<tr><td>${esc(c.path||'（根节点）')}</td><td>${c.type}</td><td>${Object.hasOwn(c,'before')?esc(JSON.stringify(c.before)):'—'}</td><td>${Object.hasOwn(c,'after')?esc(JSON.stringify(c.after)):'—'}</td></tr>`).join('')}</tbody></table>`;
}
