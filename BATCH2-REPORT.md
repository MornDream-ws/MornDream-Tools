# MDTools 第 2 批交付报告

日期：2026-12-11。工作分支：`mdtools-75-batch1`；项目基线：`main@683a005`。本次仅完成清单 14–35，共 22 项；未修改 `MDTools-75.md`、第 1 批报告及第 3–5 批功能。未执行提交、推送或部署，全部源码改动留在原工作区。

## 共享入口与实现

- `packages/core/src/batch2-catalog.js`：本批 22 项的中文目录、SDK ID、参数 schema、中文字段名及默认值；原有 `hash`、`hmac`、`uuid`、`case` ID 保持可用。
- `packages/core/src/catalog.js`：将本批定义并入现有目录，沿用分类、全站搜索、收藏和最近使用。`packages/core/src/index.ts` 登记参数和 SDK ID，并统一 RSA PEM 的 LF 换行。
- `packages/core/src/quick.js`：现有 `executeQuick` 按本批 ID 延迟载入 `batch2.js`，仍走原快捷 Worker 和 SDK；清除已替换的四段旧简版实现。`packages/core/src/batch2.js` 复用已锁定的 CryptoJS、UUID、lodash、color-convert、sql-formatter、MarkdownIt。
- `packages/core/src/formats/toml.js`：**唯一**的共享 TOML 解析/序列化实现，复用既有 js-yaml。14–35 中四个 TOML 方向共用此模块。
- `packages/core/src/formats/xml.js`：**唯一**的 XML 解析、JSON 映射及序列化实现，同时供 XML 格式化使用，复用已锁定的 xmldom。
- `apps/web/batch2-panels.js` 与 `apps/web/app.js`：沿用原中文快捷表单、编辑器、错误状态、复制/下载和搜索；从 schema 生成本批参数表单，并将数字字段转为数字。多摘要、进制、色值、RSA 公私钥可逐项复制，顶部复制仍复制完整结果。Markdown 结果以 HTML 源码展示。
- `packages/core/src/recipes.ts`：RSA 直连 `Generate RSA Key Pair`；2～36 进制转换复用 From Base / To Base；文本哈希和 HMAC 的“添加到配方”映射当前算法和 Hex/Base64/Base64url/二进制编码，复用原生操作，不再丢失表单参数。
- `scripts/build-sdk.mjs`：打包所复用库的内部依赖，并保留动态拆分，避免 Node SDK 中出现无法从根目录解析的 `nearley` 等依赖，也避免所有工具启动时提前载入本批格式库。

新增依赖只有 `smol-toml@1.9.1`（BSD-3-Clause）。现有依赖没有 TOML 解析器；选用同一成熟的浏览器解析/序列化库，避免手写残缺 TOML 语法。安装前已说明理由；版本与锁文件已固定。新库及本批复用库许可保留于 `licenses/batch2/`，`NOTICE` 已登记；没有修改 CyberChef 源码或其依赖清单。

## 逐项实现与验收

以下 22 项均在构建产物上，以 `/MornDream-Tools/` 项目子路径启动测试站点，**从全站搜索打开工具**后运行样例。参数工具同时核对非法参数或非法输入。所有正常输出均通过实际复制按钮取得并断言。

| 项目 | 实现位置和关键改动 | 代表性验收结果 |
|---|---|---|
| [x] 14 文本哈希 | `batch2.js` 的 `hash` 分支、`batch2-catalog.js` 的 `hash`：MD5、SHA1/224/256/384/512、SHA3、RIPEMD160；四种编码和全部结果；`recipes.ts` 的 `hash` 映射。SDK `crypto.hash`。 | **通过**。`abc` 七种标准摘要与 Node 独立参考值一致，SHA3 与 Keccak-512 固定向量一致；Base64/Base64url、二进制及单项复制通过；非法算法被拒绝。 |
| [x] 15 HMAC 生成 | `batch2.js` 的 `hmac` 和 `recipes.ts` 的 `hmac`：摘要算法、密钥、输出编码映射。SDK `crypto.hmac`。 | **通过**。`The quick brown fox jumps over the lazy dog` / `key` 在 SHA256 和 SHA512 下匹配已知向量；SHA512/Base64 从快捷工具转配方结果相同；非法编码被拒绝。 |
| [x] 16 随机 Token | `batch2.js` 的 `randomToken`：使用 `crypto.getRandomValues` 和拒绝采样；数字、字母、Hex、符号、自定义 Unicode 字符集、长度。SDK `crypto.token`。 | **通过**。64 位仅数字无字母；`甲乙😀` 自定义字符集生成 37 个 Unicode 字符；长度 0 与空字符集明确失败。 |
| [x] 17 UUID 生成 | `batch2.js` 的 `uuid`：复用 UUID 库，支持 NIL/v1/v3/v4/v5、数量和命名空间，左侧文本作为名称。SDK `crypto.uuid`。 | **通过**。DNS 命名空间中 `www.example.com` 的 v3 为 `5df41881-3aed-3515-88a7-2f4a814cf09e`，v5 为 `2ed6657d-e927-568b-95e1-2665a8aea6a2`，重复生成稳定；NIL、v1、v4 正确；非法命名空间/数量报错。 |
| [x] 18 文本加解密 | `batch2.js` 的 `encryptText`：复用上游相同 CryptoJS 算法，AES/TripleDES/Rabbit/RC4；口令 Salted__ Base64、原始 Hex 密钥与 IV、CBC/ECB/CFB/OFB/CTR、填充、固定测试盐和原始密文编码。SDK `crypto.encryption`。 | **通过**。上游固定 `U2FsdGVkX1/EC3+6P5dbbkZ3e1kQ5o2yzuU0NHTjmrKnLBEwreV489Kr0DIB+uBs` / `my secret key` 解为 `Lorem ipsum dolor sit amet`；四算法同参数往返；Node 另用独立 `createCipheriv` 核对 AES 原始密钥密文并覆盖五种分组模式；非法密钥、密文和错误口令样例失败。 |
| [x] 19 RSA 密钥对生成 | `recipes.ts` 的 `rsa` 复用 `Generate RSA Key Pair`；`batch2-catalog.js` 限定 1024/2048/4096；`batch2-panels.js` 双 PEM 输出、分别复制。SDK `crypto.rsa-key-pair`。 | **通过**。浏览器临时生成 1024 位测试对，导出公钥与私钥派生公钥相同，SHA256 签名/验签通过；SDK 同样通过；512 位被拒绝。已观测 `/MornDream-Tools/cyberchef/ChefWorker.js` 和快捷 Worker 从项目子路径成功加载，无 404。 |
| [x] 20 整数进制转换 | `batch2.js` 的 `integerBases`：共享 BigInt 精确转换，补足原生 To Base 的 36 进制上限；2～36 进制可添加为原生 From Base / To Base 配方；固定上游 64 位数字表，并排展示 2/8/10/16/64/自定义进制。SDK `number.base`。 | **通过**。`42540766411283223938465490632011909384` → `20010db8000085a300000000ac1f8908`，64 进制往返无损；64 进制 `zz` → `2275`；负数通过；二进制 `102` 和进制 65 报错。 |
| [x] 21 颜色格式转换 | `batch2.js` 的 `colorFormats` 复用 color-convert；`batch2-panels.js` 直接取色器接现有文本输入，输出 HEX/RGB/HSL/HWB/CMYK 和透明度。SDK `color.convert`。 | **通过**。`#1ea54c` 的 RGB/HSL/HWB/CMYK 再输入均还原相同 HEX；取色器 `#ff0000` 生效；RGBA 半透明值保留；`rgb(999,0,0)` 和无法识别值报错。 |
| [x] 22 命名格式转换 | `batch2.js` 的 `changeCase` 复用 lodash 分词和变音规范化；扩展 camel/Pascal/snake/kebab/constant/title/sentence/dot/path 等样式。SDK `text.case`。 | **通过**。`XMLHttpRequest hello-world 42` → `xml_http_request_hello_world_42` / `xmlHttpRequestHelloWorld42` / `XmlHttpRequestHelloWorld42`；非法样式被拒绝。 |
| [x] 23 列表转换 | `batch2.js` 的 `list`：按每行 trim、空行、去重、排序、反转、逐行前后缀、分隔符和整体包裹编排。SDK `text.list`。 | **通过**。`a\n\nb` 加 `>` 再逆序为 `>b\n>\n>a`，删除空行后为 `>b\n>a`；去重排序包裹得到 `[a,b]`；非法排序被拒绝。 |
| [x] 24 URL 短名生成 | `batch2.js` 的 `slug`：复用 lodash 去变音，处理大小写边界、空格、标点与分隔符。SDK `text.slug`。 | **通过**。`Déjà   Vu! Hello, World` → `deja-vu-hello-world`；`Crème brûlée & Café` / `_` → `creme_brulee_and_cafe`，对齐上游常见拉丁文本样例；非法分隔符被拒绝。 |
| [x] 25 字符串遮蔽 | `batch2.js` 的 `mask`：按 Unicode 字符计算，首尾长度与单个遮蔽字符，保留区重叠时返回原文。SDK `text.mask`。 | **通过**。`1234567890` 默认 → `12******90`；短串 `abc` 保持原文；emoji/中文与 `●` 遮蔽正确；负保留长度和空遮蔽字符报错。 |
| [x] 26 YAML 格式化 | `batch2.js` 的 `yamlformat` 复用 js-yaml 的 load/dump，缩进与递归键排序。SDK `yaml.format`。 | **通过**。嵌套 `z/a`、`z/b` 排序与四空格缩进生效，结果可复制；非法缩进 YAML 和参数 0 报错。 |
| [x] 27 SQL 格式化 | `batch2.js` 的 `sqlformat` 复用 SQL Beautify 使用的 sql-formatter，开放方言、关键字大小写、空格/Tab 缩进。SDK `sql.format`。 | **通过**。PostgreSQL `id::text` 样例使用大写关键字和四空格；MySQL 反引号标识符样例使用小写关键字和 Tab；`select (` 及未知方言报错。 |
| [x] 28 XML 格式化 | `formats/xml.js` 的 `parseXml` / `formatXml`：共享解析校验与序列化；缩进、collapse content；混合内容和 `xml:space="preserve"` 不插入改变语义的空白。SDK `xml.format`。 | **通过**。`id="x"` 属性和 `<p>Hello <b>world</b>!</p>` 保留；`<leaf>foo</leaf>` 在切换折叠后可见多行缩进；含 `>` 属性值保留；未闭合 XML 与缩进 11 报错。 |
| [x] 29 Markdown 转 HTML | `batch2.js` 的 `markdown` 复用 MarkdownIt；`batch2-panels.js` 提示 HTML 源码输出，沿用复制。SDK `markdown.to-html`。 | **通过**。标题、列表、围栏代码生成 `<h1>`、`<ul>`、`<pre><code class="language-js">`，代码内 `<` 转义；复制得到原始 HTML，页面不执行输出。 |
| [x] 30 TOML 转 JSON | `formats/toml.js` 的 `parseToml` / `jsonValue`，`batch2.js` 的 `tomljson`。SDK `toml.to-json`。 | **通过**。`[owner]` 为对象，两个 `[[items]]` 为数组；日期时间为 `1979-05-27T07:32:00.000Z`，本地日期/时间也有明确字符串输出；非法 TOML、超安全精度整数、NaN 和非法缩进参数报错。 |
| [x] 31 JSON 转 TOML | `formats/toml.js` 的 `stringifyToml`，`batch2.js` 的 `jsontoml`。SDK `json.to-toml`。 | **通过**。嵌套 owner、items 表数组、布尔值和字符串数组转出并经 30 读回深度相同；`{"a":{"b":null}}` 显示 `$.a.b` 和 null 不兼容提示；数组根节点被拒绝。 |
| [x] 32 TOML 转 YAML | `batch2.js` 的 `tomlyaml` 共用 `parseToml` 后调用 js-yaml dump。SDK `toml.to-yaml`。 | **通过**。嵌套表、表数组和日期字符串转 YAML 后，从搜索打开第 1 批 YAML → JSON 入口读回，与 30 的结果相同；非法 TOML/缩进、非有限数及超精度整数被拒绝。 |
| [x] 33 YAML 转 TOML | `batch2.js` 的 `yamltoml` 共用 YAML load 与 `stringifyToml`。SDK `yaml.to-toml`。 | **通过**。owner、items、tags 样例经 30 读回类型和值相同；null、NaN、循环引用及不兼容值明确报错。 |
| [x] 34 XML 转 JSON | `formats/xml.js` 的 `xmlToJson` / `readElement`，`batch2.js` 的 `xmljson`。SDK `xml.to-json`。 | **通过**。`<root id="1"><item>A</item><item>B &amp; C</item></root>` → `{"root":{"@id":"1","item":[{"#text":"A"},{"#text":"B & C"}]}}`；混合文本与子元素顺序通过单元往返；非法 XML、多个根、非法缩进报错。 |
| [x] 35 JSON 转 XML | `formats/xml.js` 的 `jsonToXml` 共用映射，根选择、转义和含路径的节点名错误。SDK `json.to-xml`。 | **通过**。34 的 JSON 可反向生成并读回相同结构；指定 `selected` 根生效；属性引号和文本 `<tag> & value` 正确转义；`bad name` / `1bad` 报错并定位字段。 |

## 格式和兼容约定

- TOML → JSON/YAML：字符串、有限数、布尔、数组、表对应普通 JSON 类型；四类 TOML 日期/时间用该库的 ISO 字符串表示，保留本地类型的日期/时间形式和显式时区。超出安全整数的 TOML 整数、NaN/Infinity 报错，避免静默丢精度或变成 null。反向转换不会猜测日期字符串类型；日期字符串仍是字符串。
- JSON/YAML → TOML：根必须为对象；null、非有限数、超安全整数、循环引用及非普通映射/数组/日期的对象明确报错，错误包含路径。普通 YAML 日期对象可以序列化为 TOML 日期。
- XML/JSON：根元素保留为唯一顶层键；属性 `@name`，叶文本 `#text`，同名子元素为数组，空节点为 `{}`。有非空文本和子元素交错时用 `#content` 数组，字符串与单节点对象按原顺序排列；`#content` 不能再和普通子节点或 `#text` 混用。节点值都按文本理解，不猜测数字/布尔；输入数字/布尔会被序列化为文本。元素间纯排版空白忽略；XML 注释、处理指令、DOCTYPE 不进入 JSON 映射，CDATA 按文本处理。XML 格式化保留这些原 XML 节点。
- 哈希 SHA3 与 IT-Tools 上游 CryptoJS 的行为一致，具体是 **Keccak-512**，不是 FIPS SHA3-512。原生 HMAC 不提供此变体，SHA3 HMAC 和多摘要结果继续使用快捷执行器；“添加到配方”对该情况提供说明，支持的单算法和编码走共享映射。
- 加密默认兼容上游 CryptoJS 的 OpenSSL Salted__ 口令封装；盐可留空随机生成，也可填固定测试盐。原始密钥模式需使用相同密钥、IV、模式、填充和密文编码互解。分组模式不自动嵌入密文，应保留参数。未提供认证标签的算法沿用上游语义，不能保证任意错误口令都可检测；本批固定错误口令样例可检测。
- Slug 处理拉丁变音、Unicode 字母/数字、标点、`&`/`@` 和大小写边界；没有新增上游 transliterate 的完整跨文字转写词表，其他文字保留 Unicode。这一边界不影响本清单所验收的重复空格、标点和变音样例。
- RSA 位数按现有原生操作限定为 1024/2048/4096，默认 2048；1024 只用于快速验收。继续沿用既有 Worker、超时和取消机制。

## 构建、测试和回归

### 两项配方超时的根因与修复

`batch1 YAML shortcut returns parseable nested lists and errors on bad indentation` 和 `batch2 14 all hash algorithms, encodings and native mapping match reference vectors` 的共同瓶颈在 Node 原生配方的冷加载：`recipe-runner.mjs` 启动独立 Worker 后，原生 `Recipe._hydrateOpList()` 经 `OpModules.mjs` 导入全部 506 个操作，包含本次无关的 OCR、图像、PGP 等依赖。每次请求结束又终止 Worker，下一次重新承担全量加载成本；并行测试和同时运行浏览器回归时会竞争 CPU、内存并触发原有 30 秒超时。恢复后修复前，完整回归中的 YAML 测试耗时 23.79 秒；单独冷执行一条 `a: 1` YAML 配方实测约 7.34 秒、RSS 349 MB。

核查确认，删除的四段旧快捷实现只影响 hash/hmac/uuid/case 的快捷分支；YAML 仍走 `descriptor.recipe` → `recipes.run`，哈希失败点是测试中直接调用 `recipes.run` 核对 RIPEMD 原生映射。因此两项不是快捷工具漏分支、配方参数错误或浏览器 Worker URL 错误。SDK 拆分仍保留本批库的动态加载；它没有改变 Node 原生配方全量导入问题。

修复位于 `packages/adapters/src/recipe-engine.mjs` 和 `recipe-runner.mjs`：只在 Node 配方 Worker 中替换原生操作实例化阶段，按当前配方动态导入原生操作文件，继续使用原生 Chef、Recipe 执行、类型转换、错误处理和流控制。`scripts/build-sdk.mjs` 从上游生成的模块注册表生成 `packages/sdk/dist/node-operations.json`，构建时检查所有 506 项均有路径，并正确处理 `Vigenère` 等 Unicode 操作符号。没有修改 vendored 源码，没有扩大超时、重试、跳过或删除原测试，也没有串行化 `npm test` 来掩盖问题。

修复后同一 YAML 冷执行探针约 51 毫秒、RSS 73 MB。新增 `tests/recipe-runtime.test.mjs` 两项回归：检查完整目录覆盖及 YAML/RIPEMD 执行时不导入全量模块，核对原生 Fork、禁用步骤、断点和非法 YAML 错误位置。定向运行第 1 批、第 2 批与新回归共 **24/24 通过**。

### 最终验证

以下为本次恢复收尾后、同一份最终构建产物的实际结果，六项命令均成功退出；构建、Node 回归和三组浏览器验收依次执行。

| 验证 | 最终实际结果 |
|---|---|
| `npm run build` | **通过**。完整站点、原生 ChefWorker、图片资源、SDK、506 项 Node 原生操作路径表及静态目录均构建成功；Vite 19.72 秒，有现有大 chunk 提示，无失败。 |
| `npm run typecheck` | **通过**。`tsc --noEmit` 成功退出。 |
| `npm test` | **通过**。总数 **77**，通过 **77**，失败 **0**，跳过 **0**；约 42.18 秒。保留所有原测试，新增两项按需加载回归。原失败 YAML 测试本轮 **1.09 秒**，batch2 14 哈希整项测试 **3.79 秒**。 |
| `npm run test:batch1` | **通过**。13 项代表性验收及布局，共 14 条通过记录；含中文搜索、配方、复制、Base64 全字节下载、非法输入与 390/768/1440px 布局；浏览器无 pageerror。 |
| `npm run test:batch2` | **通过**。14–35 共 **22 项**代表性验收全部通过，另有快捷转配方与布局 2 条通过记录；项目子路径 `/MornDream-Tools/` 下运行，浏览器错误和 404 均为 0。 |
| `npm run test:images` | **通过**。现有 **28 个场景**全部通过，其中包含 30 个工作区/视口组合布局检查；无失败场景。 |
| `git diff --check` | **通过**。无空白错误。 |

三组浏览器命令使用环境中现有的 Chromium，未新增浏览器或测试依赖：

```sh
CHROMIUM_PATH=/home/hatch/.cache/hyperframes/chrome/chrome-headless-shell/linux-152.0.7977.30/chrome-headless-shell-linux64/chrome-headless-shell npm run test:batch1
CHROMIUM_PATH=/home/hatch/.cache/hyperframes/chrome/chrome-headless-shell/linux-152.0.7977.30/chrome-headless-shell-linux64/chrome-headless-shell npm run test:batch2
CHROMIUM_PATH=/home/hatch/.cache/hyperframes/chrome/chrome-headless-shell/linux-152.0.7977.30/chrome-headless-shell-linux64/chrome-headless-shell npm run test:images
```

机器可读验收结果留在忽略目录 `artifacts/batch1/browser-results.json`、`artifacts/batch2/browser-results.json` 和 `artifacts/images/browser-results.json`。本次命令日志位于 `/tmp/mdtools-batch2-final-{build,typecheck,tests,batch1,batch2,images}.log`。图片脚本未启用原有可选的 `IMAGE_AI_TEST=1` 模型推理；其默认 28 个场景已全部执行。

## 遗留问题与交付状态

本批代表性验收无未通过项目。上述格式约定和上游兼容边界已明确；未扩展其他批次功能。未触碰只读 `.git`，没有尝试提交；协调人可直接检查和提交当前工作区的源码、测试与本报告。
