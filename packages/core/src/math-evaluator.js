// 递归下降语法；只识别数学 token，不执行 JavaScript。
const functions={abs:Math.abs,sqrt:Math.sqrt,cbrt:Math.cbrt,sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,log:Math.log,log10:Math.log10,log2:Math.log2,exp:Math.exp,floor:Math.floor,ceil:Math.ceil,round:Math.round,min:Math.min,max:Math.max,pow:Math.pow};
export function evaluateMath(text){
 const tokens=[];let offset=0;
 while(offset<text.length){if(/\s/.test(text[offset])){offset++;continue;}const m=text.slice(offset).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|^[a-zA-Z][a-zA-Z0-9]*|^[+\-*/%^(),]/);if(!m)throw Error('无法识别的数学符号，位置 '+(offset+1));tokens.push(m[0]);offset+=m[0].length;}
 let i=0;const peek=()=>tokens[i],take=()=>tokens[i++];
 const expect=t=>{if(take()!==t)throw Error('语法错误：需要 '+t);};
 function atom(){const t=take();if(t===undefined)throw Error('表达式不完整');if(t==='('){const n=sum();expect(')');return n;}if(/^(?:\d|\.)/.test(t))return Number(t);if(t==='pi')return Math.PI;if(t==='e')return Math.E;
  if(Object.hasOwn(functions,t)){expect('(');const args=[sum()];while(peek()===','){take();args.push(sum());}expect(')');if((['min','max'].includes(t)&&args.length<1)||(!['min','max'].includes(t)&&args.length!==(t==='pow'?2:1)))throw Error('函数 '+t+' 参数数量错误');return functions[t](...args);}throw Error('未知函数或值：'+t);
 }
 function power(){const a=atom();if(peek()==='^'){take();return a**unary();}return a;}
 function unary(){if(peek()==='+'){take();return unary();}if(peek()==='-'){take();return -unary();}return power();}
 function product(){let a=unary();while(['*','/','%'].includes(peek())){const op=take(),b=unary();if((op==='/'||op==='%')&&b===0)throw Error('不能除以零');a=op==='*'?a*b:op==='/'?a/b:a%b;}return a;}
 function sum(){let a=product();while(peek()==='+'||peek()==='-'){const op=take(),b=product();a=op==='+'?a+b:a-b;}return a;}
 if(!tokens.length)throw Error('请输入数学表达式');const result=sum();if(i!==tokens.length)throw Error('语法错误：多余的 '+peek());if(!Number.isFinite(result))throw Error('结果不是有限实数');return result;
}
