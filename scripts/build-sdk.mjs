import {build} from 'esbuild';
import manifest from '../package.json' with {type:'json'};
import {builtinModules} from 'node:module';
import {mkdir,copyFile,writeFile,readFile} from 'node:fs/promises';
await mkdir('packages/sdk/dist',{recursive:true});
await build({entryPoints:['packages/sdk/src/index.ts'],outdir:'packages/sdk/dist',splitting:true,bundle:true,platform:'neutral',mainFields:['module','main'],format:'esm',target:'es2023',external:[...Object.keys(manifest.dependencies),...builtinModules,...builtinModules.map(m=>'node:'+m)]});
await copyFile('packages/sdk/src/index.d.ts','packages/sdk/dist/index.d.ts');

// 从上游生成的操作注册表提取路径；Node Worker 按需加载相同原生实现。
const moduleRoot=new URL('../vendor/cyberchef/src/core/config/modules/',import.meta.url);
const registry=await readFile(new URL('OpModules.mjs',moduleRoot),'utf8');
const operationPaths={};
for(const [,file]of registry.matchAll(/import [\p{L}\p{N}_$]+ from "(.+?)";/gu)){
 const source=await readFile(new URL(file,moduleRoot),'utf8');
 const paths=Object.fromEntries([...source.matchAll(/import ([\p{L}\p{N}_$]+) from "(.+?)";/gu)].map(([,name,path])=>[name,path]));
 for(const [,name,symbol]of source.matchAll(/"([^"\n]+)": ([\p{L}\p{N}_$]+),/gu)){
  if(!paths[symbol])throw Error('原生操作路径缺失：'+name);
  operationPaths[JSON.parse('"'+name+'"')]=paths[symbol];
 }
}
const config=JSON.parse(await readFile(new URL('../vendor/cyberchef/src/core/config/OperationConfig.json',import.meta.url),'utf8'));
for(const name of Object.keys(config))if(!operationPaths[name])throw Error('原生操作未登记：'+name);
await writeFile('packages/sdk/dist/node-operations.json',JSON.stringify(operationPaths,null,2)+'\n');
