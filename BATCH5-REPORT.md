# MDTools 第 5 批交付报告

日期：2026-12-11。工作分支：`mdtools-75-batch1`；项目基线：`main@683a005`。本批仅开发 68–75，共 8 项；前四批实现及验收脚本保留。未修改外部 `MDTools-75.md`，未尝试提交、推送或部署，源码留在工作区。

## 共享入口与实现

- `packages/core/src/batch5-catalog.js`：8 项中文目录、SDK ID、默认值、参数 schema；`catalog.js` 追加目录，沿用分类、全站搜索、收藏及最近使用。
- `packages/core/src/quick.js`：在原快捷执行器按 ID 动态导入 `batch5.js`；继续使用现有浏览器 / Node Worker。`index.ts` 登记 SDK ID / 参数，PDF 要求 bytes 文件输入；摄像头及可视化编辑器在 SDK 返回明确的页面交互提示。没有改动原生操作按需加载路径。
- `apps/web/app.js`：接入本批参数表单、文件 / 媒体面板与输出，复用既有复制、文件选择、下载及状态栏。`apps/web/batch5-panels.js` 独立实现富文本、摄像头、PDF 文件选择和 Emoji 按钮；`style.css` 追加本批样式，沿用主题变量。
- `tests/batch5.test.mjs`：9 组单元测试；`scripts/test-batch5-browser.mjs`：8 项全站搜索、样例、错误、复制、文件重新读取、摄像头与布局验收；`package.json` 新增 `test:batch5`。

## 依赖、数据、体积与兼容

实现前已说明新增依赖的必要性，随后固定版本：`@scure/bip39@2.5.0`（MIT；包含成熟 BIP39 校验 / 熵映射），`figlet@1.13.0`（MIT；字符画字体渲染），`libphonenumber-js@1.13.18`（MIT；完整地区号码规则），`ibantools@4.5.4`（采用双许可中的 MIT；国家长度、BBAN 与字段偏移）。BIP39 引入的 `@noble/hashes` 由原 2.4.0 解析到 2.5.0；全量测试覆盖既有功能。FIGlet 安装附带的 commander 仅为 CLI 依赖，不进入浏览器。

许可副本保存在 `licenses/batch5/`，包括 Unicode、FIGlet、解析库、传递依赖及公开测试向量许可；`NOTICE` 已登记。PDF 使用已锁定的 `pdf-lib`、`pkijs`、`asn1js`；证书信息复用既有 `executeSecurity('security.certificate')`。不新增 PDF、CMS 或富文本编辑器依赖。

静态数据随站分发，运行时没有外部查询：

| 数据 | 版本、来源与更新 | 构建体积（约） |
|---|---|---|
| BIP39 词表 | scure 2.5.0 的 BIP-0039 英语 / 简中 / 繁中各 2048 词；更新锁定版本并重跑公开向量 | 英语 13.2 KB / gzip 6.4 KB；中文各 8.3 KB / gzip 5.4 KB；各表按需加载 |
| Emoji | Unicode 17.0.0 fully-qualified，CLDR 48.0.0 中文名称 / 关键词，共 3944 条；固定 URL、原始 SHA256 见 `data/batch5/sources.json` | 独立分块 776.6 KB / gzip 93.9 KB |
| ASCII 字体 | FIGlet 1.13.0 的 Standard / Small / Slant，保留原字体作者及许可头 | 分别 30.0 / 13.3 / 16.6 KB；gzip 5.7 / 3.3 / 3.7 KB；**每份独立按需加载** |
| 电话元数据 | libphonenumber-js 1.13.18 完整 max 数据；升级依赖后核对地区样例 | max 入口 192.0 KB / gzip 49.5 KB |
| IBAN 国家 / 字段规则 | ibantools 4.5.4 countrySpecs；升级后核对 SWIFT Registry 与国家样例 | 19.7 KB / gzip 4.1 KB |

`packages/core/src/data/batch5/README.md` 记录详细来源、许可、更新方式、浏览器要求与边界；`sources.json` 另记录所用 npm 词表、电话元数据和 IBAN 实现的字节数 / SHA256。Emoji 与字体更新命令为 `python3 scripts/update-batch5-data.py`。源码中的约 760 KiB Emoji 表与其他数据均延迟导入；浏览器验收明确断言首屏没有字体请求，选择 Standard 时不请求 Small / Slant。Vite 对主线程和快捷 Worker 分别产出所需分块，不能把磁盘文件总和当作一次请求大小。

依赖适用于现代浏览器；媒体与 PDF Web Crypto 需要 HTTPS 或 localhost。摄像头检测 getUserMedia / MediaRecorder，通过 isTypeSupported 选择 WebM（VP9 / VP8）或 MP4，等待预览就绪后开放录制。富文本使用原生 contenteditable / execCommand（接口已弃用但现代主流浏览器仍支持），编辑器与预览分别置于 sandbox iframe，并设置 CSP；本批没有宣称完成所有浏览器或实体手机兼容性认证。

## 逐项实现与验收

以下 8 项均在构建产物的 `/MornDream-Tools/` 项目子路径下，**从全站搜索打开工具**。正常结果使用真实复制按钮；ASCII 和录像导出实际读取下载字节。

| 项目 | 实现位置与关键改动 | 代表性验收结果 |
|---|---|---|
| [x] 68 BIP39 助记词 | `batch5.js / bip39`：复用 scure 熵 / 助记词双向转换、校验和、安全随机及种子派生；英 / 简中 / 繁中词表动态导入，支持 128/160/192/224/256 位。SDK `crypto.bip39`。 | **通过**。单元核对 python-mnemonic v0.21 全部 24 组公开英语向量，熵、助记词、TREZOR 口令种子逐字相同；浏览器零熵得到 11 个 abandon + about，种子以 c55257c360c07c72 开始，反向恢复原熵；简中词表可用。另测两种中文词表的五种随机位数与口令 NFKD；非法熵、错误校验和和非法参数被拒绝。 |
| [x] 69 PDF 签名检查 | `pdf-signature.js / checkPdfSignatures`：pdf-lib 解析签名字典，检查 ByteRange、Contents 排除孔洞、CMS 容器与各签名者的摘要 / 签名；展示当前文件覆盖及追加字节，复用证书解析。`batch5-panels.js` 接文件选择。SDK `file.pdf-signature`。 | **通过**。人工测试 PDF 分别显示未签名、签名完整、已签名字节改动失败、签名后追加 30 字节时原签名通过但不覆盖当前文件。证书 CN 为 MDTools TEST ONLY，自签名完整性与“证书信任未评估”分列。非法 PDF / ByteRange 报错。使用专门生成的测试自签名证书，未使用真实证书或私钥。 |
| [x] 70 HTML 可视化编辑器 | `batch5-panels.js / sanitizeHtml、createBatch5Panels`：富文本、加粗 / 斜体、两种列表、链接、粘贴、源码同步和受限预览；复用既有输入 / 输出及复制。SDK 目录 `browser.html-editor`。 | **通过**。列表按钮生成 ul / li；所选文字可插入链接，源码同步；带 strong 的粘贴同步到源码。源码回填富文本与预览，脚本、事件、javascript 链接和嵌入资源不进入展示文档，预览 sandbox 不开放脚本，测试脚本未执行。非法链接明确提示。 |
| [x] 71 摄像头录像 | `batch5-panels.js / createBatch5Panels`：显式授权、可选麦克风、预览就绪、录制状态、停止释放设备、回放、按 MIME 下载；离开工具、pagehide 和 dispose 清理设备及 Blob URL。空录制明确提示且不开放下载。SDK 目录 `browser.camera-recorder`。 | **无头可测范围通过，真机待核对**。注入 NotAllowedError 验证拒绝提示及重试；随后恢复原 getUserMedia，以 Chromium 自带模拟摄像头授权，使用真实 MediaStream / MediaRecorder 录制，下载非空文件，核对 WebM EBML 头 1a45dfa3 并在 video 中重新播放。停止和离开工具时全部轨道 readyState 均为 ended。真实硬件授权框、硬件灯、声音、实体设备回放未在本环境验收。 |
| [x] 72 Emoji 选择器 | `data/batch5/emoji.json`、`batch5.js` 查询与 `batch5-panels.js / batch5Output`：Unicode 完整序列、CLDR 中文名 / 关键词、英文检索、结果按钮复制。SDK `text.emoji`。 | **通过**。“笑”命中 😀；👨‍👩‍👧‍👦 家庭 ZWJ 与 👍🏽 肤色组合按钮复制完整字符串；单元覆盖 🇨🇳、3944 条目数和无匹配结果。请求均为站内静态数据。 |
| [x] 73 ASCII 艺术字 | `batch5.js / asciiArt`：FIGlet 渲染，三个字体加载器分别动态导入 `data/batch5/font-*.js`；输出使用保留空白的代码区及原复制 / 下载。SDK `text.ascii-art`。 | **通过**。ABC 更换 Standard / Small 输出明显不同，浏览器结果与 Node FIGlet 相同；剪贴板和下载文件逐字一致，保留前导空格及换行。首屏无字体请求，选用一份时不请求其他字体；非 ASCII 文本及非法字体明确失败。 |
| [x] 74 电话号码解析与格式化 | `batch5.js / phone`：复用 max 元数据，默认地区、严格整串解析、有效性、类型、分机、国际 / 本地 / E.164 / RFC3966 输出。SDK `text.phone`。 | **通过**。CN 的 13800138000 → +86 138 0013 8000 / 138 0013 8000 / +8613800138000；US 的 (213) 373-4253 → +1 213 373 4253 / 原本地格式。单元另验 GB / DE / IN / +800 非地理号码与分机；123、无效中国前缀、额外说明文本、ZZ 地区均报错。 |
| [x] 75 IBAN 校验与解析 | `batch5.js / iban、ibanRemainder`：复用国家长度、BBAN 与字段提取，逐位 MOD97，格式规范化 / 分组展示；规则未提供字段明确标示。SDK `text.iban`。 | **通过**。DE89 3704 0044 0532 0130 00 有效，长度 22，银行 37040044、账户 0532013000；末位改为 1 后 MOD97 失败，额外一位长度失败。单元同时核对 GB / FR / NL / SA 有效样例与变更；未知国家和非法输入提示。 |

PDF 测试样本位于 `tests/fixtures/batch5/`。`scripts/create-batch5-pdf-fixtures.mjs` 可重新生成：仅生成临时 RSA 测试密钥和自签名证书，不写出私钥。测试向量的来源 URL 与许可均保留。

## 构建与测试

以下命令均已实际通过；最后一轮完整浏览器回归使用同一份最终构建产物，没有修改前四批或图片验收脚本，没有跳过错误用例或降低验收断言。

| 命令 | 结果 |
|---|---|
| `npm run build` | **通过**。SDK、Vite 站点、快捷 Worker、原生 ChefWorker、静态目录和许可成功生成；只有既有大 chunk 提示。 |
| `npm run typecheck` | **通过**，退出码 0。 |
| `npm test` | **通过**，117/117，0 失败、0 跳过；含本批新增 9 组测试。 |
| `npm run test:batch5` | **通过**，8 项全站搜索及代表性验收，390 / 768 / 1440px 无页面横向溢出；富文本预览可在面板内滚动到达；0 pageerror、0 缺失资源、0 外部运行时请求。 |
| `npm run test:batch1` | **通过**，原有 14 条记录，含文件逐字节往返、复制、原生配方及布局。 |
| `npm run test:batch2` | **通过**，原有 24 条记录，含 22 项工具、快捷转配方与布局。 |
| `npm run test:batch3` | **通过**，原有 18 条记录，含二维码下载独立解码、API 状态码跳转和静态查询。 |
| `npm run test:batch4` | **通过**，原有 15 项，含桌面 / 手机视口交互及全部参数面板布局。 |
| `npm run test:images` | **通过**，原有 28 个场景，含 30 个工作区 / 视口组合；采用既有默认测试配置。 |
| `git diff --check` | **通过**。 |

Node SDK 构建产物另实际调用 `crypto.bip39`、`text.phone`、`text.ascii-art`、`text.iban` 及 `file.pdf-signature`，全部成功，测试 PDF 签名返回通过。

浏览器使用既有工作区缓存：

```sh
export CHROMIUM_PATH=/home/hatch/workspace/MornDream-Tools/artifacts/browser-cache/chromium_headless_shell-1194/chrome-linux/headless_shell
npm run test:batch5
npm run test:batch1
npm run test:batch2
npm run test:batch3
npm run test:batch4
npm run test:images
```

详细记录：`artifacts/batch5/browser-results.json`；本批录像 `camera-recording.webm`、富文本 / 摄像头截图及三档布局截图也在该目录。前四批和图片仍输出到各自原 `artifacts/batchN/`、`artifacts/images/`。

命令日志位于 `artifacts/batch5-build.log`、`batch5-typecheck.log`、`batch5-unit.log`、`batch5-browser.log`、`batch5-regression1.log` 至 `batch5-regression4.log`、`batch5-images.log`。开发中修正过 PDF 异步选文件验收等待条件及媒体首帧等待，最终脚本仍实际检查下载字节和回放，不以模拟返回值代替录像验证。

## 遗留与边界

- 摄像头 **真实硬件完整验收未完成**：本环境没有实体摄像头。无头浏览器使用 `--use-fake-device-for-media-stream` 与 `--use-fake-ui-for-media-stream`；此 headless shell 在未启用模拟授权时返回 NotSupportedError，因此权限拒绝分支通过注入一次 NotAllowedError 测试，重试成功路径恢复原浏览器 getUserMedia，未伪造 MediaRecorder 或下载文件。真机仍需核对授权弹窗 / 拒绝后在站点设置恢复、硬件灯、音视频同步、停止释放、Safari / Firefox 的可选容器以及下载回放。
- PDF 仅支持 Hex Contents + 四整数 ByteRange 的 CMS 分离式签名（adbe.pkcs7.detached / ETSI.CAdES.detached）。完整性不等同于证书受信；不建立可信根、不查询吊销、不认证时间戳或 DocMDP 修改权限。追加版本明确显示不覆盖当前文件；不把旧版本签名通过描述为当前文件未改动。其他容器显示无法验证；签名者验证抛错时保留具体错误原因，不承诺全部算法兼容。
- HTML 编辑输出为允许标签集合内的 HTML，粘贴中的图片、样式和嵌入资源被舍弃；没有增加完整网页设计器依赖。使用原生编辑命令的跨浏览器差异需后续真实设备核对。
- 电话和 IBAN 使用锁定元数据快照，号码分配、国家规则会变化；需要维护者按上述方式更新。它们不验证真实用户是否持有号码、银行账户是否存在或能否收款。ASCII 工具明确限定可打印 ASCII 字符，不把中文错误渲染成空白。
- 未发现前四批功能回归。构建、浏览器缓存、录像、截图及日志保存在忽略的 `artifacts/`；未加入提交，也未修改 `.git` 权限。
