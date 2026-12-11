# MDTools 第 4 批交付报告

日期：2026-12-11。工作分支：`mdtools-75-batch1`；基线：`main@683a005`。范围为清单 53–67，共 15 项。全部改动留在工作区，未尝试提交、推送或部署；未修改 `MDTools-75.md`、前三批报告、前三批专属模块或第 5 批内容。没有新增依赖。

## 共享实现与入口

- `packages/core/src/batch4-catalog.js`：15 个中文目录入口、英文检索词、SDK ID、参数 schema 与默认值。`catalog.js` 并入既有目录，沿用全站搜索、导航、收藏和最近使用。
- `packages/core/src/quick.js`：只添加本批 ID 的按需加载分支；`batch4.js` 实现文本、数值和导出逻辑。`math-evaluator.js` 为限定数学语法的本地递归下降求值器，无 `eval`、`Function` 或新增库。
- `packages/core/src/index.ts`：登记参数与 SDK ID；设备类目录声明仅支持 browser，Node 返回明确的 `BROWSER_REQUIRED`。Lorem 经既有 `recipes.run` 调用原生 `Generate Lorem Ipsum` 后整理结构。没有改动 Node 配方按需加载路径，也没有改动 `recipe-engine.mjs`、`recipe-runner.mjs` 或 vendored 源码。
- `apps/web/app.js`、`apps/web/batch4-panels.js`：在原快捷表单、编辑器和输出区中接入本批参数、预览和交互。文本工具仍经既有快捷 Worker / SDK；浏览器交互在当前页面读取真实事件与设备信息。沿用复制和 Blob 下载。
- `packages/core/src/browser-tools.js`：设备字段、键盘事件快照和秒表状态。秒表使用 `performance.now()` 的时间差计算，绘制频率与计时独立；离开工具或切换标签页后继续计时，暂停区间不计入。
- `apps/web/style.css`：仅增加本批交互区、SVG 和多行结果样式，参数栏沿用上一批布局。
- `tests/batch4.test.mjs`、`scripts/test-batch4-browser.mjs`、`package.json`：新增本批单元测试和 `test:batch4`，沿用 `/MornDream-Tools/` 项目子路径构建产物验收。

## 逐项实现与代表性验收

以下 15 项均从全站搜索打开后验收。参数型工具同时核对非法输入，正常结果经实际复制按钮取得。交互工具均在 1440px 桌面与 390px 手机视口检查；另外逐一检查所有 15 个工具的手机参数面板无页面横向溢出。

| 项目 | 实现位置与关键改动 | 代表性验收结果 |
|---|---|---|
| [x] 53 ULID 生成 | `batch4.js / generateUlids`；48 位毫秒时间 + 安全随机源的 80 位随机数，Crockford Base32、批量输出。SDK `crypto.ulid`。 | **通过**。浏览器批量 20 个、单元批量 100 个均为 26 位标准字母表且无重复；1735689600000 与下一毫秒的标识可排序，单元独立解码时间字段；负时间戳、越界时间戳与数量 0 报错。 |
| [x] 54 罗马数字转换 | `batch4.js / roman`；1–3999 整数与标准罗马数字双向转换，解码接受大小写。SDK `number.roman`。 | **通过**。1994 ↔ MCMXCIV；IC 等非法形式报错；单元另验 1–3999 全范围往返，IIII、VX、MMMM、空值与非整数被拒绝。 |
| [x] 55 邮箱规范化 | `batch4.js / normalizeEmail`；逐行处理已支持服务商的点、加号或减号别名；未知域名只规范域名大小写。SDK `text.email-normalize`。 | **通过**。Alice.Example+news@googlemail.com → aliceexample@gmail.com；Outlook 保留点、删除 +tag；Yahoo 删除 -news；User.Name+tag@Example.org 保留本地部分为 User.Name+tag@example.org；双 @ 报错。 |
| [x] 56 HTML Meta 标签生成 | `batch4.js / metaTags`；页面标题、摘要、作者、关键词、robots、canonical、OG 类型/站名/图片及 Twitter 卡片模板，转义属性和标题。SDK `dev.meta-tags`。 | **通过**。标题 A "B" <C> 与摘要 x & "y" 的源码正确转义，复制后用 DOMParser 反读 OG 标题与原输入相同；页面、OG、社交卡片字段齐全；非法页面 URL 报错。 |
| [x] 57 设备信息查看 | `browser-tools.js / deviceInformation`、`batch4-panels.js / browserPanel`；真实屏幕/视口、像素比、语言、时区、平台、UA、CPU、内存、触摸及网络字段。SDK `browser.device-info`。 | **通过**。1440/390px 均显示对应视口、屏幕、语言、时区且可滚动读取；当前 Chromium 提供所有查询字段，测试额外模拟未提供 deviceMemory，确认显示“不可用（浏览器未提供）”，随后恢复真实字段；无溢出。 |
| [x] 58 键盘事件信息 | `browser-tools.js / keyInformation`、`batch4-panels.js / createBrowserTools`；局部捕获区监听 keydown/keyup，展示 key/code/location、Ctrl/Alt/Shift/Meta、repeat 和组合输入状态；按钮重新聚焦。SDK 目录 `browser.key-event`。 | **通过**。1440/390px 均捕获 a / KeyA；Control+Shift+A 的 KeyA、Ctrl 与 Shift 状态正确；重新获取焦点后可继续输入；捕获区内组合键不触发全站快捷键。 |
| [x] 59 SVG 占位图 | `batch4.js / svgPlaceholder`、`batch4-panels.js / batch4Output`；尺寸、背景/文字颜色、字号、文字转义，图片预览与 SVG 下载。SDK `image.svg-placeholder`。 | **通过**。321×123、指定色值预览加载成功；下载字节与复制结果一致，重新按 XML 解析无错误，Hello <世界> & "SVG" 文本完整还原；尺寸 0 和非法颜色报错。 |
| [x] 60 数学表达式计算 | `math-evaluator.js / evaluateMath`；优先级、括号、右结合幂、数学常量和固定函数列表。SDK `number.math`。 | **通过**。2+3*4 = 14；(2+3)*sqrt(16)+sin(pi/2) = 21；2^3^2 = 512；单元另验 -2^2、2^-2、科学计数法、多参数函数；不完整语法、除零、非实数、未知函数/代码输入报错。 |
| [x] 61 百分比计算 | `batch4.js / percentage`；部分、占比、变化、增加和减少五模式，结果含公式与单位。SDK `number.percentage`。 | **通过**。50→60 为 20%；200 的 25% 为 50；50 占 200 为 25%；零变化基数明确报错，单元覆盖全部五模式。 |
| [x] 62 预计完成时间 | `batch4.js / eta`；总量、每段处理量、每段时长、单位和开始时间，输出耗时及 ISO 起止时间；默认开始时间取当前时刻。SDK `time.eta`。 | **通过**。500 个任务每 3 分钟处理 5 个为 18000 秒 / 5 小时；固定从 2025-01-01T00:00:00Z 开始，结束为 05:00Z；处理数量 0、非法开始时间报错。 |
| [x] 63 温度单位转换 | `batch4.js / temperature`；摄氏、华氏、开尔文、兰氏及列氏转换，检查有限数与绝对零度。SDK `number.temperature`。 | **通过**。0 °C / 32 °F / 273.15 K 三向输入都返回相同温度；单元另覆盖 °R / °Re；-1 K 和空值报错。 |
| [x] 64 秒表 | `browser-tools.js / createChronometer`、`batch4-panels.js / createBrowserTools`；开始、暂停、继续、重置、实时显示和实时可复制结果。SDK 目录 `browser.chronometer`。 | **通过**。1440/390px 均可开始、暂停，暂停等待后耗时完全不变；继续后切换到另一标签页再返回，计入期间运行时长；重置清零且状态恢复未开始。单元注入时钟，确定性核对暂停 8 秒被排除、连续运行与重置。 |
| [x] 65 基准结果对比 | `batch4.js / benchmark`；每行命名测量组，在线算法计算均值和总体方差，同时展示样本数、标准差、最小/最大值；Markdown 复制与下载。SDK `number.benchmark`。 | **通过**。A=[1,2,3] 均值 2、总体方差 2/3；B=[2,4,6] 均值 4、总体方差 8/3；Markdown 带 ms 与 ms²，复制/下载完全一致；非数字、空样本报错。 |
| [x] 66 数字缩略词 | `batch4.js / numeronym`；按 Unicode 字符保留首尾，中部字符数替换；支持逐行及短串边界。SDK `text.numeronym`。 | **通过**。internationalization → i18n；保留区重叠的 abc 不改；单元另验中文/emoji 与首尾保留 0；负首部长度被 schema 拒绝。 |
| [x] 67 Lorem Ipsum 生成 | `index.ts` 原生 `Generate Lorem Ipsum / Words` + `batch4.js / formatLorem`；重新组织精确段落、句数、每句词数，起始语切换和 HTML `<p>` 输出。SDK `text.lorem`。 | **通过**。2 段 × 每段 3 句 × 每句 7 词，起始语正确；纯文本/HTML 切换，HTML 重新解析为 2 个 p 元素；关闭起始语后使用原生后续随机词；段落数 0、总词数超过 100000 被拒绝。 |

## 构建与测试

| 命令 | 最终结果 |
|---|---|
| `npm run build` | **通过**。完整站点、ChefWorker、图片资源、SDK、506 项 Node 原生操作路径表和静态目录成功生成；Vite 最终构建 23.50 秒，只有既有大 chunk 提示。 |
| `npm run typecheck` | **通过**，退出码 0。 |
| `npm test` | **通过**，108/108，0 失败、0 跳过；包含本批新增 15 个测试及原有全部测试。 |
| `npm run test:batch4` | **通过**，15 项代表性验收，1440/390px 三项交互与全部工具手机布局；0 pageerror、0 缺失资源，外部网络请求为零。 |
| `npm run test:batch1` | **通过**，13 项 + 布局共 14 条记录，包含复制、原生配方、文件往返、API 认证面板与 390/768/1440px 检查。 |
| `npm run test:batch2` | **通过**，24 条记录，包含 22 项、快捷转配方和三档布局。 |
| `npm run test:batch3` | **通过**，18 条记录，包含 17 项、API 响应跳转、二维码重新解码与三档布局。 |
| `npm run test:images` | **通过**，原有 28 个场景，包含 30 个工作区/视口布局组合。 |
| `git diff --check` | **通过**。 |

浏览器使用既有工作区缓存：

```sh
export PLAYWRIGHT_BROWSERS_PATH=/home/hatch/workspace/MornDream-Tools/artifacts/browser-cache
export CHROMIUM_PATH=/home/hatch/workspace/MornDream-Tools/artifacts/browser-cache/chromium_headless_shell-1194/chrome-linux/headless_shell
npm run test:batch4
npm run test:batch1
npm run test:batch2
npm run test:batch3
npm run test:images
```

详细记录在 `artifacts/batch4/browser-results.json`、前三批原记录目录及 `artifacts/images/browser-results.json`；本批另留桌面/手机三项交互截图。最终构建、全量单元、类型检查与回归日志分别为 `artifacts/batch4-build.log`、`batch4-unit.log`、`batch4-typecheck.log`、`batch4-regressionN.log`、`batch4-images.log`、`batch4-browser.log`。首轮第 1 批回归进程曾收到退出码 143；重新完整运行已通过，没有修改原脚本或放宽标准。

## 边界与遗留

- 未新增 npm 依赖；ULID 和数学语法均为少量本地代码，随机源为 `crypto.getRandomValues`。没有修改现有原生 Worker 的加载方式。
- 罗马数字使用标准 1–3999 范围；ULID 同毫秒内为独立随机值，不承诺同毫秒内按生成顺序单调递增。
- 邮箱处理按明确列出的服务商规则：Gmail/Googlemail 删除点和 +tag 并合并域名；Outlook/Hotmail/Live/MSN、iCloud/Me/Mac、Fastmail、Proton 删除 +tag 且保留点；Yahoo/Ymail/Rocketmail 删除 -tag。未知域名保留整个本地部分，不探测自定义域名的托管服务商；此工具不验证邮箱是否真实存在。
- 数学工具采用 JavaScript 浮点数；三角函数用弧度，`log` 为自然对数，支持 `log10`/`log2`。不支持变量赋值、自定义函数或任意代码。
- ETA 按持续、恒定处理速度计算，无时区标记的开始时间采用浏览器本地时区，结果以 ISO UTC 展示。没有加入工作日历或暂停排期。
- Benchmark 比较用户已有测量值，不执行用户代码；方差为总体方差，分母是样本数 N，方差单位为输入单位的平方。
- 设备字段取决于浏览器开放能力；键盘与秒表须在页面交互，Node SDK 明确提示需要浏览器。桌面/手机验收使用 Chromium 视口模拟，未将其声称为实体手机或全部浏览器兼容性认证。
- Lorem 的“每句字数”按拉丁词数计算；不足五词时起始语按总词数截取。最多 100000 词，输出为源码，页面不执行 HTML。
- 无功能阻塞遗留。构建缓存、截图和验收记录位于忽略的 `artifacts/`，不作为源码交付。
