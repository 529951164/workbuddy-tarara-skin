# WorkBuddy Dream Skin Preview

这是一个不修改 WorkBuddy 安装包的 macOS 换肤样品。它复用
[Codex Dream Skin Forge](https://github.com/tree0519/Codex-Dream-Skin-Forge)
的主题包机制，通过 WorkBuddy 自带的 CDP 调试开关，把 TapTap Maker 主题
注入一个完全隔离的预览实例。

![TapTap Maker 纸上造梦主题预览](themes/taptap-maker-paper/preview.jpg)

## 安全边界

- 不修改 `/Applications/WorkBuddy.app` 或 `app.asar`。
- 不退出、不重启、不注入当前正在工作的 WorkBuddy。
- 预览数据写入 `~/.workbuddy-skin-preview`，不会读取 `~/.workbuddy`。
- CDP 只绑定 `127.0.0.1`，注入器拒绝非回环 WebSocket 地址。
- 停止时会先校验 PID 身份，不会根据模糊进程名批量结束应用。

## 使用

需要 macOS、`/Applications/WorkBuddy.app` 和 Node.js 22 或更高版本。

```bash
npm run preview:start
npm run preview:light
npm run preview:dark
npm run preview:status
npm run preview:stop
```

`preview:start` 默认跟随 WorkBuddy “设置 > 外观”的浅色/深色选择，切换时不重启隔离实例。
`preview:light` 和 `preview:dark` 是强制模式，用于分别检查纸上造梦和像素发布站主题；
预览命令会构建载荷、启动名为 `WorkBuddy Skin Preview` 的隔离实例，
等待真实 WorkBuddy 页面完成注入，并把验证截图写入：

```text
.runtime/workbuddy-skin-preview.png
```

隔离实例首次启动时没有正常 WorkBuddy 的登录态和历史数据，这是预期行为。

## 修改主题

两个主题包分别位于 `themes/taptap-maker-paper/` 和
`themes/taptap-maker-pixel/`：

```text
background.webp
logo-lockup.png
avatar.png
brand-avatar.png
preview.jpg
theme.json
```

WorkBuddy 的专用布局和语义变量位于 `src/workbuddy-theme.css`，运行逻辑位于
`src/workbuddy-inject.js`。修改后重新执行对应的主题预览命令。

## 验证

```bash
npm run verify
```

这会集中执行构建、单元测试和注入载荷自检，不会启动或停止 WorkBuddy。

## 来源与权利

软件代码沿用上游 MIT 许可，详见 `LICENSE` 和
`THIRD_PARTY_NOTICES.md`。上游主题图片可能包含第三方人物或角色形象；仓库
中的许可不自动授予图片商业分发权。
