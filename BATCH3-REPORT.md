# MDTools 第 3 批交付报告

日期：2026-12-11。工作分支：`mdtools-75-batch1`，项目基线：`main@683a005`。本批范围为清单 36–52，共 17 项。未修改 `MDTools-75.md`、前两批报告、第 4–5 批功能或 vendored CyberChef 源码；未尝试提交、推送或部署。全部改动保留在原工作区。

## 共享入口与实现

- `packages/core/src/batch3-catalog.js`：17 个独立中文目录项、英文名称、检索词、SDK ID、表单参数与默认值。`catalog.js` 追加目录，`index.ts` 沿用现有 SDK 注册和参数校验。
- `packages/core/src/quick.js` 按本批 ID 延迟载入 `batch3.js`，沿用现有快捷 Worker、取消、错误处理、复制及 SDK 路径。没有改动 `recipes.ts`、`engine.ts`、`recipe-engine.mjs` 或 `recipe-runner.mjs`；前两批 Node 配方按需加载保持原样。
- `packages/core/src/network.js`：36–38 唯一共用 IPv4 解析和数值转换；复用已安装 ipaddr.js 解析点分地址，严格处理无符号 32 位边界。子网和范围按地址数运算，不枚举大量地址；补足原生 Parse IP range 不支持的 `/32` 与 `/31` 主机语义。chmod 与 MAC 规范化也集中在此模块。
- `packages/core/src/qrcode.js`：42 与 43 共用 CyberChef Generate QR Code 使用的 qr-image 矩阵编码器；只引入编码模块及现有 Buffer 兼容库，输出配置颜色的 SVG，避免为浏览器引入 Node stream/zlib。Wi-Fi 仅负责构造转义后的内容，随后调用同一二维码实现。
- `apps/web/batch3-panels.js`、`app.js`、`style.css`：沿用现有快捷表单、编辑器、全站搜索和统一中文导航；新增权限复选框、可逐项复制的结果、二维码预览与 SVG/PNG 下载、静态查询条目及正则测试器跳转。本批工具栏禁止 flex 压缩，修复窄屏多参数时运行按钮被输入编辑器遮挡的问题，规则只作用于本批工具。
- `packages/core/src/data/references.js`：HTTP、Git、正则静态表共用本地检索和结果展示。MIME 使用已安装 mime-db 完整索引；MAC 注册表单独延迟加载。查询不访问外部服务。
- `apps/web/api.js`：响应状态码显示中文说明的 tooltip，并提供“状态码说明”入口，携带当前状态码打开独立查询工具。

**没有增加依赖或修改锁文件。** 复用已锁定的 qr-image、Buffer、OTPAuth、CryptoJS、ipaddr.js、js-yaml 和 mime-db；本批新增使用库的许可副本位于 `licenses/batch3/`，`NOTICE` 已登记。

MAC 数据来自 IEEE Registration Authority 公共 MA-L、MA-M、MA-S CSV；保留注册前缀和机构名。源表合计 54,752 行，合并为 54,749 个唯一前缀。来源 URL、抓取日期、原始 CSV SHA256 与行数在 `packages/core/src/data/mac-sources.json`；更新脚本为 `scripts/update-batch3-data.py`，维护说明在 `packages/core/src/data/README.md`。原始 JSON 约 1.92 MB，站点独立分块约 2.16 MB / gzip 753 KB，按需加载。MIME 数据版本为 mime-db 1.52.0，随既有锁文件分发。

## 逐项实现与验收

以下工具均从**全站搜索**打开，在构建产物的 `/MornDream-Tools/` 项目子路径下运行代表样例；正常输出均用真实复制按钮取得。参数型工具均补非法输入，二维码下载文件重新读取并独立解码。

| 项目 | 实现位置与关键改动 | 代表性验收结果 |
|---|---|---|
| [x] 36 IPv4 地址格式转换 | `network.js` 的 `parseIPv4` / `ipv4Formats`；`batch3.js`、`batch3-panels.js` 并列显示与逐项复制。SDK `network.ipv4`。 | **通过**。`192.0.2.1` → 整数 `3221225985`、`0xc0000201`、32 位二进制、`::ffff:192.0.2.1` 和 Hex 映射；整数和映射地址分别复制一致。不同输入格式收敛为同一地址；`256.0.0.1` 与越界整数失败。 |
| [x] 37 IPv4 子网计算 | `network.js` 的 `subnet`，共用 IPv4 解析；掩码、反掩码、网络/广播、主机首尾、地址数与主机数。SDK `network.ipv4-subnet`。 | **通过**。`192.0.2.9/24` 显示网络 `.0`、广播 `.255`、254 个可用主机；`/31` 的 `.8` 与 `.9` 两端可用，`/32` 单主机；单测覆盖 `/0`。`/33` 报错。 |
| [x] 38 IPv4 起止范围与 CIDR | `network.js` 的 `ipRange`；输入区为起点、表单为终点，显示最小覆盖 CIDR、精确 CIDR 列表及扩展差额。SDK `network.ipv4-range`。 | **通过**。`.9` 至 `.20` 共 12 个地址，覆盖 `192.0.2.0/27`，扩展到 `.0` 至 `.31`，前多 9、后多 11；精确 CIDR 不包含多余地址。起点大于终点失败；单测覆盖整个 IPv4 地址空间。 |
| [x] 39 chmod 权限计算 | `network.js` 的 `chmod`；`batch3-panels.js` 的 `chmodFields`；`app.js` 监听权限勾选并同步。SDK `system.chmod`。 | **通过**。`755` ↔ `rwxr-xr-x`；勾选“其他人写”实时变成 `757`，符号同步。全部 4096 种模式含 setuid/setgid/sticky 经单测往返一致。`888` 报错。 |
| [x] 40 OTP 生成与校验 | `batch3.js` 的 `totp` 复用 Generate TOTP 同一 OTPAuth 库；时间步、T0、位数、SHA1/256/512、固定时间和校验容差。SDK `crypto.otp`。 | **通过**。RFC 密钥在 Unix 秒 `59`、8 位下为 `94287082`；正确码通过、`00000000` 失败；到 `60` 秒旧码失败，容差 1 时命中前一步。单测补 RFC 多时间向量、独立 HMAC 参考值和 T0 偏移。时间步 0、负时间、非法密钥失败。 |
| [x] 41 MIME 类型查询 | `batch3.js` 的 `mimeLookup`；完整静态 mime-db 表按 MIME 或扩展名双向匹配，共用查询结果面板。SDK `lookup.mime`。 | **通过**。`png` 和 `image/png` 双向查回；`xml` 返回多种 MIME；未知扩展名显示未找到条目。无需文件上传或外部查询。 |
| [x] 42 二维码生成 | `qrcode.js` 的 `qrCode`；`batch3-panels.js` 预览与 `downloadQr` 导出 SVG/PNG，浏览器 canvas 由同一 SVG 生成 PNG。SDK `image.qrcode`。 | **通过**。含中文及查询参数的网址，下载 SVG 与 SDK 输出逐字相同；下载 PNG 经 Jimp + 独立 jsQR 解码恢复完整原文。前景 `#123456`、背景 `#fefefe` 的实际 RGBA 像素匹配配置；预览可读。非法颜色失败。 |
| [x] 43 Wi-Fi 二维码 | `qrcode.js` 的 `wifiPayload` 接普通二维码；网络认证、密码、隐藏网络与反斜线/分号/逗号/冒号/引号转义。SDK `network.wifi-qr`。 | **通过**。虚构 SSID `Guest;:Net`、密码 `p;ass`、隐藏网络生成正确 WIFI 内容，下载 PNG 独立解码一致；单测另含引号、反斜线和无密码网络。SSID 超过 32 字节报错。 |
| [x] 44 Outlook Safe Links 解码 | `batch3.js` 的 `safeLink`，沿用 URL/URLSearchParams；识别 Outlook 域名并提取 url 参数。SDK `url.safelink`。 | **通过**。还原 `https://example.com/search?q=hello&lang=zh`，查询参数完整；普通网址类型不符。单测确认只解一层编码，拒绝伪造域名。 |
| [x] 45 Crontab 表达式生成 | `batch3-catalog.js` 计划配置表单；`batch3.js` 的 `crontab` / `cronField` 校验五字段、范围、列表和步长。SDK `dev.crontab`。 | **通过**。工作日 09:00 → `0 9 * * 1-5`；自定义 `*/15 9-17 * * 1,3,5` 正确；非法分钟 60、步长 0 报错。表单注明运行环境时区及日/星期 OR 语义。 |
| [x] 46 docker run 转 Compose | `docker-compose.js` 的 `shellWords` / `dockerCompose`；单/双引号、转义、选项映射及现有 js-yaml 输出。SDK `dev.docker-compose`。 | **通过**。带 `--name web`、端口、带空格路径挂载、`TITLE=Hello world` 环境变量的 nginx 命令转出 YAML 并重新解析核对；单测补合并短布尔选项、附着参数和 command 数组。未知参数、未闭合引号提示失败。 |
| [x] 47 HTTP 状态码查询 | `data/references.js` 的 `httpStatuses` / `statusInfo`；`batch3.js` 检索；`api.js` 响应说明与跳转。状态表按 2026-12-11 IANA CSV 核对，包含临时登记的 104 和保留的 306。SDK `lookup.http-status`。 | **通过**。按 `429`、`请求过多`、`Too Many Requests` 命中相同说明。API 模拟 429 响应后，点击“状态码说明”携带 429 打开同一查询工具。 |
| [x] 48 Git 命令速查 | `data/references.js` 的 `gitMemo`：按任务组织的中文说明、命令和适用场景；统一静态检索面板。SDK `lookup.git`。 | **通过**。“撤销暂存”定位 `git restore --staged <文件>`，明确保留工作区内容；命令可复制。其他任务包括分支、合并、远程、暂存进度和历史恢复。 |
| [x] 49 正则语法速查 | `data/references.js` 的 `regexMemo`；`batch3-panels.js` 跳转按钮；`app.js` 将样例、pattern、flags 传入已有 `regex` 工具。SDK `lookup.regex`。 | **通过**。“捕获组”可查语法、说明、样例；点击跳转后原测试器接收全部参数，运行结果实际包含捕获组。单测检查全部样例表达式可被 JavaScript 正则引擎编译。 |
| [x] 50 MAC 厂商查询 | `data/mac-prefixes.json` / `mac-sources.json`、更新脚本；`batch3.js` 的 `macLookup` 按 /36、/28、/24 最长匹配。SDK `network.mac-lookup`。 | **通过**。`00:1B:63:00:00:01` → `Apple, Inc.`；未知本地管理前缀显示未登记提示，非法 Hex 报错。单测覆盖 MA-M、MA-S；浏览器阻断外部 HTTPS 后仍正常查询，全部请求仅到本站。 |
| [x] 51 MAC 地址生成 | `network.js` 共用 MAC 规范化；`batch3.js` 的 `generateMac` 使用 `crypto.getRandomValues`，前缀、格式及批量选项。SDK `network.mac-generate`。 | **通过**。固定 `ab-cd-ef` 前缀生成 4 个完整六字节大写连字符地址；单测补无分隔符、Cisco 点分格式及无前缀时本地单播位。奇数 Hex 前缀报错。 |
| [x] 52 IPv6 ULA 生成 | `batch3.js` 的 `ula`；CryptoJS SHA1 与上游相同的时间戳 + 原 MAC 文本、低 40 位规则；补子网与完整 MAC 的 EUI-64 地址派生。SDK `network.ipv6-ula`。 | **通过**。固定 `20:37:06:12:34:56`、`1735689600000` 毫秒，独立 Node SHA1 核对 fd 前缀及 `/48`，子网 `abcd` 对应 `/64`，EUI-64 后缀 `2237:6ff:fe12:3456`。与上游一致允许 3～6 组冒号/连字符 MAC，拒绝无分隔符形式；非法子网 `10000` 报错。 |

## 构建与测试结果

以下命令均实际执行成功，未跳过既有测试、未提高超时或修改前两批验收脚本。最终四组浏览器命令在同一份最终构建产物上依次通过。

| 命令 | 结果 |
|---|---|
| `npm run build` | **通过**。SDK、快捷 Worker、Vite 站点、原生 ChefWorker 和静态目录完整构建成功；最后一次 Vite 构建约 22.81 秒。保留既有大 chunk 提示；MAC 注册表为独立按需分块。 |
| `npm run typecheck` | **通过**，无类型错误。 |
| `npm test` | **通过**，**93/93**，0 失败、0 跳过，约 45.44 秒；包含原有全部测试、新增 16 组 `tests/batch3.test.mjs` 及既有 `recipe-runtime.test.mjs`。HTTP 最新登记项另由本批定向测试核对通过。 |
| `npm run test:batch3` | **通过**。17 项全部从全站搜索打开，代表样例、非法参数/输入、实际复制、二维码下载重新读取、Wi-Fi 解码、API 429 跳转；18 条记录。390/768/1440px 布局与运行按钮实际点击均通过；0 pageerror、0 缺失资源、无外部运行时查询。 |
| `npm run test:batch1` | **通过**。01–13 全部、复制/文件下载、快捷转配方及三个视口检查，14 条记录。原脚本未修改。 |
| `npm run test:batch2` | **通过**。14–35 全部、原生 Worker、HMAC/进制快捷转配方及三个视口检查，24 条记录；0 pageerror、0 缺失资源。原脚本未修改。 |
| `npm run test:images` | **通过**。现有 28 个场景全部通过，含 30 个工作区/视口布局组合；原脚本未修改。 |
| `git diff --check` | **通过**。 |

Node SDK 另补实际运行探针：`network.ipv4` → `3221225985`、`image.qrcode` 中文内容正常、`network.mac-lookup` → `Apple, Inc.`。

浏览器缓存放在已忽略的工作区目录，运行配置为：

```sh
export PLAYWRIGHT_BROWSERS_PATH=/home/hatch/workspace/MornDream-Tools/artifacts/browser-cache
export CHROMIUM_PATH=/home/hatch/workspace/MornDream-Tools/artifacts/browser-cache/chromium_headless_shell-1194/chrome-linux/headless_shell
npm run test:batch3
npm run test:batch1
npm run test:batch2
npm run test:images
```

首次系统依赖安装因系统目录只读而失败；改为下载 headless shell 后，现有系统库已足够运行。首次下载也遇到 `/tmp` 的 512 MB 限额，因此缓存/下载临时目录转移到工作区 `artifacts/`。没有修改系统权限、测试标准或浏览器脚本来绕过验收。

验收记录位于忽略目录 `artifacts/batch3/browser-results.json`、`artifacts/batch1/browser-results.json`、`artifacts/batch2/browser-results.json`、`artifacts/images/browser-results.json`。

## 边界与遗留

17 项功能及要求的验收均无未通过项。全部改动留在原工作区，未尝试提交。

- Docker 转换支持表中已映射选项，不执行命令；未支持选项会明确报错，不静默丢弃。`-d` 为运行方式，不写入 Compose；`--rm` 等未映射选项需手动设置。
- OTP 的空时间参数在每次运行时取当前时刻，验证码及剩余秒数为本次执行快照；可再次运行刷新。固定测试时间可重复验证，容差默认为零。
- Cron 为五字段 Unix 规则，不处理秒字段或 Quartz 扩展；日与星期同时受限时遵循 OR 语义。
- ULA 保持上游派生规则与 MAC 输入范围；仅完整六字节 MAC 才派生 EUI-64 主机地址。前缀由输入和时间决定，不额外查询或保证全局唯一。
- MAC 注册表和 MIME 索引为随站快照，版本与更新方式已记录；本地管理 MAC 通常无厂商归属。IEEE 数据分块较大，但仅查询工具运行时加载。
- 本批不依赖运行时外部查询，没有新增 npm 依赖。构建产物、浏览器缓存和验收截图均在忽略目录，未作为源文件交付。
