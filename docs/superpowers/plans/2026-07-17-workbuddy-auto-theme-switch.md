# WorkBuddy 自动主题切换 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让 `preview:start` 默认跟随 WorkBuddy 外观设置，在浅色与深色 TapTap Maker 皮肤之间实时切换，同时保留两种强制预览命令。

**Architecture:** 构建器把自动模式的两套主题资源序列化到一个自包含载荷；渲染注入器根据 WorkBuddy 根节点/body 的主题 class 与属性选择当前主题，并通过现有 MutationObserver 更新 CSS 变量、背景、Logo 和头像。强制模式只序列化并使用指定主题。

**Tech Stack:** Node.js 22 ESM、Electron CDP、原生 CSS、Node test runner。

## Global Constraints

- 不修改 `/Applications/WorkBuddy.app`、正常 `~/.workbuddy` 或正常 WorkBuddy 进程。
- `preview:start` 默认使用 `auto`；`preview:light` 与 `preview:dark` 是强制模式。
- 无法识别外观时自动回退浅色主题；强制模式忽略外观变化。
- 开发阶段不运行中间测试；所有代码完成后统一运行 `npm run verify`，再做真实隔离预览检查。
- 头像只改变展示层，不修改账号数据或历史会话。

---

### Task 1: 构建双主题载荷

**Files:**
- Modify: `scripts/build.mjs`
- Modify: `src/workbuddy-inject.js`
- Test: `test/build.test.mjs`

**Interfaces:**
- `buildPayload({ root, themeId })` 接受 `auto`、`taptap-maker-paper`、`taptap-maker-pixel`。
- 载荷只保留两个占位符：`/*__WORKBUDDY_CSS__*/ ""` 和 `/*__WORKBUDDY_THEME_BUNDLE__*/ {}`。
- Bundle 结构为 `{ mode, requestedThemeId, themes }`，每个主题值包含 manifest 和 `artDataUrl`、`logoDataUrl`、`avatarDataUrl`。

- [ ] **Step 1: 在 `build.mjs` 增加主题读取函数和模式校验**

  使用固定允许列表 `taptap-maker-paper`、`taptap-maker-pixel`；`auto` 映射到两者，其他值抛出包含主题 ID 的错误。每个 manifest 的图片和预览、Logo、头像都通过 `fs.access`/`fs.readFile` 校验。

- [ ] **Step 2: 修改注入器入口为 CSS 加主题 bundle**

  把 IIFE 参数改为 `(cssText, themeBundle)`，移除单主题的 art/logo/avatar/theme 占位符，并从 `themeBundle.themes` 创建 Blob URL。

- [ ] **Step 3: 扩展构建测试覆盖三种模式**

  顺序构建 `auto`、`taptap-maker-paper`、`taptap-maker-pixel`；断言自动载荷同时包含两套主题 ID 和两个背景 PNG/WebP 数据 URI，强制载荷只包含指定主题，且不存在未解析占位符。

### Task 2: 实现渲染进程实时切换

**Files:**
- Modify: `src/workbuddy-inject.js`
- Modify: `src/workbuddy-theme.css`
- Modify: `test/cdp.test.mjs` only if verification shape changes

**Interfaces:**
- `detectShell()` 返回 `dark` 或 `light`，读取 root/body class、`data-vscode-theme-kind` 和 `data-vscode-theme-name`。
- `ensure()` 每次根据模式选择主题，并更新 `data-workbuddy-skin-mode`、`data-workbuddy-skin-theme`、`data-workbuddy-skin-shell`。
- `window.__WORKBUDDY_DREAM_SKIN_STATE__` 暴露当前 `mode`、`themeId`、`ensure`、`dispose`。

- [ ] **Step 1: 将主题变量应用改为接收当前 manifest**

  把 `applyThemeVariables()` 改为 `applyThemeVariables(themeConfig)`，使用所选主题 colors/presentation，并设置 `--workbuddy-skin-art` 与 `--workbuddy-skin-avatar`。

- [ ] **Step 2: 实现主题选择与品牌资源更新**

  强制模式返回 `requestedThemeId`；自动模式在 `dark` 时返回像素主题，否则返回纸上主题。Logo DOM 只创建一次，主题切换时更新现有图片的 `src`，不重建标题/副标题节点。

- [ ] **Step 3: 扩展 MutationObserver 监听和 dispose 清理**

  继续监听 root/body 的 class 与主题 data 属性；切换后调用 `ensure()`。dispose 时删除新增 data 属性、还原文案、移除品牌节点并 revoke 两套主题的全部 Blob URL。

- [ ] **Step 4: 保持 CSS 使用语义变量**

  不新增图片内置 UI；确认 sidebar、scene、composer、按钮和头像均只引用当前变量，Logo 暗色规则由 `data-workbuddy-skin-shell="dark"` 控制。

### Task 3: 接入预览命令和诊断状态

**Files:**
- Modify: `scripts/start-preview.mjs`
- Modify: `scripts/status-preview.mjs`
- Modify: `scripts/lib/cdp.mjs`
- Modify: `scripts/injector.mjs`
- Modify: `package.json`
- Modify: `README.md`

**Interfaces:**
- `parseThemeId()` 默认返回 `auto`；`--theme` 仍接受三个允许值。
- `verifyInjected()` 返回 `{ marker, mode, themeId, shell, stylePresent }`。
- 预览 ready/status 输出同时提供请求模式和实际主题。

- [ ] **Step 1: 更新默认模式和参数校验**

  将 `WORKBUDDY_SKIN_THEME` 默认值从 `taptap-maker-paper` 改为 `auto`，保留 `preview:light`、`preview:dark`，并让 `preview:start` 启动自动模式。

- [ ] **Step 2: 扩展 CDP 验证结果**

  从根节点读取 `data-workbuddy-skin-mode`，返回实际主题和 shell；注入器 ready 文件保留这些值，便于切换验证。

- [ ] **Step 3: 更新 README 使用说明**

  明确 `preview:start` 跟随设置，强制命令仅用于调试；说明切换不重启隔离实例。

### Task 4: 完成集中验证与真实预览

**Files:**
- Modify: `test/build.test.mjs`
- Modify: `test/preview-runtime.test.mjs` if state fields change
- No application bundle changes

- [ ] **Step 1: 完成全部代码后运行一次整体验证**

  运行 `npm run verify`，期望构建成功、所有测试通过、注入 payload 自检成功。

- [ ] **Step 2: 启动自动模式并记录基线**

  运行 `npm run preview:start`，确认 ready 返回 `mode: auto`，实际 theme 与当前 WorkBuddy 外观一致，记录隔离 PID 和正常 WorkBuddy PID。

- [ ] **Step 3: 在隔离预览设置中切换浅色/深色并通过 CDP 检查**

  确认 PID 不变，根节点实际 theme 在 `taptap-maker-paper` 与 `taptap-maker-pixel` 间变化，背景、Logo、按钮变量和头像 Blob URL 同步变化。

- [ ] **Step 4: 验证强制模式和安全边界**

  分别运行 `npm run preview:light`、`npm run preview:dark`，确认外观变化不会改变强制主题；确认正常 WorkBuddy PID 和 `/Applications/WorkBuddy.app` 修改时间不变。

- [ ] **Step 5: 提交实现变更**

  只提交本功能相关文件，保留工作区中其他未跟踪参考素材不变。
