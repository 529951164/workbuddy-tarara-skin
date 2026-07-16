# WorkBuddy 自动主题切换设计

## 目标

让 TapTap Maker 的两套 WorkBuddy 皮肤跟随应用“设置 > 外观”实时切换：

- 浅色外观使用 `taptap-maker-paper`。
- 深色外观使用 `taptap-maker-pixel`。
- 切换过程不重启 WorkBuddy，不重新启动注入器，不修改账号数据。
- `preview:start` 默认自动跟随；`preview:light` 与 `preview:dark` 保留为调试用强制模式。

## 方案比较

### 方案 A：单载荷内置双主题并在渲染进程切换（采用）

构建阶段把两套 manifest、背景、Logo 和头像都嵌入同一个载荷。注入器监听
WorkBuddy 根节点与 `body` 的主题 class/属性，检测到外观变化后立即切换 CSS 变量、
背景 Blob URL、Logo 和头像。

优点是无重启、无跨进程延迟，切换与 WorkBuddy 原生界面同步；载荷增加约数百 KB，
对本地预览可忽略。

### 方案 B：Node 注入器检测外观后重新构建并注入

保持单主题载荷，由外部注入器检测主题变化，再构建并重新注入另一套载荷。
资源占用略低，但需要跨 CDP 轮询、文件重建和状态恢复，切换更慢且复杂度更高。

### 方案 C：只使用 CSS 媒体查询

通过 `prefers-color-scheme` 切换颜色。它不能可靠反映 WorkBuddy 内部的显式外观设置，
也不能完整管理两套背景、Logo 和头像，因此不满足需求。

## 架构

### 构建层

`buildPayload` 支持三种模式：

- `auto`：嵌入浅色和深色两套主题。
- `taptap-maker-paper`：只嵌入浅色主题并强制使用。
- `taptap-maker-pixel`：只嵌入深色主题并强制使用。

主题资源统一序列化为结构化对象，避免为每种图片增加新的字符串占位符。

### 渲染层

注入器维护 `mode`、当前主题 ID 和每套主题的 Blob URL。主题选择规则为：

1. 强制模式始终使用指定主题。
2. 自动模式读取 WorkBuddy 根节点和 `body` 的主题 class、
   `data-vscode-theme-kind` 与 `data-vscode-theme-name`。
3. 检测为深色时选择像素发布站，否则选择纸上造梦。

现有 `MutationObserver` 同时监听根节点和 `body` 的主题属性。切换只更新变量与资源 URL，
保留当前会话、输入内容和页面位置。品牌节点存在时更新图片，不重复创建 DOM。

### 状态与诊断

根节点公开以下标记：

- `data-workbuddy-skin-mode`：`auto` 或 `forced`。
- `data-workbuddy-skin-theme`：当前实际显示的主题 ID。
- `data-workbuddy-skin-shell`：`light` 或 `dark`。

预览状态记录请求模式；注入验证同时返回模式与实际主题，便于截图和测试确认。

## 错误处理

- 自动载荷缺少任一主题资源时构建失败，不生成半完整预览。
- 无法识别外观时回退浅色主题，与 WorkBuddy 的默认行为一致。
- 强制模式不受应用外观变化影响。
- dispose 时恢复原始文案、移除标记并释放两套主题的全部 Blob URL。

## 验证

开发完成后集中执行一次完整验证：

- 构建自动、强制浅色和强制深色载荷。
- 验证自动载荷包含两套主题资源且无未解析占位符。
- 在隔离 WorkBuddy 中切换“浅色 / 深色”，确认背景、Logo、颜色和头像同步变化。
- 确认切换不改变隔离应用 PID，正常 WorkBuddy PID 也保持不变。
- 检查 AI 回复头像在两种外观下继续使用塔拉拉头像。
