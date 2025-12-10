(function () {
  const sameOrigin = (url) => {
    try {
      const u = new URL(url, window.location.href);
      return u.origin === window.location.origin;
    } catch (e) {
      return false;
    }
  };

  const mergeBodyState = (newBody) => {
    const body = document.body;
    const keep = new Set();
    if (body.classList.contains("authenticated")) keep.add("authenticated");

    body.dataset.storyType = newBody.dataset.storyType || "";

    const newClasses = Array.from(newBody.classList).filter(
      (cls) => !keep.has(cls)
    );
    const keptClasses = Array.from(keep);
    body.className = [...newClasses, ...keptClasses].join(" ").trim();
  };

  const scrollToHash = (hash) => {
    if (!hash) return;
    const id = hash.replace(/^#/, "");
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const replaceMain = (doc, hash) => {
    const newMain = doc.querySelector("main");
    const currentMain = document.querySelector("main");
    if (!newMain || !currentMain) return false;
    currentMain.replaceWith(newMain);
    mergeBodyState(doc.body);
    document.title = doc.title || document.title;

    // Rehidrata los scripts que dependen del contenido de <main>.
    if (window.initStoryPage) window.initStoryPage();
    if (window.initSiteUI) window.initSiteUI();

    // Dispara un evento común para cualquier listener que espere reinit
    // (recomendados, historia del día, modales, etc.).
    window.dispatchEvent(new CustomEvent("nav:loaded"));

    scrollToHash(hash);
    return true;
  };

  const fetchAndSwap = async (url, replaceState = false) => {
    try {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, "text/html");
      const targetUrl = new URL(url, window.location.href);
      const swapped = replaceMain(doc, targetUrl.hash);
      if (!swapped) {
        window.location.href = url;
        return;
      }
      if (replaceState) {
        history.replaceState({}, "", url);
      } else {
        history.pushState({}, "", url);
      }
    } catch (err) {
      console.error("Navegación sin recarga falló, recargando...", err);
      window.location.href = url;
    }
  };

  const shouldIntercept = (link) => {
    const href = link.getAttribute("href") || "";
    if (href.startsWith("#")) return false;
    if (link.target && link.target !== "") return false;
    if (!sameOrigin(href)) return false;
    const url = new URL(href, window.location.href);
    return ["/index.html", "/", "/mitos.html", "/leyendas.html"].some(
      (p) => url.pathname === p
    );
  };

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link) return;
    if (!shouldIntercept(link)) return;

    e.preventDefault();
    const href = link.href;
    const targetUrl = new URL(href, window.location.href);

    // Si ya estamos en la misma ruta, solo mover al hash.
    if (targetUrl.pathname === window.location.pathname) {
      if (targetUrl.hash) {
        history.pushState({}, "", targetUrl.href);
        const el = document.getElementById(targetUrl.hash.replace(/^#/, ""));
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }

    fetchAndSwap(href, false);
  });

  window.addEventListener("popstate", () => {
    fetchAndSwap(window.location.href, true);
  });
})();
