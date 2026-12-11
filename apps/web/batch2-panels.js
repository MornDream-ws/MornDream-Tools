import {batch2ById} from '../../packages/core/src/batch2-catalog.js';
export function batch2Options(id,values,esc){
 const params=batch2ById[id].params;
 let html=Object.entries(params).map(([key,p])=>{
  const value=values[key]??p.default;
  const labels={encode:'加密',decode:'解密',hex:'Hex',base64:'Base64',base64url:'Base64url',binary:'二进制',digits:'仅数字',letters:'仅字母',alphanumeric:'字母和数字',symbols:'字母数字和符号',custom:'自定义',password:'口令（OpenSSL）',raw:'原始 Hex 密钥',none:'保持原序',asc:'升序',desc:'降序',upper:'大写',lower:'小写',preserve:'保留',camel:'camelCase',pascal:'PascalCase',snake:'snake_case',kebab:'kebab-case',constant:'CONSTANT_CASE',title:'Title Case',sentence:'Sentence case',dot:'dot.case',path:'path/case',capital:'Capital Case'};
  let field;
  if(p.enum)field=`<select data-opt="${key}" aria-label="${esc(p.label)}">${p.enum.map(v=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(labels[v]||v)}</option>`).join('')}</select>`;
  else if(p.type==='boolean')field=`<input type="checkbox" data-opt="${key}" ${value?'checked':''}>`;
  else field=`<input data-opt="${key}" aria-label="${esc(p.label)}" value="${esc(value)}" ${p.type==='integer'?`type="number" min="${p.minimum}" max="${p.maximum}"`:key==='password'?'type="password" autocomplete="off"':''}>`;
  return `<label>${p.type==='boolean'?field+' '+esc(p.label):esc(p.label)+' '+field}</label>`;
 }).join('');
 if(id==='color')html='<label>选取颜色 <input id="color-picker" type="color" aria-label="选取颜色" value="#1ea54c"></label><span class="muted">也可在输入区粘贴 HEX / RGB / HSL 色值</span>';
 if(id==='rsa')html+='<span class="muted">输出 PEM 公钥和私钥，可分别复制</span>';
 if(id==='markdown')html='<span class="muted">输出 HTML 源码，可复制；围栏代码与列表保持结构</span>';
 return html;
}
export function batch2Output(id,value,esc){
 let rows;
 if(id==='rsa'){const publicKey=value.match(/-----BEGIN PUBLIC KEY-----[\s\S]*?-----END PUBLIC KEY-----/),privateKey=value.match(/-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA )?PRIVATE KEY-----/);if(publicKey&&privateKey)rows=[['公钥',publicKey[0]],['私钥',privateKey[0]]];}
 else {try{const v=JSON.parse(value);if(v&&typeof v==='object')rows=Object.entries(v);}catch{}}
 if(!rows)return esc(value);
 return rows.map(([key,v])=>`<section class="batch2-result"><div><strong>${esc(key)}</strong><button class="quiet" data-action="${esc('copy-result:'+v)}">复制</button></div><code>${esc(v)}</code></section>`).join('');
}
export const batch2Samples={hash:'abc',hmac:'The quick brown fox jumps over the lazy dog',token:'',uuid:'www.example.com',encryption:'Lorem ipsum dolor sit amet',rsa:'',integerbase:'42540766411283223938465490632011909384',color:'#1ea54c',case:'XMLHttpRequest hello-world 42',list:'apple\n\nbanana\napple',slug:'Déjà  Vu! Hello, World',mask:'1234567890',yamlformat:'z: 1\na:\n  z: 2\n  b: true',sqlformat:'select id,name from users where active=true order by id;',xmlformat:'<hello id="1"><world>foo</world><p>Hello <b>world</b>!</p></hello>',markdown:'# 标题\n\n- 第一项\n- 第二项\n\n```js\nconst x = 1;\n```',tomljson:'title = "MDTools"\ncreated = 1979-05-27T07:32:00Z\n[owner]\nname = "Alice"\n[[items]]\nname = "tool"\n[[items]]\nname = "test"',jsontoml:'{"title":"MDTools","owner":{"name":"Alice"},"items":[{"name":"tool"},{"name":"test"}]}',tomlyaml:'[owner]\nname = "Alice"\nitems = [1, 2, 3]',yamltoml:'owner:\n  name: Alice\nitems:\n  - name: tool\n  - name: test',xmljson:'<root id="1"><item>A</item><item>B &amp; C</item></root>',jsonxml:'{"root":{"@id":"1","item":[{"#text":"A"},{"#text":"B & C"}]}}'};
