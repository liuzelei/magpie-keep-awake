# Magpie 屏幕常亮

macOS 桌面版 Magpie 的本地插件。启用后，只要 Magpie 还在运行，macOS 就会同时阻止屏幕和系统因空闲而睡眠。网关暂停、主窗口关闭并留在菜单栏时，插件照常工作。

## 安装

在 Magpie 打开 **插件 → 发现**，在「已有想装的？」一栏粘贴以下 GitHub 地址，再点 **安装**。

```text
https://github.com/liuzelei/magpie-keep-awake
```

已从 GitHub 安装旧版时，在 **插件 → 已安装** 更新这一个插件。

### 从本地文件夹安装

克隆仓库，或从 GitHub 下载 ZIP 并解压。

```bash
git clone https://github.com/liuzelei/magpie-keep-awake.git
```

在 Magpie 打开 **插件 → 发现**，在「已有想装的？」一栏选择克隆或解压后的插件文件夹，然后点 **安装**。

首次使用 Magpie 插件、尚未安装 Bun 时，可进入插件目录，在终端运行以下命令，再重启 Magpie 桌面应用。

```bash
/Applications/magpie.app/Contents/MacOS/magpie plugin add "$PWD"
```

Magpie 运行时从原路径加载插件。移动目录后，到插件页移除旧路径并重新添加。

## 关闭

在 **插件 → 已安装 → Keep Awake · 屏幕常亮** 停用或移除插件，或者退出 Magpie。屏幕和系统会恢复按 macOS 的空闲计时进入睡眠。重新启用请使用桌面版插件页。

插件只适用于 macOS 上的 Magpie 桌面应用。手动选择睡眠或关闭笔记本盖时，由 macOS 决定睡眠行为。插件只读取当前配置目录内的插件启停状态，并使用 macOS 自带的 `caffeinate`。
