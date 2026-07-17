# WorkBuddy Tarara Skin

面向 WorkBuddy 的塔拉拉浅色 / 深色主题。它保留 WorkBuddy 原生侧栏、按钮、
输入框和交互，通过本机回环 CDP 注入主题，不修改官方应用安装包。

> macOS 和 Windows 均已提供 Release ZIP。macOS 已在 WorkBuddy 5.1.7 的
> 隔离预览实例中验证；Windows 已实现，仍需在目标电脑完成实机验收。
> 两个平台目前都是隔离预览，不是修改日常 WorkBuddy 的正式安装器。

## 实机预览

以下截图来自真实的隔离 WorkBuddy 窗口，侧栏、欢迎区、建议卡和输入框都是
WorkBuddy 原生界面，不是拼接的静态 UI 效果图。

<p align="center">
  <img src="docs/previews/workbuddy-tarara-light.png" alt="塔拉拉纸上造梦浅色 WorkBuddy 实机预览" width="49%">
  <img src="docs/previews/workbuddy-tarara-dark.png" alt="塔拉拉像素发布站深色 WorkBuddy 实机预览" width="49%">
</p>

## 当前状态

| 能力 | 状态 |
| --- | --- |
| 塔拉拉浅色主题 | 已完成 |
| 塔拉拉深色主题 | 已完成 |
| 跟随 WorkBuddy 外观自动切换 | 已完成 |
| macOS 隔离预览 | 已验证 |
| Windows 10/11 隔离预览 | 已实现，需在 Windows WorkBuddy 实机验收 |

当前仓库首先提供安全、可复现的真实 WorkBuddy 预览。隔离预览不会读取正常
WorkBuddy 的账号、历史记录或配置，适合继续开发主题和验证新版本兼容性。

## 交给 AI 安装（推荐）

要求本机已安装 WorkBuddy 和 Node.js 22 或更高版本。根据电脑系统下载对应 ZIP：

| 系统 | Release | 直接下载 |
| --- | --- | --- |
| macOS | [`v0.2.0-macos-preview`](https://github.com/529951164/workbuddy-tarara-skin/releases/tag/v0.2.0-macos-preview) | [`workbuddy-tarara-skin-macos.zip`](https://github.com/529951164/workbuddy-tarara-skin/releases/download/v0.2.0-macos-preview/workbuddy-tarara-skin-macos.zip) |
| Windows 10/11 | [`v0.2.0-windows-preview`](https://github.com/529951164/workbuddy-tarara-skin/releases/tag/v0.2.0-windows-preview) | [`workbuddy-tarara-skin.zip`](https://github.com/529951164/workbuddy-tarara-skin/releases/download/v0.2.0-windows-preview/workbuddy-tarara-skin.zip) |

把下面整段话交给本机 AI；AI 应自行下载、解压、安装并返回验收结果：

```text
请为我安装并验收 WorkBuddy Tarara Skin。先识别当前操作系统，然后从
https://github.com/529951164/workbuddy-tarara-skin/releases 下载对应的
macOS 或 Windows ZIP 并解压到独立目录。

解压后完整阅读 AGENTS.md、README.md、docs/AI_DEPLOY.md 和 package.json，
再严格执行对应平台流程。Node.js 必须为 22 或更高版本；不要修改
WorkBuddy.app、WorkBuddy.exe、app.asar、代码签名、正常 WorkBuddy 配置或
用户数据，也不要退出或重启正在工作的正常 WorkBuddy。

macOS：
1. 记录正常 WorkBuddy PID，运行 npm run verify。
2. 运行 npm run preview:start，再运行 npm run preview:status。
3. 检查 .runtime/workbuddy-skin-preview.png，确认主题、原生导航和输入框正常，
   且正常 WorkBuddy PID 未变化。
4. 验收后运行 npm run preview:stop 和 npm run preview:status。

Windows 10/11：
1. 运行 npm run verify。
2. 运行 npm run windows:install -- -Theme auto。
3. 在 PowerShell 执行 & "$env:LOCALAPPDATA\TararaWorkBuddySkin\start-preview.cmd"，
   再运行 npm run preview:status。
4. 检查 .runtime\workbuddy-skin-preview.png，确认主题和原生交互正常。
5. 验收后运行 npm run windows:restore。

最后报告操作系统、WorkBuddy 与 Node.js 版本、实际执行命令、verify 和 status
结果、截图绝对路径、正常 WorkBuddy 是否保持不变，以及停止或恢复命令。
```

ZIP 不包含 `.git`、`.runtime`、账号、历史记录或用户 WorkBuddy 数据。AI 不得
只凭构建或单元测试宣称安装成功，必须检查运行状态和真实预览截图。

## macOS 开发者快速开始

要求：

- macOS
- `/Applications/WorkBuddy.app`
- Node.js 22 或更高版本

```bash
git clone https://github.com/529951164/workbuddy-tarara-skin.git
cd workbuddy-tarara-skin
npm run preview:start
```

`preview:start` 默认跟随隔离 WorkBuddy 的“设置 > 外观”在浅色和深色主题间切换。
也可以强制预览某一主题：

```bash
npm run preview:light
npm run preview:dark
npm run preview:status
npm run preview:stop
```

截图会写入：

```text
.runtime/workbuddy-skin-preview.png
```

首次启动的隔离实例没有正常 WorkBuddy 的登录态和历史数据，这是预期行为。

## 验证

完成一批修改后集中运行：

```bash
npm run verify
```

该命令会构建自动主题载荷、运行测试并检查自包含注入脚本，不会启动或停止正常
WorkBuddy。

## 主题结构

```text
themes/
├── taptap-maker-paper/
│   ├── background.webp
│   ├── avatar.png
│   ├── brand-avatar.png
│   ├── preview.jpg
│   └── theme.json
└── taptap-maker-pixel/
    └── ...
```

WorkBuddy 专用样式位于 `src/workbuddy-theme.css`，DOM 注入与自动主题切换位于
`src/workbuddy-inject.js`。构建器会把两套主题资源编码成一个自包含载荷。

## 安全边界

- 不修改 WorkBuddy 官方应用、`app.asar` 或代码签名。
- 不退出、不重启、不注入当前正在工作的正常 WorkBuddy。
- 预览数据位于 `~/.workbuddy-skin-preview`，不会读取 `~/.workbuddy`。
- CDP 只绑定 `127.0.0.1`，并拒绝非回环 WebSocket 地址。
- 停止进程前校验 PID、可执行文件和命令行身份。
- 不使用整张 UI 截图覆盖原生界面。

CDP 本身能力较高且没有同用户认证。预览期间只运行可信本机软件，完成后执行
`npm run preview:stop`。

## Windows 快速开始

Windows 预览使用 WorkBuddy 独立配置目录和 loopback CDP，不修改 `WorkBuddy.exe`、
`app.asar` 或正常配置。AI 在仓库根目录直接执行：

```powershell
npm run verify
npm run windows:install -- -Theme auto
& "$env:LOCALAPPDATA\TararaWorkBuddySkin\start-preview.cmd"
npm run preview:status
```

需要停止并恢复隔离预览状态时执行：

```powershell
npm run windows:restore
```

预览使用独立配置目录；不需要安装包，也不需要修改 WorkBuddy 安装目录。

## 许可与品牌

软件代码使用 [`LICENSE`](LICENSE) 中的 MIT License。塔拉拉、TapTap、WorkBuddy
及相关名称、角色、图片和品牌资产不因 MIT 软件许可而获得额外授权，详见
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。本项目不是腾讯或 WorkBuddy
官方产品。
