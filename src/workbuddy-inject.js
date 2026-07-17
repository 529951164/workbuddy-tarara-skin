((cssText, themeBundle) => {
  "use strict";

  const STATE_KEY = "__WORKBUDDY_DREAM_SKIN_STATE__";
  const STYLE_ID = "workbuddy-dream-skin-style";
  const BRAND_ID = "workbuddy-maker-brand";
  const ROOT_CLASS = "workbuddy-dream-skin";
  const MARKER = "workbuddyDreamSkin";
  const VERSION = "0.2.0";
  const THEME_VARIABLES = [
    "--wb-skin-base",
    "--wb-skin-accent",
    "--wb-skin-accent-alt",
    "--wb-skin-text",
    "--wb-skin-muted",
    "--wb-skin-line",
    "--wb-skin-page",
    "--wb-skin-panel",
    "--wb-skin-panel-strong",
    "--wb-skin-input",
    "--wb-sidebar-bg",
    "--wb-skin-overlay-start",
    "--wb-skin-overlay-mid",
    "--wb-skin-overlay-end",
    "--wb-skin-selection-ink",
    "--wb-skin-action-ink",
    "--wb-skin-art-size",
  ];

  const previous = window[STATE_KEY];
  previous?.dispose?.();

  const root = document.documentElement;
  if (!document.querySelector("#root")) {
    return { ok: false, reason: "missing-root" };
  }

  const mode = themeBundle?.mode === "auto" ? "auto" : "forced";
  const requestedThemeId = themeBundle?.requestedThemeId || "taptap-maker-paper";
  const themeConfigs = themeBundle?.themes || {};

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

  const themeResources = Object.fromEntries(Object.entries(themeConfigs).map(([id, theme]) => [id, {
    artUrl: URL.createObjectURL(binaryFromDataUrl(theme.artDataUrl)),
    logoUrl: theme.logoDataUrl ? URL.createObjectURL(binaryFromDataUrl(theme.logoDataUrl)) : "",
    avatarUrl: theme.avatarDataUrl ? URL.createObjectURL(binaryFromDataUrl(theme.avatarDataUrl)) : "",
    brandAvatarUrl: theme.brandAvatarDataUrl
      ? URL.createObjectURL(binaryFromDataUrl(theme.brandAvatarDataUrl))
      : (theme.avatarDataUrl ? URL.createObjectURL(binaryFromDataUrl(theme.avatarDataUrl)) : ""),
  }]));
  const originalContent = new Map();
  let scheduled = null;
  let disposed = false;
  let brandImage = null;

  const detectShell = () => {
    const body = document.body;
    const kind = body?.getAttribute("data-vscode-theme-kind") || "";
    const name = body?.getAttribute("data-vscode-theme-name") || "";
    const classes = `${root.className} ${body?.className || ""}`;
    if (/dark|night/i.test(`${kind} ${name} ${classes}`)) return "dark";
    return "light";
  };

  const applyThemeVariables = (themeConfig) => {
    const colors = themeConfig.colors || {};
    const tone = themeConfig.presentation?.tone === "dark" ? "dark" : "light";
    const variables = {
      "--wb-skin-base": colors.background || (tone === "dark" ? "#071421" : "#f7fafb"),
      "--wb-skin-accent": colors.accent || "#00bfb5",
      "--wb-skin-accent-alt": colors.accentAlt || "#554bbe",
      "--wb-skin-text": colors.text || (tone === "dark" ? "#f1f7fa" : "#172238"),
      "--wb-skin-muted": colors.muted || (tone === "dark" ? "#a8bac5" : "#687486"),
      "--wb-skin-line": colors.line || "rgba(23, 34, 56, 0.12)",
      "--wb-skin-page": colors.background || (tone === "dark" ? "#071421" : "#f7fafb"),
      "--wb-skin-panel": colors.panel || (tone === "dark" ? "rgba(14, 36, 51, 0.90)" : "rgba(255, 255, 255, 0.90)"),
      "--wb-skin-panel-strong": colors.panelAlt || (tone === "dark" ? "rgba(10, 29, 43, 0.94)" : "rgba(248, 252, 252, 0.94)"),
      "--wb-skin-input": colors.panelAlt || (tone === "dark" ? "rgba(10, 29, 43, 0.94)" : "rgba(248, 252, 252, 0.94)"),
      "--wb-sidebar-bg": colors.panel || (tone === "dark" ? "rgba(14, 36, 51, 0.90)" : "rgba(255, 255, 255, 0.90)"),
      "--wb-skin-overlay-start": tone === "dark" ? "rgba(7, 20, 33, 0.50)" : "rgba(247, 250, 251, 0.52)",
      "--wb-skin-overlay-mid": tone === "dark" ? "rgba(7, 20, 33, 0.18)" : "rgba(247, 250, 251, 0.16)",
      "--wb-skin-overlay-end": "rgba(0, 0, 0, 0)",
      "--wb-skin-selection-ink": tone === "dark" ? "#f1f7fa" : "#172238",
      "--wb-skin-action-ink": tone === "dark" ? "#071421" : "#ffffff",
      "--wb-skin-art-size": themeConfig.presentation?.pageSize || "cover",
    };
    for (const [name, value] of Object.entries(variables)) {
      root.style.setProperty(name, value);
    }
    root.dataset.workbuddySkinTone = tone;
    return tone;
  };

  const setBrandedContent = (element, html, ariaLabel) => {
    if (!element) return;
    if (!originalContent.has(element)) {
      originalContent.set(element, {
        ariaLabel: element.getAttribute("aria-label"),
        html: element.innerHTML,
      });
    }
    if (element.innerHTML !== html) element.innerHTML = html;
    if (ariaLabel) element.setAttribute("aria-label", ariaLabel);
    element.dataset.workbuddyMakerContent = "true";
  };

  const ensureBrand = (resources) => {
    const logoRow = document.querySelector(".conversation-list-logo-row");
    let brand = document.getElementById(BRAND_ID);
    if (brand && !brand.isConnected) brand = null;
    if (logoRow && !brand) {
      brand = document.createElement("div");
      brand.id = BRAND_ID;
      brand.setAttribute("aria-label", "Tarara");
      if (resources.brandAvatarUrl) {
        brandImage = document.createElement("img");
        brandImage.src = resources.brandAvatarUrl;
        brandImage.alt = "Tarara";
        brand.appendChild(brandImage);
      }
      const wordmark = document.createElement("strong");
      wordmark.textContent = "TARARA";
      brand.appendChild(wordmark);
      logoRow.appendChild(brand);
    }
    if (brand) {
      brandImage ||= brand.querySelector("img");
      if (brandImage && resources.brandAvatarUrl && brandImage.src !== resources.brandAvatarUrl) {
        brandImage.src = resources.brandAvatarUrl;
      }
    }

    const home = document.querySelector(".wb-home-page");
    if (!home) return;
    setBrandedContent(
      home.querySelector(".wb-home-header__title"),
      '<span>欢迎回来，</span><strong class="workbuddy-maker-accent">创作者！</strong>',
      "欢迎回来，创作者！",
    );
    setBrandedContent(
      home.querySelector(".wb-home-header__subtitle"),
      '和 <strong class="workbuddy-maker-cyan">Tarara</strong> 一起，把灵感变成好玩的游戏。',
      "和 Tarara 一起，把灵感变成好玩的游戏。",
    );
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

    const detectedShell = detectShell();
    const themeId = mode === "auto"
      ? (detectedShell === "dark" ? "taptap-maker-pixel" : "taptap-maker-paper")
      : requestedThemeId;
    const themeConfig = themeConfigs[themeId] || themeConfigs["taptap-maker-paper"];
    if (!themeConfig) return;
    const resources = themeResources[themeConfig.id];
    if (!resources) return;
    const skinShell = mode === "auto"
      ? detectedShell
      : (themeConfig.presentation?.tone === "dark" ? "dark" : "light");

    root.classList.add(ROOT_CLASS);
    root.dataset[MARKER] = VERSION;
    root.dataset.workbuddySkinMode = mode;
    root.dataset.workbuddySkinTheme = themeConfig.id;
    root.dataset.workbuddySkinShell = skinShell;
    applyThemeVariables(themeConfig);
    root.style.setProperty("--workbuddy-skin-art", `url(${JSON.stringify(resources.artUrl)})`);
    if (resources.avatarUrl) {
      root.style.setProperty("--workbuddy-skin-avatar", `url(${JSON.stringify(resources.avatarUrl)})`);
    }
    root.style.setProperty(
      "--wb-skin-art-position",
      themeConfig.presentation?.pagePosition || "69% center",
    );
    ensureBrand(resources);
    if (window[STATE_KEY]) {
      window[STATE_KEY].themeId = themeConfig.id;
      window[STATE_KEY].shell = skinShell;
    }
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
    document.getElementById(BRAND_ID)?.remove();
    for (const [element, original] of originalContent) {
      if (!element.isConnected) continue;
      element.innerHTML = original.html;
      if (original.ariaLabel === null) element.removeAttribute("aria-label");
      else element.setAttribute("aria-label", original.ariaLabel);
      delete element.dataset.workbuddyMakerContent;
    }
    originalContent.clear();
    root.classList.remove(ROOT_CLASS);
    delete root.dataset[MARKER];
    delete root.dataset.workbuddySkinMode;
    delete root.dataset.workbuddySkinTheme;
    delete root.dataset.workbuddySkinShell;
    delete root.dataset.workbuddySkinTone;
    root.style.removeProperty("--workbuddy-skin-art");
    root.style.removeProperty("--workbuddy-skin-avatar");
    root.style.removeProperty("--wb-skin-art-position");
    for (const name of THEME_VARIABLES) root.style.removeProperty(name);
    for (const resources of Object.values(themeResources)) {
      URL.revokeObjectURL(resources.artUrl);
      if (resources.logoUrl) URL.revokeObjectURL(resources.logoUrl);
      if (resources.avatarUrl) URL.revokeObjectURL(resources.avatarUrl);
      if (resources.brandAvatarUrl) URL.revokeObjectURL(resources.brandAvatarUrl);
    }
    if (window[STATE_KEY]?.dispose === dispose) delete window[STATE_KEY];
  };

  window[STATE_KEY] = {
    dispose,
    ensure,
    mode,
    themeId: null,
    shell: null,
    version: VERSION,
  };
  ensure();

  return {
    ok: true,
    mode,
    themeId: window[STATE_KEY].themeId,
    shell: window[STATE_KEY].shell,
    version: VERSION,
  };
})(
  /*__WORKBUDDY_CSS__*/ "",
  /*__WORKBUDDY_THEME_BUNDLE__*/ {},
);
