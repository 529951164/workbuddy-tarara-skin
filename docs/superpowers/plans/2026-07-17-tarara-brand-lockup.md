# Tarara Brand Lockup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the top-left TapTap Maker company logo with a Tarara avatar and `TARARA` character lockup in both themes.

**Architecture:** Reuse each theme's existing avatar Blob URL as the brand image, so the logo follows light/dark theme resources without adding assets. Render a compact horizontal lockup in the existing native logo row and keep all other branding surfaces unchanged.

**Tech Stack:** JavaScript DOM injection, CSS, Node.js test runner.

## Global Constraints

- Remove all visible `TapTap 制造 / TAPTAP MAKER` text from the top-left lockup.
- Show a circular Tarara avatar followed by `TARARA`.
- Do not change account data, chat avatars, background artwork, or automatic light/dark switching.
- Complete implementation before running one consolidated `npm run verify`.

---

### Task 1: Replace the top-left brand lockup

**Files:**
- Modify: `src/workbuddy-inject.js`
- Modify: `src/workbuddy-theme.css`
- Modify: `test/build.test.mjs`

**Interfaces:**
- Consumes: `resources.avatarUrl` from the active theme bundle.
- Produces: `#workbuddy-maker-brand` containing one `img` and one `strong` with text `TARARA`.

- [ ] **Step 1: Update the injected DOM**

  Set the brand aria label and image alt to `Tarara`, use `resources.avatarUrl`, append `<strong>TARARA</strong>`, and update the existing image source when the active theme changes.

- [ ] **Step 2: Update the lockup CSS**

  Use a horizontal flex row, a stable 42px circular avatar with accent border, and a compact 18px `TARARA` label. Remove the company-logo blend-mode and subtitle rules.

- [ ] **Step 3: Add payload assertions**

  Assert the built payload contains `TARARA` and does not contain the old injected aria label or subtitle assignment.

- [ ] **Step 4: Verify and preview**

  Run `npm run verify`, restart only the isolated auto preview, inspect the top-left DOM and screenshot, and confirm normal WorkBuddy remains running.

- [ ] **Step 5: Commit**

  Commit only the lockup implementation, test, and this plan; leave unrelated untracked reference assets untouched.
