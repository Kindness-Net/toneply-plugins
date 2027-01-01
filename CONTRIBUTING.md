# 制作和提交音乐来源插件

如果你只想安装已有插件，请回到[本机安装说明](README.md#从本机安装)。向官方目录投稿会公开申请内容和附件。

## 独立音源

[下载独立音源示例](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sdk/sources/Toneply-Isolated-Source.zip)，解压进入 `source`。用 Node.js 18 或更高版本执行 `node --test test.js` 和 `node build.js`。将生成的 `dist/island.toneplysource` 或 `dist/islandwords.toneplysource` 拖到支持多来源的 Toneply 主窗。前者演示模拟账号、歌单、搜索和播放，后者单独演示歌词匹配。它们不需要任何第三方服务账号。请在安装前核对来源和权限。

示例 ZIP 的 SHA-256 为 `632631721eb936179fc895e5ccd71fb105190fd0ac47e7a0521d7caba5100416`。官方签名目录只分发通过审核的 NSH 插件。独立音源使用隔离的运行环境，通过本机文件安装。

## 签名插件

下载 [Toneply 音乐来源模板](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sdk/sources/Toneply-Music-Source.zip)，解压后进入 `music-source`。模板包含可运行的 `Plugin.tsx`、类型声明、清单、测试和本地签名演练说明。它只查询三条虚构记录，不请求权限，不依赖 Toneply 源码。

使用 NSH 0.12 CLI 和 TypeScript 7.1.2，先将 `NSH_TSC` 设为本地编译器可执行文件的绝对路径，然后运行以下命令。

```sh
nsh --offline check
nsh --offline test
```

模板 SHA-256 为 `842a1ca9b2be077837f85f2fff589e9d69ddf6c76ef9cc4ff159eaa0ebe6c0a0`。

## 对接 Toneply API 1.0

| 项目 | 要求 |
| --- | --- |
| 标识 | `nsh.json` 的 `id` 为 `io.github.kiritoxdone.toneply.<key>`。`key` 以小写字母开头，限 32 位小写字母和数字。保留 `local`、`toneply`、`file`、`blob`、`data`、`http`、`https`、`nsh` |
| 入口 | `Plugin.tsx` 默认导出激活函数，检查 `api.runtime === "sources"`，在来源对象声明 `runtime: "sources"` 后调用 `api.register(source)`。卸载时调用返回的注销函数。停用时清除计时器、请求和临时会话，允许重复清理 |
| 目录 | 根据实际能力实现 `toneply.d.ts` 中的可选接口。只提供歌词或封面匹配的来源不需要曲库。歌曲使用稳定 ID，歌单注明 `source`。仅浏览时将收录类型标为 `catalog`。原生播放需要正式授权和可用接口 |
| 性能 | 按需加载，尊重分页上限。请求前检查 `api.online(key)`，把宿主的 `AbortSignal` 传给异步请求，取消后丢弃过期结果。不要后台轮询 |
| 权限 | 仅声明必要的域名、HTTPS 方法和路径。说明文件选择、网页打开等权限用途。不要将凭据、临时签名 URL 或个人路径放进返回的元数据 |
| 发行 | 使用三段式版本号和递增的 `build`，新目录要求构建号至少为 2。每个 `.nshpkg` 最大 2 MiB。升级时保留来源标识，测试升级、停用与卸载 |

完整的类型和方法签名见模板中的 `toneply.d.ts`，打包流程参见模板 README 和 [NSH 扩展包说明](https://nsh.dev/zh-CN/docs/extensions/)。

## 自用和投稿

**本机自用**　受信任的 `.nshpkg` 可以直接拖入 Toneply 主窗口或从本机选取，无需上传。开发时可按模板说明临时签名，在信任该开发根的自建宿主里测试。正式发行版只信任其内置的发布根。保管好私钥，不要在工单中分享。

**公开投稿**　打开[插件收录表单](https://github.com/Kindness-Net/toneply-plugins/issues/new?template=submit-plugin.yml)。提供源码仓库的固定提交链接，或在表单中上传源码 ZIP。提交前检查压缩包，排除 `.git`、`.env`、`.nsh`、构建目录、签名文件、账号、日志和私人路径。说明代码与数据的授权、网络和其他权限、测试方法及支持平台。

维护者会审核来源与授权，检查权限、网络行为和生命周期，复核源码构建与测试结果。通过后，维护者验证发行签名并[发布新目录](MAINTAINERS.md)。投稿附件不会被客户端直接下载或执行。新版本同样需要审核，请在申请中链接上一个版本。
