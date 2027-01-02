# Toneply 插件仓库

这是 Toneply 的默认音乐来源目录。访问目录和安装包无需 GitHub 账号。

**支持同时启用多个音乐来源的客户端请使用 [`sources/`](sources/)**。新旧客户端的版本号都可能显示为 0.1.0，插件 API 也都是 1.0。应用内的「插件仓库」会自动打开适合当前客户端的目录。早期发布的客户端请使用[旧版 0.1.0 目录](#旧版-010-目录)。

进入「设置」（macOS 为「偏好设置」），在「音乐来源」中打开「插件仓库」。开启「允许联网」后，Toneply 会读取 Kindness-Net 的签名目录。核对来源名称、版本、联网范围和其他权限，确认后才会下载对应的插件。首次安装会自动启用该来源。已有启用的来源时，新装的来源默认停用，可在「音乐来源」中手动启用。

## 可用插件

新目录使用 `sources` 运行时。当前已发布插件为 `0.1.0 build 3`（需要 Toneply `0.1.2` 及以上版本）。点击来源名称可查看独立的公开源码仓库，源码主分支可能包含尚未发布的改动。

| 来源 | 功能 |
| --- | --- |
| [网易云音乐](https://github.com/Kindness-Net/toneply-plugin-netease) | 浏览公开曲库与评论；连接获准的厂商应用并扫码后支持音质选择、逐字/逐行歌词与个人曲库。详见[插件授权说明](https://github.com/Kindness-Net/toneply-plugin-netease#在线播放与授权) |
| [酷狗音乐](https://github.com/Kindness-Net/toneply-plugin-kugou) | 浏览榜单、歌单、专辑、歌手、有声节目与评论；扫码后支持个人歌单、每日推荐、电台、歌词和音质播放 |
| [QQ 音乐](https://github.com/Kindness-Net/toneply-plugin-qqmusic) | 浏览榜单、歌单、专辑、歌手与评论；QQ 或微信扫码后支持个人歌单、每日推荐、私人 FM、歌词和音质播放 |

## 从本机安装

- **单个插件**　选择「从本机安装插件」，打开受信任的 `.nshpkg`，也可直接将文件拖入主窗口。新客户端需要适配 `sources` 的插件，构建号至少为 2。
- **独立音源**　新客户端也支持从本机选择或拖入 `.toneplysource` 文件。此类文件不在本仓库的签名目录内，安装前请核对文件来源和请求的权限。
- **离线目录**　[下载完整插件仓库](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sources/Toneply-Plugins.toneplyrepo)，选择「打开本地仓库」，选取 `.toneplyrepo` 文件或直接将它拖入主窗口，再选择要安装的插件。离线安装后，访问在线曲库仍需网络。

如果下载链接无法打开，可[下载整个仓库的 ZIP](https://github.com/Kindness-Net/toneply-plugins/archive/refs/heads/main.zip)。解压后从 `sources/` 选择离线仓库文件。若应用提示不兼容，请在应用内打开官方仓库，重新获取与当前客户端匹配的插件。

本仓库分发的 NSH 插件与应用共享运行权限。正式版只接受由宿主信任的签发者签名的 `.nshpkg`。源码 ZIP 和开发者自行签名的 NSH 测试包不能直接装入正式版。

### 下载单个签名包

[网易云音乐](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sources/packages/ca8225c88b7a0b8b71625be980e39dfd974621968116324974398520158ccd69.nshpkg) · [酷狗音乐](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sources/packages/3662032a1fbe63cc3016b3a59bed5a3a4524d264837bbd113f133f67d751ae81.nshpkg) · [QQ 音乐](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sources/packages/6be3b3ce3acb302bd2130086b21635066c98cdda38633ecda4f976f31b7d1d2f.nshpkg)

完整离线目录的 SHA-256 为 `7ac432d803967bcee65e48f4193c67d9cc6f7fde4dfd71665e36cfb690727951`。三家使用的是同一批签名包。应用会在执行前检查签名和宿主标识。

## 旧版 0.1.0 目录

已发布的旧客户端仍使用 [`v1/`](v1/)。以下文件只适用于旧客户端。两个渠道的目录和安装包不能混用。

[旧版离线仓库](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/Toneply-Plugins.toneplyrepo) · [网易云音乐](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/packages/bc2b1207ae079d954e3de1a9923f16656d25baa9a5fce2241692c005f9297006.nshpkg) · [酷狗音乐](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/packages/0042e466b12ddd94f802b239d9da37701a1932e72e556f56ec2bd47ba44a23ca.nshpkg) · [QQ 音乐](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/packages/d11a02609305941ad3bce11721e6453e2b89be6d4091a18553599519cd012ed4.nshpkg)

网易云插件 0.1.0 build 1 的「接入指南」会打开个人开发者页面。需要接入播放服务的厂商请参阅[插件授权说明](https://github.com/Kindness-Net/toneply-plugin-netease#在线播放与授权)。

## 提交插件

[签名 NSH 插件模板](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sdk/sources/Toneply-Music-Source.zip) · [独立音源示例](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sdk/sources/Toneply-Isolated-Source.zip) · [查看插件规范](CONTRIBUTING.md) · [提交收录申请](https://github.com/Kindness-Net/toneply-plugins/issues/new?template=submit-plugin.yml)

在申请表中上传源码 ZIP 或提供固定版本的源码链接。表单和附件公开，请移除凭据和个人资料。维护者审核、验证签名并更新目录后，插件才会出现在官方仓库。只想自己使用时，无需投稿。

## 验证与维护

目录签名、按哈希命名的安装包和离线包可在本地交叉核对。详见[维护说明](MAINTAINERS.md)。
