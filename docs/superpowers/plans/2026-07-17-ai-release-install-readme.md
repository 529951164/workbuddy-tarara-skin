# AI Release Installation README Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Release ZIP installation by a local AI the primary documented onboarding path for macOS and Windows.

**Architecture:** Keep `README.md` as the user-facing entry point and `docs/AI_DEPLOY.md` as the agent safety checklist. Link the two platform-specific GitHub assets directly, provide an auditable AI prompt, and preserve isolated preview and recovery boundaries.

**Tech Stack:** Markdown, npm scripts, GitHub Releases, macOS shell, Windows PowerShell

## Global Constraints

- Node.js 22 or newer is required.
- Never modify WorkBuddy application binaries, package files, signatures, or normal profile data.
- macOS is verified; Windows remains implemented but requires target-machine acceptance.

---

### Task 1: Document AI-first installation

**Files:**
- Modify: `README.md`
- Modify: `docs/AI_DEPLOY.md`

**Interfaces:**
- Consumes: GitHub Release assets and existing npm scripts.
- Produces: Copyable AI instructions plus auditable platform command blocks.

- [ ] **Step 1: Add the Release download table and AI handoff prompt**

Include exact macOS and Windows asset links, prerequisites, OS detection,
verification, preview startup, status checks, screenshot review, and recovery.

- [ ] **Step 2: Align platform quick-start commands**

Use `preview:start` / `preview:stop` on macOS and
`windows:install` / `windows:restore` on Windows.

- [ ] **Step 3: Refresh deployment verification count**

Change the expected automated result from 10 to 11 passing tests.

- [ ] **Step 4: Verify documentation and repository**

Run: `npm run verify`

Expected: 11 tests pass and the payload self-check succeeds.

- [ ] **Step 5: Commit and push**

Stage only the README, deployment guide, design, and plan documents. Use a
Conventional Commit with verification evidence, then push `main`.
