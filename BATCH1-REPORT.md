# MDTools 第 1 批交付报告

日期：2026-12-11。基线：`683a005`；交付分支：`mdtools-75-batch1`。

仅处理清单 01–13；未修改 `MDTools-75.md`，未开发第 2–5 批，未增加依赖，未推送或部署。

## 共享实现

- `packages/core/src/catalog.js`：补齐本批中文入口、英文名称、检索说明；日期工具沿用原 `timestamp` 入口。`apps/web/app.js` 直接引用此目录，移除重复目录，沿用分类、收藏、最近使用、全站搜索和复制按钮。
- `packages/core/src/index.ts`：登记 SDK ID、默认参数和参数 schema。配方工具转入现有 `recipes.run`，直接文本工具继续使用原快捷 Worker。`packages/core/src/recipes.ts` 的 `buildQuickRecipe` 同时供快捷执行与“添加到配方”使用。
- `apps/web/engine.ts`、`packages/adapters/src/recipe-runner.mjs`：将 CyberChef 未完成步骤的输入错误转换为失败结果（保留断点语义），避免非法 YAML 被当成成功；浏览器补齐原生 byteArray 输出，保留二进制字节。
- `packages/sdk/src/index.ts`、`packages/sdk/src/index.d.ts`：导出共享配方映射。旧工具 ID 和 `time.convert` 的 `unit` 参数保持可用。
- `apps/web/app.js`：快捷工具重跑或离开时终止前一 Worker，避免过期计算回写。新表单沿用中文界面和现有编辑器。

## 逐项实现与验收

以下各项均在构建产物上，经全站搜索打开对应工具后验收；测试站点挂在 `/MornDream-Tools/`，不是根路径。01 的完整链路先单独通过，再接入另外七个配方入口。

| 项目 | 实现位置与关键改动 | 验收结果 |
|---|---|---|
| [x] 01 YAML 转 JSON | `catalog.js` 的 `yamljson`；`recipes.ts` 映射 `YAML to JSON` → `JSON Beautify`；`app.js` 提供嵌套列表示例、统一复制和错误状态。SDK：`yaml.to-json`。 | **通过**。`items` 中 Alice 的 `[dev, tools]` 和 Bob 嵌套列表转出可解析；剪贴板与结果相同；`a:\n  b: 1\n c: 2` 非法缩进显示失败，结果清空。 |
| [x] 02 JSON 转 YAML | `catalog.js` 的 `jsonyaml`；`recipes.ts` 复用 `JSON to YAML`，执行前沿用 JSON 解析检查。SDK：`json.to-yaml`。 | **通过**。`{"items":[1,true,null,{"name":"Alice"}]}` 转 YAML 再从搜索打开 01 转回，深度比较类型和值一致；`{bad` 明确报错。 |
| [x] 03 HTML 实体编解码 | `catalog.js` 的 `htmlentity`；`recipes.ts` 映射 `To HTML Entity` / `From HTML Entity`，默认命名实体；`app.js` 方向选择。SDK：`encoding.html-entities`。 | **通过**。`<p>A & B</p>` 编码包含 `&lt;`、`&amp;`，解码恢复原文；非法方向参数 `invalid` 通过 SDK 调用被 schema 拒绝。 |
| [x] 04 文本与二进制互转 | `catalog.js` 的 `binary`；`recipes.ts` 复用 `To Binary` / `From Binary`，默认每组 8 位，解码前检查分组并用原生替换合并空白；`app.js` 方向表单。SDK：`encoding.binary`。 | **通过**。`ABC` → `01000001 01000010 01000011` → `ABC`；`01000001 010` 提示 8 位分组错误；另有中文及 emoji 往返测试。“添加到配方”执行结果一致。 |
| [x] 05 User-Agent 解析 | `catalog.js` 的 `useragent`；`recipes.ts` 使用 `Parse User Agent`；`index.ts` 翻译字段名和未知值，保留真实产品名。SDK：`user-agent.parse`。 | **通过**。固定 Chrome/131、Windows NT 10.0、x64 样例显示 Chrome 131 / Windows；`unrecognized-agent` 显示“未知（未识别）”；Node 补验 iOS 名称未被字段翻译误改。 |
| [x] 06 bcrypt 生成与比对 | `catalog.js` 的 `bcrypt`；`index.ts` 声明生成/比对模式、默认轮数 10 和 4–31 整数范围；`recipes.ts` 复用 `Bcrypt` / `Bcrypt compare`；`app.js` 提供轮数和哈希输入，中文校验结果。SDK：`crypto.bcrypt`。 | **通过**。轮数 4 的 `MDTools-test` 哈希可校验；`MDTools-tesu` 不匹配；轮数 0 与非法哈希均有错误提示。 |
| [x] 07 随机端口生成 | `catalog.js` 的 `randomport`；`recipes.ts` 固定 `Pseudo-Random Integer Generator` 参数为 1 个、1024–65535、Decimal；`app.js` 提供“生成端口”。SDK：`network.random-port`。 | **通过**。浏览器连续 5 次结果均为范围内十进制整数；复制内容与结果相同。上下限为固定值，无可填参数。 |
| [x] 08 北约拼读字母表 | `catalog.js` 的 `nato` 增加中文及 NATO/Phonetic 检索；`recipes.ts` 使用 `Convert to NATO alphabet`。SDK：`text.nato`。 | **通过**。从中文全站搜索打开，`ABC` 输出 `Alfa Bravo Charlie`，与原生操作一致。 |
| [x] 09 JSON 查看器 | `quick.js` 的 `jsonview` 复用 JSON 解析/格式化；`apps/web/quick-panels.js` 的 `jsonTree` 用 `details` 展示节点类型；`app.js` 补全部展开/折叠；`style.css` 沿用主题变量。SDK：`json.view`。 | **通过**。对象、数组可逐层展开和整体折叠；`null` 显示 null 类型，`"null"` 显示 string 类型；非法 JSON 报错。 |
| [x] 10 JSON 结构化差异 | `quick.js` 的 `jsonDiff` 按对象键和数组索引递归比较，输出转义后的 JSON Pointer 路径；`app.js` 在原对比编辑器中提供双输入；`quick-panels.js` 的 `diffTable` 显示原值、新值、增删改，复制导出仍是 JSON。SDK：`json.diff`。 | **通过**。`{"b":2,"a":1}` 对 `{"a":1,"b":2}` 显示结构相同；`items:[1,2]` 对 `[1,3]` 定位 `/items/1`；复制结构正确；非法右侧 JSON 报错。另测含 `/` 的键及根节点变化；路径编码同时处理 `~`。 |
| [x] 11 通用文件 Base64 转换 | `app.js` 处理任意文件选择、原始字节、Data URL 文本、下载文件名；`index.ts` 为此入口接受 bytes 输入/输出；`recipes.ts` 复用 `To Base64` / `From Base64`；`engine.ts` 修正 byteArray 输出。SDK：`encoding.base64-file`。 | **通过**。上传 `bytes.bin`（0–255 全字节，包含零字节），编码等于标准 Base64；反向粘贴 Data URL 后下载同名文件，逐字节相等；非法 Base64 报错。 |
| [x] 12 日期时间转换 | `quick.js` 的 `convertTime` 扩展 `time.convert`；`index.ts` 声明格式和展示时区；`app.js` 提供自动、JS 本地日期、ISO 8601/9075、RFC 3339/7231、秒/毫秒、UTC、Mongo ObjectID、Excel 格式选择及“当前时间”。 | **通过**。`1735689600` 秒、`1735689600000` 毫秒、`2025-01-01T00:00:00Z` 都输出同一 UTC；`Asia/Shanghai` 为 `2025-01-01 08:00:00`、`+08:00`；非法数字格式、时区、2 月 30 日被拒绝；Node 另验 Excel 45658 与 Mongo ObjectID 对应同一时刻。 |
| [x] 13 Basic Auth 生成 | `quick.js` 抽取 `basicAuth`；`packages/adapters/src/http.js` 共用该编码；`app.js` 独立用户名、密码、复制和“用于 API 认证”；`apps/web/api.js` 的 `setBasicAuth` 填入当前 Auth 面板。SDK：`http.basic-auth`。 | **通过**。`alice/test` → `Basic YWxpY2U6dGVzdA==`；剪贴板反解 `alice:test`；API 面板收到 basic / alice / test；用户名含冒号明确报错；Node 另验中文凭据与密码内冒号。 |

## 构建与测试结果

- **通过** `npm run build`：完整 CyberChef 站点、独立 ChefWorker、图片资源、SDK、Vite 站点和静态目录均构建成功。首次构建需要安装锁定依赖并生成原生操作配置，后续复用该产物。Vite 有现有大 chunk 提示，无构建失败。
- **通过** `npm run typecheck`。
- **通过** `npm test`：62 / 62，0 失败、0 跳过；包含原有 core、API、MCP、图片、安全测试与新增 `tests/batch1.test.mjs` 的 9 项共享逻辑/原生配方回归。
- **通过** `npm run test:batch1`：13 项全站搜索及代表样例、复制、文件下载、非法输入、快捷转配方；390 / 768 / 1440px 无页面横向溢出，浏览器无 pageerror。脚本：`scripts/test-batch1-browser.mjs`。
- **通过** `npm run test:images`：现有 28 个浏览器场景，含 30 个工作区/视口组合布局检查。
- **通过** `git diff --check`。

浏览器命令在本环境指定 Playwright 缓存/可执行文件：

```sh
PLAYWRIGHT_BROWSERS_PATH=/tmp/mdtools-browsers npm run test:batch1
CHROMIUM_PATH=/tmp/mdtools-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell npm run test:images
```

实际运行结果留在忽略目录 `artifacts/batch1/browser-results.json` 与 `artifacts/images/browser-results.json`；不提交依赖、构建产物或浏览器缓存。未添加运行时或测试依赖。

## 遗留问题与边界

功能验收无未通过项目。提交到当前仓库受环境权限阻塞：`.git` 被明确挂载为只读，`git add` 创建 `.git/index.lock` 返回 `Read-only file system`。未更改该权限。

已准备可写交付副本中的 `mdtools-75-batch1` 同名分支提交，并导出 `artifacts/batch1/mdtools-75-batch1.bundle` 与 `artifacts/batch1/mdtools-75-batch1.patch`。原工作区代码完整保留，但原仓库分支指针尚未更新；需在 `.git` 可写的环境完成导入。

- 日期工具无时区的输入按浏览器本地时区解析；“展示时区”用于展示同一时刻。自动识别数字时仍可能有秒/毫秒歧义，可显式选择；旧 SDK `unit` 参数继续生效。Mongo ObjectID 结果只派生时间字段，其余字节置零；Excel 沿用上游 25569 基准换算。
- bcrypt 高轮数沿用现有 Worker 超时策略；默认 10，验收使用 4 验证真实生成/比对。
- JSON 查看与结构化差异沿用 JavaScript JSON 数字语义；数组按索引定位，不做元素移动推断。
- 图片回归默认未启用可选的 `IMAGE_AI_TEST=1` 背景模型下载/推理；本批没有修改该能力。
