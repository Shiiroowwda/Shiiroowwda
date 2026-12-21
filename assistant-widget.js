(function () {
  "use strict";
  if (window.top !== window.self || document.querySelector(".localai-widget")) return;

  const currentScript = document.currentScript;
  const baseUrl = currentScript && currentScript.src
    ? new URL(".", currentScript.src)
    : new URL("./", window.location.href);
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = new URL("assistant-widget.css", baseUrl).href;
  document.head.append(style);

  const root = document.createElement("div");
  root.className = "localai-widget";
  root.innerHTML = `
    <section class="localai-drawer" id="localAiDrawer" role="dialog" aria-modal="false" aria-label="LocalAi assistant" aria-hidden="true">
      <div class="localai-drawer-head">
        <div class="localai-drawer-brand">
          <span class="localai-launcher-mark" aria-hidden="true">L</span>
          <span>LocalAi<small>Assistant</small></span>
        </div>
        <button class="localai-close" type="button" aria-label="Close LocalAi assistant">×</button>
      </div>
      <iframe class="localai-frame" title="LocalAi assistant" loading="lazy"></iframe>
    </section>
    <button class="localai-launcher" type="button" aria-controls="localAiDrawer" aria-expanded="false">
      <span class="localai-launcher-mark" aria-hidden="true">L</span>
      <span>Ask LocalAi</span>
    </button>`;
  document.body.append(root);

  const drawer = root.querySelector(".localai-drawer");
  const launcher = root.querySelector(".localai-launcher");
  const closeButton = root.querySelector(".localai-close");
  const frame = root.querySelector("iframe");
  let loaded = false;

  function openDrawer() {
    if (!loaded) {
      const url = new URL("ai.html?embed=1", baseUrl);
      frame.src = url.href;
      loaded = true;
      frame.addEventListener("load", function () {
        try {
          frame.contentWindow.postMessage({
            type: "shiroows:page-context",
            page: {
              title: document.title.slice(0, 120),
              path: window.location.pathname.slice(0, 160)
            }
          }, window.location.origin);
        } catch (_) {}
      }, { once: true });
    }
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    launcher.setAttribute("aria-expanded", "true");
    closeButton.focus();
  }

  function closeDrawer(restoreFocus) {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    launcher.setAttribute("aria-expanded", "false");
    if (restoreFocus !== false) launcher.focus();
  }

  launcher.addEventListener("click", function () {
    if (drawer.classList.contains("is-open")) closeDrawer();
    else openDrawer();
  });
  closeButton.addEventListener("click", closeDrawer);
  document.addEventListener("click", function (event) {
    const trigger = event.target.closest("[data-open-localai]");
    if (trigger) {
      event.preventDefault();
      openDrawer();
      return;
    }
    if (drawer.classList.contains("is-open") && !root.contains(event.target)) {
      closeDrawer(false);
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer();
  });
})();