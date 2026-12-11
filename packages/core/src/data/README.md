# 第 3 批静态数据

页面与 SDK 的全部查询均在本地完成，无运行时外部查询。

- MIME：复用已锁定 `vendor/cyberchef/node_modules/mime-db/db.json`（版本以相邻 package.json 为准，MIT）。从完整表建立扩展名与 MIME 双向匹配，保留一对多。随 CyberChef 锁文件升级；许可副本在 `licenses/batch3/mime-db-LICENSE`。
- HTTP：`references.js`，参考 IANA HTTP Status Code Registry（https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml），2026-12-11 按 IANA CSV 核对的登记码与保留/废弃码；含临时登记的 104（登记截止 2027-11-13）；不把未分配数字当成标准状态。中文说明本站编写。更新时核对 IANA 与对应 RFC 并修改表和测试。
- Git/正则：`references.js`，本站编写的中文任务、命令、语法、例子和说明；参考 https://git-scm.com/docs 与 MDN JavaScript 正则语法。正则样例可直接打开本站测试器。
- MAC：`mac-prefixes.json` 是 IEEE Registration Authority 公布的 MA-L、MA-M、MA-S CSV 的注册前缀和机构名（不含地址等无关字段）；注册类型分别为 /24、/28、/36。页面按最长前缀匹配。原始机构名保留；来源 URL、抓取日期、原始 CSV SHA256 和条数见 `mac-sources.json`。快照只反映抓取时登记状态；本地管理地址通常没有厂商登记。IEEE 公共注册事实数据，来源署名保留于 NOTICE，未复制 IEEE 网站文章或商标图像。

更新 MAC 数据：在仓库根目录运行 `python3 scripts/update-batch3-data.py`，从 IEEE 下载三张表并重新生成数据和版本元信息，然后运行 `npm run build && npm test && npm run test:batch3`。用于复现已有下载时，可加 `--from-cache` 读取 `/tmp/mdtools-{oui,mam,oui36}.csv`。构建会将静态数据打入站点分块；发布后完全离线可查。
