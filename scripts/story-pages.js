function initStoryPage() {
  const listEl = document.querySelector("[data-story-list]");
  const countEl = document.querySelector("[data-story-count]");
  const emptyEl = document.querySelector("[data-story-empty]");
  const zoneSelect = document.querySelector("[data-filter-zone]");
  const ambienteSelect = document.querySelector("[data-filter-ambiente]");
  const tagSelect = document.querySelector("[data-filter-tema]");
  const audioCheckbox = document.querySelector("[data-filter-audio]");
  const pageType = document.body.dataset.storyType || "all";

  if (!listEl || !window.storiesData) return;

  const baseStories = window.storiesData.filter((story) =>
    pageType === "all" ? true : story.tipo === pageType
  );

  const setZoneOptionTitles = () => {
    if (!zoneSelect) return;
    const counts = baseStories.reduce((acc, story) => {
      acc[story.zona] = (acc[story.zona] || 0) + 1;
      return acc;
    }, {});
    const label = pageType === "mito" ? "mitos" : "leyendas";
    zoneSelect.querySelectorAll("option").forEach((opt) => {
      if (!opt.value) {
        opt.title = `${baseStories.length} ${label} disponibles`;
        return;
      }
      const n = counts[opt.value] || 0;
      opt.title = `${n} ${label} en ${opt.value}`;
    });
  };

  const loadReadSet = () => {
    try {
      const stored = JSON.parse(localStorage.getItem("readStories") || "[]");
      return new Set(stored);
    } catch (e) {
      return new Set();
    }
  };

  const loadSet = (key) => {
    try {
      return new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    } catch (e) {
      return new Set();
    }
  };

  const saveSet = (key, set) => {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  };

  const saveReadSet = (set) => {
    localStorage.setItem("readStories", JSON.stringify(Array.from(set)));
  };

  const readStories = loadReadSet();
  const favoriteStories = loadSet("favoriteStories");
  const tellStories = loadSet("tellStories");
  const offlineStories = loadSet("offlineStories");
  const statsEl = document.querySelector("[data-story-stats]");

  const countWords = (text = "") => {
    const matches = text.trim().match(/\b\w+\b/g);
    return matches ? matches.length : 0;
  };

  const readingMinutesOf = (story) => {
    const words = countWords(story.cuerpo || "");
    return Math.max(1, Math.ceil(words / 180));
  };

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  const renderTagOptions = () => {
    if (!tagSelect) return;
    const tags = new Set();
    baseStories.forEach((story) => {
      story.tags.forEach((tag) => tags.add(tag));
    });
    const options = ["", ...Array.from(tags).sort()];
    tagSelect.innerHTML = options
      .map((tag) => {
        const label = tag ? `#${tag}` : "Todos los temas";
        return `<option value="${tag}">${label}</option>`;
      })
      .join("");
  };

  const renderStoryCard = (story, index) => {
    const tagBadges = story.tags
      .map((tag) => `<span class="pill pill--tag">#${tag}</span>`)
      .join("");
    const audioText = story.audio ? "🔊 Audio" : "🔇 Sin audio";
    const openAttr = index === 0 ? " open" : "";
    const readingMinutes = readingMinutesOf(story);
    const isRead = readStories.has(story.id);

    return `
      <article class="story-card${isRead ? " is-read" : ""}" data-story-id="${
      story.id
    }">
        <div class="story-card__meta">
          <span class="pill pill--${story.tipo}">${capitalize(
      story.tipo
    )}</span>
          <span class="pill">${story.zona}</span>
          <span class="pill">${story.ambiente}</span>
          <span class="pill">${story.duracion}</span>
          <span class="pill pill--audio">${audioText}</span>
        </div>
        <div class="story-card__meta story-card__meta--utility">
          <span class="pill pill--time">⏱ ${readingMinutes} min</span>
          <span class="pill pill--status" data-story-read-flag="${story.id}">${
      isRead ? "Leída" : "Pendiente"
    }</span>
        </div>
        <h3>${story.titulo}</h3>
        <p class="story-card__excerpt">${story.extracto}</p>
        <div class="story-card__actions">
          <button class="story-action" data-action-read data-story-id="${
            story.id
          }">${isRead ? "Leída" : "Marcar como leída"}</button>
          <button class="story-action story-action--ghost" data-action-share data-story-id="${
            story.id
          }">Compartir</button>
          <button class="story-action" data-action-fav data-story-id="${
            story.id
          }">${
      favoriteStories.has(story.id) ? "Favorito" : "Añadir a favoritos"
    }</button>
          <button class="story-action" data-action-tell data-story-id="${
            story.id
          }">${
      tellStories.has(story.id)
        ? "En lista para contar"
        : "Añadir a 'Quiero contar'"
    }</button>
          <button class="story-action story-action--ghost" data-action-offline data-story-id="${
            story.id
          }">${
      offlineStories.has(story.id) ? "Offline listo" : "Guardar offline"
    }</button>
          <button class="story-action story-action--ghost" data-action-pdf data-story-id="${
            story.id
          }">Exportar PDF</button>
        </div>
        <details class="story-card__details"${openAttr}>
          <summary>Leer historia completa</summary>
          <p>${story.cuerpo}</p>
          <p class="story-card__lesson"><strong>Enseñanza:</strong> ${
            story.ensenanza
          }</p>
          <div class="story-card__tags">${tagBadges}</div>
        </details>
      </article>
    `;
  };

  const bindStoryActions = (stories) => {
    const byId = Object.fromEntries(stories.map((s) => [s.id, s]));
    document.querySelectorAll("[data-action-read]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.storyId;
        if (!id) return;
        if (readStories.has(id)) {
          readStories.delete(id);
        } else {
          readStories.add(id);
        }
        saveReadSet(readStories);
        updateStoryUI(id);
      });
    });

    document.querySelectorAll("[data-action-share]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.storyId;
        const story = byId[id];
        if (!story) return;
        const shareData = {
          title: story.titulo,
          text: `${story.titulo} — ${story.extracto}`,
          url: `${window.location.origin}${window.location.pathname}#${id}`,
        };
        try {
          if (navigator.share) {
            await navigator.share(shareData);
          } else if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(
              `${shareData.title}\n${shareData.text}\n${shareData.url}`
            );
            btn.textContent = "Copiado";
            setTimeout(() => (btn.textContent = "Compartir"), 1200);
          }
        } catch (err) {
          console.error("No se pudo compartir", err);
        }
      });
    });

    document.querySelectorAll("[data-action-fav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.storyId;
        if (!id) return;
        if (favoriteStories.has(id)) favoriteStories.delete(id);
        else favoriteStories.add(id);
        saveSet("favoriteStories", favoriteStories);
        applyFilters();
      });
    });

    document.querySelectorAll("[data-action-tell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.storyId;
        if (!id) return;
        if (tellStories.has(id)) tellStories.delete(id);
        else tellStories.add(id);
        saveSet("tellStories", tellStories);
        applyFilters();
      });
    });

    document.querySelectorAll("[data-action-offline]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.storyId;
        const story = byId[id];
        if (!id || !story) return;
        if (offlineStories.has(id)) {
          offlineStories.delete(id);
        } else {
          offlineStories.add(id);
          const cached = JSON.parse(
            localStorage.getItem("offlineStoryContent") || "{}"
          );
          cached[id] = {
            titulo: story.titulo,
            extracto: story.extracto,
            cuerpo: story.cuerpo,
            ensenanza: story.ensenanza,
          };
          localStorage.setItem("offlineStoryContent", JSON.stringify(cached));
        }
        saveSet("offlineStories", offlineStories);
        applyFilters();
      });
    });

    document.querySelectorAll("[data-action-pdf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.storyId;
        const story = byId[id];
        if (!story) return;
        const html = `<!doctype html>
          <html><head><meta charset="utf-8" />
          <title>${story.titulo}</title>
          <style>
            body { font-family: 'Space Grotesk', Arial, sans-serif; padding: 24px; }
            h1 { font-size: 24px; margin: 0 0 6px; }
            p { line-height: 1.6; }
            .muted { color: #555; }
            .pill { display: inline-block; padding: 4px 8px; border-radius: 8px; background: #e6f3ee; margin-right: 6px; font-size: 12px; }
            .card { border: 1px solid #d7e5df; border-radius: 12px; padding: 16px; }
          </style></head>
          <body>
            <div class="card">
              <div class="pill">${story.zona}</div>
              <div class="pill">${story.ambiente}</div>
              <h1>${story.titulo}</h1>
              <p class="muted">${story.extracto}</p>
              <p>${story.cuerpo}</p>
              <p><strong>Enseñanza:</strong> ${story.ensenanza || ""}</p>
            </div>
            <script>window.onload = () => { window.print(); }</script>
          </body></html>`;
        const blob = new Blob([html], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        const w = window.open(url, "_blank");
        if (!w) {
          console.warn("No se pudo abrir la ventana de impresión");
        }
      });
    });
  };

  const updateStoryUI = (id) => {
    const isRead = readStories.has(id);
    const article = document.querySelector(`[data-story-id="${id}"]`);
    const flag = document.querySelector(`[data-story-read-flag="${id}"]`);
    const button = document.querySelector(
      `[data-action-read][data-story-id="${id}"]`
    );
    if (article) {
      article.classList.toggle("is-read", isRead);
    }
    if (flag) {
      flag.textContent = isRead ? "Leída" : "Pendiente";
    }
    if (button) {
      button.textContent = isRead ? "Leída" : "Marcar como leída";
    }
  };

  const updateStats = (filtered) => {
    if (!statsEl) return;
    const total = filtered.length;
    const readCount = filtered.filter((s) => readStories.has(s.id)).length;
    const favCount = filtered.filter((s) => favoriteStories.has(s.id)).length;
    const tellCount = filtered.filter((s) => tellStories.has(s.id)).length;
    const audioCount = filtered.filter((s) => s.audio).length;
    const audioDone = filtered.filter(
      (s) => s.audio && readStories.has(s.id)
    ).length;
    const minutes = filtered
      .filter((s) => readStories.has(s.id))
      .reduce((acc, s) => acc + readingMinutesOf(s), 0);

    statsEl.innerHTML = `
      <span class="stories-stats__item">${readCount}/${total} leídas <small>(${minutes} min)</small></span>
      <span class="stories-stats__item">${favCount} en favoritos</span>
      <span class="stories-stats__item">${tellCount} en “Quiero contar”</span>
      <span class="stories-stats__item">${audioDone}/${audioCount} audios</span>
    `;
  };

  const applyFilters = () => {
    let filtered = [...baseStories];

    if (zoneSelect && zoneSelect.value) {
      filtered = filtered.filter((story) => story.zona === zoneSelect.value);
    }

    if (ambienteSelect && ambienteSelect.value) {
      filtered = filtered.filter(
        (story) => story.ambiente === ambienteSelect.value
      );
    }

    if (tagSelect && tagSelect.value) {
      filtered = filtered.filter((story) =>
        story.tags.includes(tagSelect.value)
      );
    }

    if (audioCheckbox && audioCheckbox.checked) {
      filtered = filtered.filter((story) => story.audio);
    }

    if (countEl) {
      countEl.textContent = `${filtered.length} historia${
        filtered.length === 1 ? "" : "s"
      } encontradas`;
    }

    if (!filtered.length) {
      listEl.innerHTML = "";
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    listEl.innerHTML = filtered.map(renderStoryCard).join("");
    bindStoryActions(filtered);
    updateStats(filtered);
  };

  renderTagOptions();
  setZoneOptionTitles();
  applyFilters();

  [zoneSelect, ambienteSelect, tagSelect].forEach((select) => {
    if (!select) return;
    select.addEventListener("change", applyFilters);
  });

  if (audioCheckbox) {
    audioCheckbox.addEventListener("change", applyFilters);
  }
}

window.initStoryPage = initStoryPage;
initStoryPage();
