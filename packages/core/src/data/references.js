// HTTP 标准登记码与中文检索说明；来源及更新方式见本目录 README.md。
export const httpStatuses=[
 [100,'Continue','继续发送请求体'],[101,'Switching Protocols','切换协议'],[102,'Processing','处理中'],[103,'Early Hints','提前提示资源'],[104,'Upload Resumption Supported','支持断点续传（临时登记，2026-12-08 延期，2027-11-13 到期）'],
 [200,'OK','请求成功'],[201,'Created','已创建资源'],[202,'Accepted','已接受，尚未处理完成'],[203,'Non-Authoritative Information','非权威信息'],[204,'No Content','成功，无响应体'],[205,'Reset Content','重置内容'],[206,'Partial Content','部分内容，范围请求'],[207,'Multi-Status','多状态 WebDAV'],[208,'Already Reported','已报告 WebDAV'],[226,'IM Used','使用实例操作'],
 [300,'Multiple Choices','多种选择'],[301,'Moved Permanently','永久重定向'],[302,'Found','临时重定向'],[303,'See Other','使用 GET 查看其他资源'],[304,'Not Modified','未修改，使用缓存'],[305,'Use Proxy','使用代理（已弃用）'],[306,'(Unused)','未使用，保留状态码'],[307,'Temporary Redirect','临时重定向，保持方法和请求体'],[308,'Permanent Redirect','永久重定向，保持方法和请求体'],
 [400,'Bad Request','请求语法或参数错误'],[401,'Unauthorized','需要身份认证'],[402,'Payment Required','需要付款（保留）'],[403,'Forbidden','禁止访问，权限不足'],[404,'Not Found','资源未找到'],[405,'Method Not Allowed','不允许此请求方法'],[406,'Not Acceptable','无法满足内容协商'],[407,'Proxy Authentication Required','需要代理认证'],[408,'Request Timeout','请求超时'],[409,'Conflict','资源状态冲突'],[410,'Gone','资源已永久删除'],[411,'Length Required','需要 Content-Length'],[412,'Precondition Failed','前置条件失败'],[413,'Content Too Large','请求内容过大'],[414,'URI Too Long','URI 过长'],[415,'Unsupported Media Type','不支持的媒体 MIME 类型'],[416,'Range Not Satisfiable','范围请求无法满足'],[417,'Expectation Failed','Expect 条件失败'],[418,"I'm a teapot",'目前登记为未使用/保留；历史趣味名称：我是茶壶'],[421,'Misdirected Request','请求被发送到错误服务器'],[422,'Unprocessable Content','内容语义无法处理'],[423,'Locked','资源已锁定 WebDAV'],[424,'Failed Dependency','依赖操作失败 WebDAV'],[425,'Too Early','过早请求，拒绝重放风险'],[426,'Upgrade Required','需要升级协议'],[428,'Precondition Required','需要前置条件，防止更新丢失'],[429,'Too Many Requests','请求过多，触发限流；按 Retry-After 重试'],[431,'Request Header Fields Too Large','请求头字段过大'],[451,'Unavailable For Legal Reasons','因法律原因不可用'],
 [500,'Internal Server Error','服务器内部错误'],[501,'Not Implemented','服务器尚未实现此功能'],[502,'Bad Gateway','网关收到无效上游响应'],[503,'Service Unavailable','服务不可用，过载或维护'],[504,'Gateway Timeout','网关等待上游超时'],[505,'HTTP Version Not Supported','不支持的 HTTP 版本'],[506,'Variant Also Negotiates','内容协商循环'],[507,'Insufficient Storage','存储空间不足 WebDAV'],[508,'Loop Detected','检测到循环 WebDAV'],[510,'Not Extended','未扩展（已废弃）'],[511,'Network Authentication Required','需要网络接入认证']
].map(([code,name,description])=>({code,name,description}));
export const statusInfo=code=>httpStatuses.find(r=>r.code===Number(code));
export const gitMemo=[
 ['撤销暂存','git restore --staged <文件>','从暂存区移出文件，保留工作区内容；撤销 git add。'],
 ['丢弃工作区修改','git restore <文件>','将文件恢复到暂存区版本，会丢弃尚未暂存的修改。'],
 ['撤销已提交记录','git revert <提交>','创建反向提交，适用于已共享的分支，保留历史。'],
 ['修改最近提交','git commit --amend','调整最近一次尚未共享的提交内容或说明。'],
 ['查看状态','git status --short','快速查看工作区与暂存区变化。'],['查看差异','git diff\ngit diff --staged','分别查看未暂存与已暂存的差异。'],
 ['提交更改','git add <文件>\ngit commit -m "说明"','选择文件加入暂存，再创建提交。'],['查看提交历史','git log --oneline --graph --all','以图形查看全部分支的简短提交历史。'],
 ['新建分支','git switch -c <分支>','从当前位置创建并切换分支。'],['切换分支','git switch <分支>','切换到已有分支。'],['合并分支','git merge <分支>','将指定分支合并到当前分支，冲突需手动处理。'],
 ['变基','git rebase <基线>','将本地提交重放到新基线，会改写提交 ID；避免改写共享历史。'],['解决冲突','git add <已解决文件>\ngit rebase --continue','编辑冲突后暂存并继续变基；合并冲突则使用 git commit。'],
 ['取消合并或变基','git merge --abort\ngit rebase --abort','按当前操作选择对应命令，恢复开始前状态。'],['暂存工作进度','git stash push -u -m "说明"\ngit stash pop','暂存含未跟踪文件的进度，稍后恢复；可能产生冲突。'],
 ['获取远程更新','git fetch origin','下载远程提交，不改变当前工作区。'],['拉取更新','git pull --ff-only','仅允许快进更新，分叉时停下由用户选择策略。'],['推送分支','git push -u origin <分支>','推送分支并建立上游跟踪。'],
 ['挑选提交','git cherry-pick <提交>','将指定提交应用到当前分支。'],['查看文件归属','git blame <文件>','逐行查看最近修改的提交和作者。'],['查找丢失提交','git reflog','查看本地 HEAD 移动记录，寻找重置前的提交。'],['创建标签','git tag -a v1.0.0 -m "版本说明"','为当前提交创建带注释的本地标签。'],['多工作区','git worktree add <路径> <分支>','在另一目录检出分支，便于同时处理任务。']
].map(([task,command,description])=>({task,command,description}));
export const regexMemo=[
 ['字符类','[a-z]','匹配一个小写 ASCII 字母。','[a-z]+','hello 123'],['否定字符类','[^0-9]','匹配任意一个非数字字符。','[^0-9]+','abc123'],['任意字符','.','默认不包含换行；s 标志允许跨行。','a.b','a-b a\nb'],
 ['数字、单词、空白','\\d / \\w / \\s','分别为 ASCII 数字、字母数字下划线、空白；大写形式取反。','\\d+','id=123'],['Unicode 属性','\\p{Script=Han}','配合 u 标志匹配中文等 Unicode 属性。','\\p{Script=Han}+','Hello 中文'],
 ['开始和结束锚点','^ / $','匹配输入开头或末尾；m 标志改为每行。','^hello$','hello'],['单词边界','\\b','匹配 ASCII 单词字符与非单词字符之间的位置。','\\bcat\\b','cat catalog'],
 ['可选量词','?','前一项出现零或一次。','colou?r','color colour'],['重复量词','* / +','前一项出现零次以上 / 一次以上。','ab+','ab abb a'],['限定次数','{n,m}','前一项至少 n 次、至多 m 次。','\\d{2,4}','1 12 1234'],['懒惰匹配','*? / +?','尽可能短地匹配；默认量词是贪婪的。','<.*?>','<a>text</a>'],
 ['捕获组','(表达式)','括号捕获匹配内容；结果 groups 包含各组，可用 $1 替换。','(hello) (world)','hello world'],['命名捕获组','(?<name>表达式)','按名称捕获，替换可用 $<name>。','(?<name>[A-Za-z]+)=(?<value>\\d+)','age=42'],['非捕获组','(?:表达式)','用于组合和量词，不占用捕获组编号。','(?:ab)+','abab'],
 ['分支选择','a|b','匹配左侧或右侧表达式，顺序影响优先级。','cat|dog','cat and dog'],['反向引用','\\1','匹配第一个捕获组捕获的相同内容。','(\\w+) \\1','hello hello'],
 ['正向先行断言','(?=表达式)','要求后面满足条件，断言不消耗字符。','\\d+(?=px)','12px 20em'],['负向先行断言','(?!表达式)','要求后面不满足条件。','foo(?!bar)','foobar foo!'],['后行断言','(?<=表达式) / (?<!表达式)','检查前方字符，现代 JavaScript 支持。','(?<=USD )\\d+','USD 42'],
 ['转义元字符','\\. \\* \\?','使用反斜线匹配元字符本身。','a\\.b','a.b axb'],['匹配标志','g i m s u','全局、忽略大小写、多行、点跨行、Unicode；本站正则测试器使用 JavaScript。','hello','Hello hello']
].map(([topic,syntax,description,pattern,sample])=>({topic,syntax,description,pattern,sample,flags:topic==='Unicode 属性'?'gu':topic==='匹配标志'?'gi':'g'}));
export const searchRows=(rows,query)=>{const q=query.trim().toLowerCase();return rows.filter(row=>Object.values(row).some(v=>String(v).toLowerCase().includes(q)));};
