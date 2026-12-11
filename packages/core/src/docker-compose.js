import * as yaml from '../../../vendor/cyberchef/node_modules/js-yaml/dist/js-yaml.mjs';
export function shellWords(text){
 let out=[],word='',quote='',started=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='\\'&&quote!=="'"){const next=text[++i];if(next===undefined)throw Error('命令末尾转义未完成');if(next!=='\n'){if(quote==='"'&&!['"','\\','$','`'].includes(next))word+='\\';word+=next;started=true;}}
 else if(quote){if(c===quote)quote='';else word+=c;}
 else if(c==='"'||c==="'"){quote=c;started=true;}
 else if(/\s/.test(c)){if(started){out.push(word);word='';started=false;}}
 else{word+=c;started=true;}}
 if(quote)throw Error('命令引号未闭合');if(started)out.push(word);return out;
}
export function dockerCompose(text){
 const words=shellWords(text);if(words.shift()!=='docker'||words.shift()!=='run')throw Error('请输入 docker run 命令');
 let service={},name='app',image='',command=[];
 const lists={'-p':'ports','--publish':'ports','-v':'volumes','--volume':'volumes','-e':'environment','--env':'environment','--env-file':'env_file','--cap-add':'cap_add','--cap-drop':'cap_drop','--add-host':'extra_hosts','--dns':'dns','--device':'devices'};
 const scalars={'--name':'container_name','--restart':'restart','--network':'network_mode','-w':'working_dir','--workdir':'working_dir','-u':'user','--user':'user','--hostname':'hostname','-h':'hostname','--entrypoint':'entrypoint','--memory':'mem_limit','-m':'mem_limit','--cpus':'cpus','--label':'labels','-l':'labels'};
 const booleans={'-i':'stdin_open','--interactive':'stdin_open','-t':'tty','--tty':'tty','--privileged':'privileged','--read-only':'read_only','--init':'init'};
 for(let i=0;i<words.length;i++){
  const raw=words[i];if(raw==='--'){image=words[++i];command=words.slice(i+1);break;}
  if(!raw.startsWith('-')){image=raw;command=words.slice(i+1);break;}
  if(raw==='-d'||raw==='--detach')continue;
  if(/^-[dit]{2,}$/.test(raw)){for(const c of raw.slice(1))if(c!=='d')service[booleans['-'+c]]=true;continue;}
  const equals=raw.indexOf('='),attached=/^-[pevwumlh].+/.test(raw)&&!raw.startsWith('--');const key=equals>0?raw.slice(0,equals):attached?raw.slice(0,2):raw;
  if(booleans[key]){if(equals>0&&!['true','false'].includes(raw.slice(equals+1)))throw Error('布尔参数需要 true/false：'+key);service[booleans[key]]=equals<0||raw.slice(equals+1)==='true';continue;}
  if(!lists[key]&&!scalars[key])throw Error('尚不支持参数：'+key+'；请在 Compose 中手动设置');
  const value=equals>0?raw.slice(equals+1):attached?raw.slice(2):words[++i];if(value===undefined)throw Error('参数缺少值：'+key);
  if(lists[key]){const field=lists[key];(service[field]??=[]).push(value);}
  else if(scalars[key]==='labels'){(service.labels??=[]).push(value);}
  else{service[scalars[key]]=value;if(key==='--name')name=value.replace(/[^a-zA-Z0-9_-]/g,'_');}
 }
 if(!image)throw Error('命令缺少镜像');if(command.length)service.command=command;
 return yaml.dump({services:{[name]:{image,...service}}},{lineWidth:-1,noRefs:true,quotingType:'"'});
}
