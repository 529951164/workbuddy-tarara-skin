# WorkBuddy Dream Skin Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and open an isolated WorkBuddy skin preview using Forge's existing `pastel-birthday` theme without modifying the installed app or active profile.

**Architecture:** A source-first renderer payload embeds one Forge theme and WorkBuddy-specific CSS. A loopback-only CDP injector applies it to a separately launched WorkBuddy instance whose configuration and user data live under `~/.workbuddy-skin-preview`.

**Tech Stack:** Node.js 22+, Electron/Chromium CDP, JavaScript, CSS, macOS process tools.

## Global Constraints

- Do not modify `/Applications/WorkBuddy.app` or `app.asar`.
- Do not stop, restart, inspect secrets from, or inject into the normal WorkBuddy instance.
- Bind CDP to `127.0.0.1` and reject non-loopback debugger URLs.
- Reuse the unmodified Forge `pastel-birthday` artwork and preserve its MIT notice.
- Complete implementation before running one consolidated verification pass.

---

### Task 1: Theme Pack And Renderer Payload

**Files:**
- Create: `themes/pastel-birthday/background.webp`
- Create: `themes/pastel-birthday/preview.jpg`
- Create: `themes/pastel-birthday/theme.json`
- Create: `src/workbuddy-theme.css`
- Create: `src/workbuddy-inject.js`
- Create: `scripts/build.mjs`
- Create: `LICENSE`
- Create: `THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Produces: `buildPayload({ root, themeId }): Promise<{ outputPath, bytes }>`
- Produces: `dist/workbuddy-renderer-inject.js`, a self-installing renderer script.

- [ ] Copy the unmodified Forge theme assets and license into the project.
- [ ] Implement semantic WorkBuddy CSS for Light and Dark shell markers.
- [ ] Implement idempotent install, DOM compatibility checks, mutation recovery, and disposal.
- [ ] Embed CSS, image data, and manifest into a self-contained distribution payload.

### Task 2: Loopback CDP Injector

**Files:**
- Create: `scripts/lib/cdp.mjs`
- Create: `scripts/injector.mjs`

**Interfaces:**
- Produces: `validateDebuggerUrl(target, port): string`.
- Produces: `isWorkBuddyTarget(target): boolean`.
- Produces: `injectOnce({ port, payloadPath, timeoutMs, screenshot }): Promise<object>`.
- Consumes: `dist/workbuddy-renderer-inject.js` from Task 1.

- [ ] Implement a request/response CDP WebSocket session with bounded timeouts.
- [ ] Filter page targets to WorkBuddy's packaged renderer URL.
- [ ] Verify `#root` and `.teams-container` before evaluating the payload.
- [ ] Add watch, once, verify, remove, and screenshot modes.

### Task 3: Isolated Preview Lifecycle

**Files:**
- Create: `scripts/lib/preview-runtime.mjs`
- Create: `scripts/start-preview.mjs`
- Create: `scripts/status-preview.mjs`
- Create: `scripts/stop-preview.mjs`

**Interfaces:**
- Produces: `createPreviewEnvironment({ home, port }): object`.
- Produces: `isExpectedProcess(pid, expected): Promise<boolean>`.
- Produces: `.runtime/preview-state.json` with app PID, injector PID, port, and paths.
- Consumes: `injector.mjs --watch` from Task 2.

- [ ] Build an environment that explicitly isolates config, user data, instance name, and CDP.
- [ ] Launch WorkBuddy directly with `--remote-debugging-address=127.0.0.1`.
- [ ] Wait for verified injection before reporting success and persist state atomically.
- [ ] Implement status without enumerating unrelated process arguments.
- [ ] Implement stop with PID identity validation and stale-state handling.

### Task 4: Operator Surface And Consolidated Verification

**Files:**
- Modify: `package.json`
- Create: `README.md`
- Replace: `test/runtime.test.cjs`
- Replace: `test/build.test.mjs`
- Replace: `test/installer.test.mjs`

**Interfaces:**
- Produces commands: `npm run build`, `npm run preview:start`, `npm run preview:status`, `npm run preview:stop`, and `npm run verify`.

- [ ] Document normal usage, isolation guarantees, limitations, and cleanup.
- [ ] Add focused tests for build output, URL/target validation, environment isolation, and PID identity rejection.
- [ ] Run `npm run verify` once after implementation is complete.
- [ ] Record the current normal WorkBuddy PID, launch the isolated preview, verify the injection marker and screenshot, and confirm the normal PID is unchanged.
- [ ] Commit implementation with validation evidence in the commit body.
