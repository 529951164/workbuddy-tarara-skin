# AI Deployment Guide

This guide is the fail-closed entry point for a local coding agent asked to
deploy or inspect WorkBuddy Tarara Skin.

## Required Outcome

The agent must identify the host platform, use only a supported workflow,
preserve the installed WorkBuddy application and normal profile, and report
real verification evidence. A plan or an unverified code edit is not a
successful deployment.

## 1. Read and Inspect

From the repository root:

```bash
git status --short
node --version
```

Read `README.md`, `AGENTS.md`, `package.json`, and the scripts that will be run.
Do not stage, delete, or publish unrelated untracked files.

## 2. Detect the Platform

- macOS: continue with the isolated preview workflow below.
- Windows: use the isolated PowerShell installer and restore workflow below.
- Other systems: report unsupported without modifying WorkBuddy.

## 3. macOS Preflight

Confirm that the expected application exists and record the normal instance
without changing it:

```bash
test -x /Applications/WorkBuddy.app/Contents/MacOS/Electron
pgrep -f '^/Applications/WorkBuddy.app/Contents/MacOS/Electron$' || true
npm run verify
```

The verification must finish with 11 passing tests and a successful payload
self-check. If Node.js is older than 22, report the missing prerequisite; do
not install an untrusted runtime automatically.

## 4. Start and Inspect the Preview

```bash
npm run preview:start
npm run preview:status
```

Success requires `active: true`, `appAlive: true`, `cdpAlive: true`, and
`injectorAlive: true`. Inspect the generated image at:

```text
.runtime/workbuddy-skin-preview.png
```

Confirm that native navigation and the composer remain visible, the Tarara
artwork does not block interaction, and the normal WorkBuddy PID recorded in
preflight is unchanged.

Use these only when a forced appearance is required:

```bash
npm run preview:light
npm run preview:dark
```

## 5. Stop

```bash
npm run preview:stop
npm run preview:status
```

The stop command may terminate only the recorded isolated app and injector
whose identities still match. It must not terminate the normal WorkBuddy.

## Windows Workflow

From PowerShell on Windows 10/11:

```powershell
npm run verify
npm run windows:install -- -Theme auto
& "$env:LOCALAPPDATA\TararaWorkBuddySkin\start-preview.cmd"
npm run preview:status
npm run windows:restore
```

The installer discovers the WorkBuddy executable from standard per-user or
machine locations, uses an isolated `%LOCALAPPDATA%\TararaWorkBuddySkin` profile,
and validates the recorded executable, injector, and loopback CDP port before
stopping anything. It never edits `WorkBuddy.exe`, `app.asar`, installation
files, or the normal WorkBuddy profile. A real Windows screenshot and restore
run are still required before claiming a release is fully verified.

## Final Report

Include:

- detected OS, WorkBuddy version, and Node.js version;
- commands actually executed;
- verification and preview status output;
- absolute screenshot path when a preview was started;
- whether the normal WorkBuddy PID remained unchanged;
- the exact stop or recovery command;
- any unsupported or unverified requirement.
