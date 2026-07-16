import assert from "node:assert/strict";
import test from "node:test";

import {
  isWorkBuddyTarget,
  validateDebuggerUrl,
  waitForRendererPaint,
} from "../scripts/lib/cdp.mjs";

test("accepts only a loopback page debugger URL on the selected port", () => {
  const target = { webSocketDebuggerUrl: "ws://127.0.0.1:9347/devtools/page/renderer-1" };
  assert.equal(validateDebuggerUrl(target, 9347), target.webSocketDebuggerUrl);

  assert.throws(
    () => validateDebuggerUrl({ webSocketDebuggerUrl: "ws://192.168.1.8:9347/devtools/page/x" }, 9347),
    /non-loopback/,
  );
  assert.throws(
    () => validateDebuggerUrl({ webSocketDebuggerUrl: "ws://127.0.0.1:9348/devtools/page/x" }, 9347),
    /non-loopback/,
  );
  assert.throws(
    () => validateDebuggerUrl({ webSocketDebuggerUrl: "ws://127.0.0.1:9347/devtools/browser/x" }, 9347),
    /non-page/,
  );
});
test("matches the packaged WorkBuddy renderer and rejects unrelated pages", () => {
  assert.equal(isWorkBuddyTarget({
    type: "page",
    url: "file:///Applications/WorkBuddy.app/Contents/Resources/app.asar/renderer/index.html",
    webSocketDebuggerUrl: "ws://127.0.0.1:9347/devtools/page/renderer-1",
  }), true);
  assert.equal(isWorkBuddyTarget({
    type: "page",
    url: "file:///tmp/renderer/index.html",
    webSocketDebuggerUrl: "ws://127.0.0.1:9347/devtools/page/renderer-2",
  }), false);
  assert.equal(isWorkBuddyTarget({
    type: "page",
    url: "https://example.com/WorkBuddy.app/Contents/Resources/app.asar/renderer/index.html",
    webSocketDebuggerUrl: "ws://127.0.0.1:9347/devtools/page/renderer-3",
  }), false);
});

test("waits for fonts, branded images, and two animation frames before screenshots", async () => {
  const calls = [];
  const session = {
    async send(method, params) {
      calls.push({ method, params });
      return { result: { value: true } };
    },
  };

  assert.equal(await waitForRendererPaint(session), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "Runtime.evaluate");
  assert.equal(calls[0].params.awaitPromise, true);
  assert.match(calls[0].params.expression, /document\.fonts/);
  assert.match(calls[0].params.expression, /image\.decode/);
  assert.match(calls[0].params.expression, /requestAnimationFrame\(\(\) => requestAnimationFrame/);
});
