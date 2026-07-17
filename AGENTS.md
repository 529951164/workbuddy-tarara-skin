# Repository Agent Instructions

## Purpose

This repository builds and previews the Tarara light and dark themes against
the real WorkBuddy renderer. Preserve WorkBuddy's native DOM and interactions;
the artwork is a background layer, not a flattened UI screenshot.

## Start Here

1. Read `README.md` and `docs/AI_DEPLOY.md` completely.
2. Inspect `git status` before changing files. Preserve unrelated user changes.
3. Detect the host OS before running platform commands.
4. Treat the platform support table in `README.md` as authoritative.

## Safety Rules

- Never modify WorkBuddy binaries, `WorkBuddy.app`, `WorkBuddy.exe`, `app.asar`,
  code signatures, system security settings, or the normal WorkBuddy profile.
- Never stop or restart a normal WorkBuddy instance unless the user explicitly
  authorizes that exact action. The current preview workflow does not need it.
- Bind CDP only to loopback and reject renderer targets that do not match the
  packaged WorkBuddy renderer.
- Do not upload user credentials, conversations, local logs, absolute private
  paths, or untracked reference files.
- Do not claim Windows support until the Windows install, restore, and live
  screenshot workflow exists and has been verified on Windows.
- Tarara and TapTap assets are not covered by the MIT software license. Keep
  the rights notice intact.

## Development Workflow

- Prefer existing helpers in `scripts/` and the two manifests in `themes/`.
- Keep theme-specific composition in `theme.json`; keep shared WorkBuddy layout
  behavior in `src/workbuddy-theme.css`.
- Use `apply_patch` for manual text edits.
- Do not add generated runtime files from `dist/`, `.runtime/`, or
  `.superpowers/`.
- Run development work first, then execute `npm run verify` once as the final
  consolidated verification unless the user requests a different cadence.
- The expected suite currently reports 10 passing tests and a successful
  payload self-check.

## Platform Behavior

### macOS

Use the isolated preview commands documented in `README.md`. Record the normal
WorkBuddy PID before launching a preview and confirm it remains unchanged.

### Windows

Windows packaging is not implemented yet. Do not translate macOS scripts ad
hoc, patch the installed application, or claim deployment success. Collect
non-sensitive installation metadata only when the user asks for Windows porting.

## Git

- Stage only task-related files in a dirty worktree.
- Use Conventional Commits with a report-friendly body describing behavior,
  design decisions, risk reduction, and verification.
- Do not remove or rewrite user-owned changes.
