# WorkBuddy Dream Skin Preview Design

## Goal

Build a runnable macOS WorkBuddy skin preview using the existing
`pastel-birthday` theme from Codex Dream Skin Forge. The preview must not
modify `/Applications/WorkBuddy.app`, its `app.asar`, or the user's currently
running WorkBuddy instance.

## Chosen Approach

The preview launches a second, isolated WorkBuddy instance and injects the
skin through the Chrome DevTools Protocol (CDP). WorkBuddy 5.1.7 natively
supports `WORKBUDDY_REMOTE_DEBUGGING_PORT`, so the launcher does not patch the
application bundle.

Two alternatives were rejected for this sample:

- A static HTML mockup would not validate the real WorkBuddy DOM.
- Taking over the normal WorkBuddy profile would require stopping the user's
  active work and would make process cleanup riskier.

## Isolation

The launcher sets all of the following values explicitly:

- `WORKBUDDY_INSTANCE_NUMBER=skin-preview`
- `WORKBUDDY_CONFIG_DIR=~/.workbuddy-skin-preview`
- `WORKBUDDY_USER_DATA_DIR=~/.workbuddy-skin-preview/app`
- `WORKBUDDY_REMOTE_DEBUGGING_PORT=<available loopback port>`
- `--remote-debugging-address=127.0.0.1`

The normal `~/.workbuddy` directory is never read, copied, or modified by the
preview tooling.

## Components

### Theme Pack

`themes/pastel-birthday/` contains the unmodified Forge artwork, preview, and
theme manifest. The project retains the upstream MIT license and a notice
identifying the source repository.

### Renderer Payload

The build embeds the theme image, manifest, and WorkBuddy-specific CSS into a
single JavaScript payload. The payload:

- applies semantic `--cb-*`, `--wb-*`, and `--vscode-*` variables;
- adds the artwork behind WorkBuddy's native interface;
- keeps sidebars, editors, dialogs, and inputs legible with translucent
  surfaces;
- follows WorkBuddy's Light/Dark marker while retaining the theme identity;
- observes React DOM changes and reapplies only idempotent style state;
- removes all injected state when asked to dispose.

It does not replace native controls, generate fake application UI, read user
content, or submit actions.

### CDP Injector

The injector connects only to `127.0.0.1` and rejects non-loopback WebSocket
URLs. A target is accepted only when it is a page target whose URL points to
WorkBuddy's packaged `renderer/index.html`; it then verifies the page contains
`#root` and `.teams-container` before injecting.

Watch mode reconnects after renderer reloads and reapplies the current payload.

### Preview Lifecycle

`start` builds the payload, finds an unused loopback port, launches the
isolated WorkBuddy instance, starts the injector, and records process identity
in `.runtime/preview-state.json`.

`status` reports whether the recorded application, injector, and CDP endpoint
are alive without enumerating unrelated WorkBuddy command lines.

`stop` sends termination signals only after the recorded process command names
match the expected WorkBuddy executable or this project's injector entrypoint.
Stale or mismatched PIDs are removed from state but never killed.

## Failure Handling

- Missing WorkBuddy installation: fail before creating runtime state.
- Occupied port: select a new ephemeral loopback port.
- CDP target timeout: leave the normal WorkBuddy untouched, terminate only the
  isolated preview processes, and report the cause.
- Renderer selector drift: refuse to inject and report an incompatible DOM.
- Stale state: validate every PID before cleanup.

## Verification

Development is completed before running the verification pass, per user
request. The final pass covers:

- theme manifest and asset validation;
- payload build and placeholder resolution;
- loopback WebSocket validation and target filtering;
- isolated environment construction;
- safe PID identity checks;
- live isolated WorkBuddy launch, CDP connection, injection marker, and
  screenshot when the environment permits it;
- confirmation that the normal WorkBuddy PID remains unchanged.

## Deliverable

The first deliverable is a source-first macOS preview package that another AI
can modify. It is not yet a signed `.pkg` installer and does not install a
persistent login item. Packaging can be added after the live preview is
accepted.
