# AI Release Installation README Design

## Goal

Make the repository README a complete handoff point for users who want a local
AI to install and verify the Tarara skin from a GitHub Release ZIP.

## Structure

- Present the macOS and Windows Release assets as the default installation
  path, with `git clone` retained for development.
- Provide one copyable Chinese prompt that tells an AI to detect the host OS,
  download the matching asset, read the safety documents, run verification,
  start the isolated preview, inspect status and screenshots, and report the
  recovery command.
- Keep explicit macOS and Windows command blocks so both users and agents can
  audit the requested actions.
- State clearly that this workflow does not modify the installed WorkBuddy
  application, package files, code signature, normal profile, or active normal
  instance.

## Platform Commands

- macOS: `npm run verify`, `npm run preview:start`, `npm run preview:status`,
  and `npm run preview:stop`.
- Windows: `npm run verify`, `npm run windows:install -- -Theme auto`, the
  generated `start-preview.cmd`, `npm run preview:status`, and
  `npm run windows:restore`.

## Verification

- Check all links, asset names, commands, and platform claims against the
  current releases and deployment scripts.
- Run `npm run verify` once after all documentation edits.
- Confirm only task-related documentation is committed.
