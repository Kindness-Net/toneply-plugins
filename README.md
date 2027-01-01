# Toneply 插件仓库

这是 Toneply 的默认音乐来源目录。访问目录和安装包无需 GitHub 账号。

在支持在线仓库的版本中，进入「设置」（macOS 为「偏好设置」），在「音乐来源」中打开「插件仓库」。开启「允许联网」后，Toneply 会在打开仓库时读取 Kindness-Net 的签名目录。选择来源，核对版本、联网范围和其他权限，确认后才会下载对应的插件。

## 可用插件

点击来源名称可查看独立的公开源码仓库。安装包按签名目录单独发布，源码主分支可能包含尚未发布的改动。

| 来源 | 版本 | 功能 | 单独下载 |
| --- | --- | --- | --- |
| [网易云音乐](https://github.com/Kindness-Net/toneply-plugin-netease) | 0.1.0 | 浏览公开曲库。账号登录和原生播放需要厂商应用与相应曲目授权，实播待验证 | [42.8 KiB](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/packages/bc2b1207ae079d954e3de1a9923f16656d25baa9a5fce2241692c005f9297006.nshpkg) |
| [酷狗音乐](https://github.com/Kindness-Net/toneply-plugin-kugou) | 0.1.0 | 浏览榜单、歌单、专辑和歌手，前往酷狗官方页面收听 | [13.0 KiB](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/packages/0042e466b12ddd94f802b239d9da37701a1932e72e556f56ec2bd47ba44a23ca.nshpkg) |
| [QQ 音乐](https://github.com/Kindness-Net/toneply-plugin-qqmusic) | 0.1.0 | 浏览榜单、歌单和搜索建议，前往 QQ 音乐官方页面收听 | [14.8 KiB](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/packages/d11a02609305941ad3bce11721e6453e2b89be6d4091a18553599519cd012ed4.nshpkg) |

网易云插件 0.1.0 build 1 的「接入指南」会打开个人开发者页面。需要接入播放服务的厂商请参阅[插件授权说明](https://github.com/Kindness-Net/toneply-plugin-netease#在线播放与授权)。

## 从本机安装

- **单个插件**　选择「从本机安装插件」，打开受信任的 `.nshpkg`，也可直接将文件拖入主窗口。自己的插件也可以通过这个入口安装，文件留在本机。
- **离线目录**　[下载完整插件仓库](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/v1/Toneply-Plugins.toneplyrepo)，选择「打开本地仓库」，选取 `.toneplyrepo` 文件或直接将它拖入主窗口，再选择要安装的插件。离线安装后，访问在线曲库仍需网络。

如果单独下载链接无法打开，可[下载整个仓库的 ZIP](https://github.com/Kindness-Net/toneply-plugins/archive/refs/heads/main.zip)。解压后从 `v1/` 选择离线仓库文件。开发模板在 `sdk/` 下。

正式版只接受由宿主信任的签发者签名的安装包。安装前请核对来源和权限。插件与宿主在同一进程内运行。源码 ZIP 和开发者自行签名的测试包不能直接装入正式版。

## 提交插件

[下载开发模板](https://raw.githubusercontent.com/Kindness-Net/toneply-plugins/main/sdk/Toneply-Music-Source.zip) · [查看插件规范](CONTRIBUTING.md) · [提交收录申请](https://github.com/Kindness-Net/toneply-plugins/issues/new?template=submit-plugin.yml)

在申请表中上传源码 ZIP 或提供固定版本的源码链接。表单和附件公开，请移除凭据和个人资料。维护者审核、验证签名并更新目录后，插件才会出现在官方仓库。只想自己使用时，无需投稿。

## 验证与维护

目录签名、按哈希命名的安装包和离线包可在本地交叉核对。详见[维护说明](MAINTAINERS.md)。
