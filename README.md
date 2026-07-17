# WorkBuddy Tarara Skin

面向 WorkBuddy 的塔拉拉浅色 / 深色主题。它保留 WorkBuddy 原生侧栏、按钮、
输入框和交互，通过本机回环 CDP 注入主题，不修改官方应用安装包。

> 当前版本已在 macOS WorkBuddy 5.1.7 的隔离预览实例中验证。
> Windows 是最高优先级的下一阶段，正式安装器尚未发布。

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
| Windows 10/11 隔离预览、安装与恢复脚本 | 已实现，需在 Windows WorkBuddy 实机验收 |
| 日常 WorkBuddy 一键安装包 | 规划中 |

当前仓库首先提供安全、可复现的真实 WorkBuddy 预览。隔离预览不会读取正常
WorkBuddy 的账号、历史记录或配置，适合继续开发主题和验证新版本兼容性。

## AI 开箱验收

其他 AI 拿到仓库后，按下面顺序执行即可完成本机验收：

```text
1. 阅读 AGENTS.md、README.md 和 docs/AI_DEPLOY.md。
2. 执行 git status --short 和 node --version，识别操作系统。
3. 运行 npm run verify。
4. macOS 执行 npm run preview:start；Windows 执行
   npm run windows:install -- -Theme auto，然后启动生成的 start-preview.cmd。
5. 执行 npm run preview:status，确认隔离应用、CDP 和注入器状态，并检查截图。
6. 完成后执行 npm run preview:stop；Windows 也可执行 npm run windows:restore。
```

AI 必须报告实际执行的命令、系统和 WorkBuddy 版本、截图绝对路径、正常
WorkBuddy 是否保持运行，以及任何尚未完成的实机验收项。不得只凭构建或单元
测试宣称部署成功。

## 交给 AI

让本机 AI 打开本仓库后先读取 [`AGENTS.md`](AGENTS.md) 和
[`docs/AI_DEPLOY.md`](docs/AI_DEPLOY.md)。也可以直接把下面这段话交给 AI：

```text
请部署并验收这个 WorkBuddy Tarara Skin 仓库。先完整阅读 AGENTS.md 和
docs/AI_DEPLOY.md，识别当前操作系统，再严格执行对应流程。不要修改
WorkBuddy.app、WorkBuddy.exe、app.asar、代码签名或正常用户数据；不要把
尚未实现的 Windows 支持临时拼成危险脚本。完成后报告实际执行命令、验证结果、
预览截图路径、正常 WorkBuddy 是否保持运行，以及停止/恢复方式。
```

## macOS 快速开始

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

## Windows 路线

Windows 预览使用 WorkBuddy 独立配置目录和 loopback CDP，不修改 `WorkBuddy.exe`、
`app.asar` 或正常配置。先安装依赖并执行：

```powershell
npm run windows:install -- -Theme auto
%LOCALAPPDATA%\TararaWorkBuddySkin\start-preview.cmd
```

恢复时执行 `%LOCALAPPDATA%\TararaWorkBuddySkin\restore.cmd`，或运行
`npm run windows:restore`。Windows 10/11 的真实安装路径、截图和恢复流程仍需在
目标 WorkBuddy 版本上验收后才能作为正式发布包。

## 许可与品牌

软件代码使用 [`LICENSE`](LICENSE) 中的 MIT License。塔拉拉、TapTap、WorkBuddy
及相关名称、角色、图片和品牌资产不因 MIT 软件许可而获得额外授权，详见
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。本项目不是腾讯或 WorkBuddy
官方产品。
