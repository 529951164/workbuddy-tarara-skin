# WorkBuddy Tarara Skin GitHub Publication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the current Tarara-only WorkBuddy skin as a public, AI-readable GitHub repository without claiming unfinished Windows support.

**Architecture:** Keep the shared renderer payload and two Tarara theme packs unchanged. Remove the unused third-party default theme, add human and AI entry documentation, verify once at the end, then publish the existing history as the new repository's `main` branch.

**Tech Stack:** Node.js 22+, Electron CDP, JavaScript, CSS, Markdown, GitHub CLI.

## Global Constraints

- Do not stage unrelated untracked reference images, drafts, or generated asset notes.
- Do not modify the installed WorkBuddy application or the normal user profile.
- Describe Windows as the next priority until a Windows package is implemented and tested on Windows.
- Run the full verification suite once after all edits.

---

### Task 1: Make the repository Tarara-only

**Files:**
- Delete: `themes/pastel-birthday/`
- Modify: `THIRD_PARTY_NOTICES.md`
- Modify: `package.json`

- [ ] Remove the unused `pastel-birthday` theme files from the tracked tree.
- [ ] Replace the old theme notice with code provenance, WorkBuddy/Tarara rights boundaries, and the unofficial-product disclaimer.
- [ ] Rename the package metadata to `workbuddy-tarara-skin` while retaining `private: true`.

### Task 2: Add human and AI entry documentation

**Files:**
- Modify: `README.md`
- Create: `AGENTS.md`
- Create: `docs/AI_DEPLOY.md`

- [ ] Rewrite the README with real theme previews, truthful platform status, macOS commands, safety boundaries, AI entry instructions, and the Windows-first roadmap.
- [ ] Add repository rules that prevent agents from modifying WorkBuddy binaries, normal profiles, or publishing unsupported platform claims.
- [ ] Add an executable deployment checklist for macOS and a fail-closed Windows branch.

### Task 3: Verify and publish

**Files:**
- Modify: `src/workbuddy-theme.css`
- Modify: `src/workbuddy-inject.js`
- Modify: `themes/taptap-maker-paper/theme.json`
- Modify: `themes/taptap-maker-pixel/theme.json`

- [ ] Run `npm run verify` and require 10 passing tests plus payload self-check.
- [ ] Stage only the files listed by this plan and inspect `git diff --cached`.
- [ ] Commit with a Conventional Commit header and a detailed report-friendly body.
- [ ] Create public repository `529951164/workbuddy-tarara-skin`, push the committed history as `main`, and set description and topics.
- [ ] Read the remote repository metadata and README after push to confirm publication.
