# 第 5 批本地数据与兼容性

运行时不访问第三方查询服务。新增解析库均适用于现代浏览器；BIP39 使用安全随机源，PDF CMS 使用既有 Web Crypto / pkijs / asn1js / pdf-lib。Web Crypto、getUserMedia 要求 HTTPS 或 localhost；媒体功能还需 MediaRecorder，启动时检测支持情况，并通过 isTypeSupported 依次选择 VP9/Opus、VP8/Opus、WebM 或 MP4，均不支持时交给浏览器默认选择。手机 Safari、Firefox 等实际摄像头行为需要在设备上核对。

## 来源与版本

- BIP39：`@scure/bip39@2.5.0`（MIT；使用成熟的 scure 实现，审计历史见其 README），`@noble/hashes@2.5.0`（MIT）。英语、简体中文、繁体中文各 2048 词，来自该包的 BIP-0039 词表。词表由动态 import 加载；熵长度支持 128/160/192/224/256 位，含标准校验和及 NFKD / PBKDF2 种子派生。更新时锁定包版本并重跑公开向量。公开英语 24 组测试向量来自 python-mnemonic v0.21（MIT），URL 记录于 `tests/fixtures/batch5/bip39-vectors.json`；不包含用户秘密。
- Emoji：Unicode **17.0.0** `emoji-test.txt` 的 3944 条 fully-qualified 序列；中文名称、检索词为 CLDR **48.0.0** `zh` annotations + annotationsDerived（Unicode License V3）。`sources.json` 记录固定 URL、抓取日期、原始字节数与 SHA256。肤色、旗帜、ZWJ 序列保留完整字符。更新版本号后运行 `python3 scripts/update-batch5-data.py`，检查条目数和组合表情测试；运行时按需加载完整 JSON，不联网。
- ASCII：`figlet@1.13.0`（MIT），仅抽取 Standard / Small / Slant 三份字体为独立 JS 数据文件，保留原始字体头中的作者及许可说明，未修改字体内容。上游字体声明允许修改，要求修改者署名；本次仅转换字符串容器。每个字体通过单独动态 import 按需加载，首屏不请求字体。更新锁定版本后运行同一更新脚本并验证输出。
- 电话号码：`libphonenumber-js@1.13.18` 的 `/max` 入口，完整本地号码规则（源于 Google libphonenumber，项目 MIT）。随锁定依赖分发约 156.7 KB metadata.max.json，支持所有该版本地区、号码类型与有效性规则。默认 CN，可填 ISO 两字母地区；国际号码保留其自身区号。更新包版本与锁文件，重新核对 CN / US / GB / DE / IN / 非地理号码及非法前缀，不做运行时网络更新。地区名称为 ISO 代码，不内置第二份不完整地区表。
- IBAN：`ibantools@4.5.4`，选择双许可中的 MIT；国家长度、BBAN 正则及银行 / 分行 / 账户字段偏移来自其 countrySpecs。更新依赖时核对其国家表变更及 SWIFT IBAN Registry，重跑 DE / GB / FR / NL / SA 测试。MOD 97 采用逐位余数，避免整数精度损失。没有银行联网认证或账户存在性查询。

许可副本位于 `licenses/batch5/`，NOTICE 已登记。FIGlet 的 CLI 依赖 commander（MIT）仅 npm 安装使用，不进入浏览器。PDF 与证书能力复用现有依赖，不新增 PDF 或 CMS 解析器。

## 体积与加载

源 Emoji JSON 约 760 KiB；构建约 776.6 KB / gzip 93.9 KB。三个字体构建分别 Standard 30.0 KB / gzip 5.7 KB、Small 13.3 KB / gzip 3.3 KB、Slant 16.6 KB / gzip 3.7 KB；电话 max 分块约 192.0 KB / gzip 49.5 KB，IBAN 约 19.7 KB / gzip 4.1 KB；英语词表约 13.2 KB / gzip 6.4 KB，两个中文词表各约 8.3 KB / gzip 5.4 KB。PDF 工具分块约 432 KB / gzip 180 KB，另外复用共享的证书依赖。以上均按工具执行延迟加载；Vite 分别生成主线程及快捷 Worker 所需数据分块，文件总和不等于单次请求体积。首屏字体不加载由浏览器脚本断言。

## PDF 与 HTML 边界

PDF 支持 `adbe.pkcs7.detached` 和 `ETSI.CAdES.detached` 的 Hex Contents + 四整数 ByteRange。检查范围、被排除孔洞与实际 CMS 容器一致，CMS 签名者逐一验证摘要和签名，显示证书（复用 security.certificate）。未知容器明确显示“无法验证”；签名者验证抛错时展示具体错误原因，不承诺全部算法兼容。签名后追加内容单列且不称为覆盖当前文件；不建立证书信任链、不检查在线吊销、不认证时间戳或 DocMDP 编辑权限，不将自签名完整性等同于信任。测试 PDF 全为人工生成、自签名，CN 为 MDTools TEST ONLY；生成脚本不输出私钥。重新生成 `node scripts/create-batch5-pdf-fixtures.mjs`。

HTML 可视化编辑使用浏览器 contenteditable / 编辑命令，编辑器置于不允许脚本的同源 sandbox iframe，预览使用空 sandbox；两者都有 CSP。展示文档只保留排版、列表、链接等有限标签，不保留脚本、事件、图片、样式、嵌入资源。源码与富文本双向同步，输出为可复制的受限 HTML。编辑命令使用浏览器 execCommand（兼容现有 Chromium/Firefox/Safari，属于已弃用但尚支持的原生接口），不新增编辑器依赖。
