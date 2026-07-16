((cssText, artDataUrl, themeConfig) => {
  "use strict";

  const STATE_KEY = "__WORKBUDDY_DREAM_SKIN_STATE__";
  const STYLE_ID = "workbuddy-dream-skin-style";
  const ROOT_CLASS = "workbuddy-dream-skin";
  const MARKER = "workbuddyDreamSkin";
  const VERSION = "0.2.0";

  const previous = window[STATE_KEY];
  previous?.dispose?.();

  const root = document.documentElement;
  if (!document.querySelector("#root")) {
    return { ok: false, reason: "missing-root" };
  }

  const binaryFromDataUrl = (dataUrl) => {
    const comma = dataUrl.indexOf(",");
    const mime = /^data:([^;,]+)/.exec(dataUrl)?.[1] || "image/webp";
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return new Blob([bytes], { type: mime });
  };

  const artUrl = URL.createObjectURL(binaryFromDataUrl(artDataUrl));
  let scheduled = null;
  let disposed = false;

  const detectShell = () => {
    const body = document.body;
    const kind = body?.getAttribute("data-vscode-theme-kind") || "";
    const name = body?.getAttribute("data-vscode-theme-name") || "";
    const classes = `${root.className} ${body?.className || ""}`;
    if (/dark|night/i.test(`${kind} ${name} ${classes}`)) return "dark";
    return "light";
  };

  const ensure = () => {
    if (disposed) return;
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    if (style.textContent !== cssText) style.textContent = cssText;

    root.classList.add(ROOT_CLASS);
    root.dataset[MARKER] = VERSION;
    root.dataset.workbuddySkinTheme = themeConfig.id || "pastel-birthday";
    root.dataset.workbuddySkinShell = detectShell();
    root.style.setProperty("--workbuddy-skin-art", `url(${JSON.stringify(artUrl)})`);
    root.style.setProperty(
      "--wb-skin-art-position",
      themeConfig.presentation?.pagePosition || "69% center",
    );
  };

  const scheduleEnsure = () => {
    if (disposed || scheduled !== null) return;
    scheduled = window.setTimeout(() => {
      scheduled = null;
      ensure();
    }, 80);
  };

  const observer = new MutationObserver(scheduleEnsure);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
    childList: true,
    subtree: true,
  });
  if (document.body) {
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class", "data-vscode-theme-kind", "data-vscode-theme-name"],
    });
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (scheduled !== null) window.clearTimeout(scheduled);
    observer.disconnect();
    document.getElementById(STYLE_ID)?.remove();
    root.classList.remove(ROOT_CLASS);
    delete root.dataset[MARKER];
    delete root.dataset.workbuddySkinTheme;
    delete root.dataset.workbuddySkinShell;
    root.style.removeProperty("--workbuddy-skin-art");
    root.style.removeProperty("--wb-skin-art-position");
    URL.revokeObjectURL(artUrl);
    if (window[STATE_KEY]?.dispose === dispose) delete window[STATE_KEY];
  };

  window[STATE_KEY] = {
    dispose,
    ensure,
    themeId: themeConfig.id || "pastel-birthday",
    version: VERSION,
  };
  ensure();

  return {
    ok: true,
    themeId: window[STATE_KEY].themeId,
    version: VERSION,
  };
})(/*__WORKBUDDY_CSS__*/ "", /*__WORKBUDDY_ART__*/ "", /*__WORKBUDDY_THEME__*/ {});
