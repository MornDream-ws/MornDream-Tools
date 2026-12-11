import Chef from '../../../vendor/cyberchef/src/core/Chef.mjs';
import Recipe from '../../../vendor/cyberchef/src/core/Recipe.mjs';
import Operation from '../../../vendor/cyberchef/src/core/Operation.mjs';
import operationPaths from '../../sdk/dist/node-operations.json' with {type:'json'};

// Node 每次请求使用独立 Worker；只加载本次配方所需操作，避免上游
// OpModules 将全部操作及 OCR、图像等依赖在每个 Worker 中重新冷启动。
// 执行、类型转换、错误、断点及 Fork 子配方仍使用原生 Recipe/Chef。
Recipe.prototype._hydrateOpList=async function(){
 this.opList=await Promise.all(this.opList.map(async item=>{
  if(item instanceof Operation)return item;
  const path=operationPaths[item.name];
  if(!path)throw Error('无法加载原生操作：'+item.name);
  const {default:NativeOperation}=await import(new URL(path,new URL('../../../vendor/cyberchef/src/core/config/modules/',import.meta.url)));
  const op=new NativeOperation();
  op.ingValues=item.ingValues;op.breakpoint=item.breakpoint;op.disabled=item.disabled;
  return op;
 }));
};
export default Chef;
