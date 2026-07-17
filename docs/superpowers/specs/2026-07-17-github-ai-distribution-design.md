# WorkBuddy Tarara Skin GitHub 与 AI 分发设计

## 目标

将当前塔拉拉 WorkBuddy 皮肤发布为公开 GitHub 项目
`529951164/workbuddy-tarara-skin`。仓库应让开发者和本机 AI 能快速理解能力边界、
运行真实 WorkBuddy 隔离预览、验证结果并安全停止，不修改官方应用安装包或日常用户数据。

## 发布边界

- 首次发布只声明已经验证的 macOS 隔离预览能力。
- Windows 是最高优先级的下一阶段，但在安装、恢复和真机验证完成前不声明支持。
- 仓库仅保留塔拉拉浅色与深色运行主题，移除旧的 `pastel-birthday` 默认主题。
- 不上传工作区中未跟踪的乌萨奇参考图、草稿、临时生图清单和运行日志。
- 不修改 `/Applications/WorkBuddy.app`、`app.asar` 或正常 `~/.workbuddy`。

## AI 入口

- `README.md`：面向用户，说明效果、当前状态、快速开始、安全边界和路线图。
- `AGENTS.md`：面向进入仓库的编码代理，规定先读文档、识别平台、禁止越界操作和最终验证方式。
- `docs/AI_DEPLOY.md`：面向部署代理，提供可直接执行的 macOS 预览、状态、停止与验收流程；Windows 环境必须明确报告当前缺少安装器，不得临时修改 WorkBuddy 二进制。

## GitHub 项目

- 仓库：`529951164/workbuddy-tarara-skin`
- 可见性：public
- 默认分支：`main`
- 主题标签：`workbuddy`、`tarara`、`theme`、`electron`、`cdp`、`taptap`
- 首次发布不创建 Release；Windows 与 macOS 客户包完成后再建立版本化 Release。

## 验证

发布前只进行一次集中验证：构建自动主题载荷、执行全部 Node 测试、检查注入载荷，随后检查 Git 暂存范围只包含本次公开文件。
