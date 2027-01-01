# 发布和验收

本工具只处理 `main` 分支的 `sources/` 目录。已发布的 0.1.0 客户端仍使用原有的 `v1/`。保留旧文件、标签和发行附件，不要将新目录复制到旧路径。客户端和首批新版插件均显示 0.1.0，插件 API 保持 1.0，用签名目录中的 `runtime` 和插件构建号区分。

## 检查现有版本

使用 Node.js 22 或更高版本及 NSH 0.12 CLI。脚本只依赖 Node 内置模块。确保 `nsh` 在 PATH 中，或设置 `NSH` 为可执行文件的绝对路径。

```sh
node --test
node tools/registry.mjs check
node tools/registry.mjs check-remote contents
node tools/registry.mjs check-remote raw
```

前两条命令完全离线。`node --test` 用一次性测试密钥和不含可执行代码的模拟清单测试协议，无需事先准备发行包。存在 `sources/` 时，还会用正式公钥核对已放置的目录、包文件和离线包。`check` 必须有完整的 `sources/`，并会调用 NSH 离线验签。

后两条分别通过 GitHub Contents API 和 Raw 匿名下载目录、目录内的各个插件和离线包，拒绝重定向并限制读取量，检查线上字节与本地一致。省略通道名时默认检查 Contents API。验收命令不自动切换通道，避免遗漏单个端点的故障。客户端平时只读取目录和用户选择的安装包。

## 更新目录

1. 在受控的发布环境中审核源码、许可、权限和版本，构建并签发各个 NSH 包和 Toneply 离线仓库。维护者需检查打包文件中是否包含凭据、源码映射、开发路径或未获授权的内容。可执行包中的 JavaScript 可以被下载者读取。
2. 在本仓库执行下列命令。`stage` 只接收已签名的成品，不负责签发。不要把签名私钥、证书文件、私有源码或本机配置放进仓库。

```sh
node tools/registry.mjs stage /path/to/Toneply-Plugins-0.1.0.toneplyrepo
node --test
node tools/registry.mjs check
git status --short
```

3. `stage` 将已验证的离线包拆分到 `sources/`，先写入新包和完整离线包，最后替换 `index.tpr`。同一来源的版本号和构建号都不能回退。替换包或变更版本号必须递增 `build`。为已有目录缓存保留旧的哈希文件。核对首页说明和下载链接，将新包、完整离线包和目录一起提交。不要手动修改已签名的字节。
4. 发布到 `main` 后，在同一提交上分别验收两个下载通道。如边缘缓存尚未刷新，核对具体路径和散列，待缓存更新后再验收。

## sources 目录格式

两条通道指向同一个公开仓库。每次验收对每个对象发起一次 GET 请求，不回退到 `v1/`。

- `contents` 使用 `https://api.github.com/repos/Kindness-Net/toneply-plugins/contents/sources/<对象>?ref=main`，并发送 `Accept: application/vnd.github.raw+json` 以获取[文件原始字节](https://docs.github.com/en/rest/repos/contents#get-repository-content)。请留意 [GitHub 匿名访问限额](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)。
- `raw` 使用 `https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sources/<对象>`。

| 对象 | 内容 |
| --- | --- |
| `index.tpr` | 4 字节 ASCII `TPR1`、4 字节小端无符号 JSON 长度、64 字节 Ed25519 签名、原始 UTF-8 JSON。签名覆盖原始 JSON 字节 |
| `packages/<sha256>.nshpkg` | 文件名来自已验签条目的 64 位小写十六进制 SHA-256。仅按固定路径取包 |
| `Toneply-Plugins.toneplyrepo` | `index.tpr` 和各包按目录顺序逐字节拼接的结果 |

签名 JSON 的顶层包含 `format: "toneply.repository.v1"`、`runtime: "sources"`、`host: "io.github.kiritoxdone.toneply"` 和 `entries`。缺少 `runtime` 或使用其他运行时的目录会被拒绝。每项保留 `key`、`name`、`version`、`build`、`api`、`summary`、`playback`、`capabilities`、`size`、`sha256`。当前 API 为 `"1.0"`，目录与 NSHP 包清单中的构建号必须一致且至少为 2。

JSON 最多 256 KiB，每个包最多 2 MiB，完整仓库最多 16 MiB，允许 1 至 64 个条目。`tools/catalog.mjs` 使用与宿主相同的公开验签信息。轮换信任根需与宿主版本协同。发布工具核对签名、来源标识、宿主、API、版本、构建号、权限及摘要，再调用 NSH 离线验签。签名只验证来源和内容完整性，代码和权限仍需人工审核。
