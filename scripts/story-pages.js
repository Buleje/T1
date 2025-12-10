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
  const loadCoverImages = () => {
    try {
      return JSON.parse(localStorage.getItem("storyCoverImages") || "{}");
    } catch (e) {
      return {};
    }
  };
  const saveCoverImages = (map) => {
    localStorage.setItem("storyCoverImages", JSON.stringify(map));
  };
  const coverImages = loadCoverImages();
  const assetCoverImages = {
    "yompor-ror": "assets/images/leyendas/Oxapampa/Yompor Ror, creador del pueblo Yanesha.jpg",
    "otorongo-sagrado": "assets/images/leyendas/Oxapampa/El Otorongo sagrado del Gran Pajonal.png",
    "dama-yanachaga": "assets/images/leyendas/Oxapampa/La dama de Yánachaga.avif",
    "duende-pozuzo": "assets/images/leyendas/Oxapampa/El duende de Pozuzo.jpg",
    "rio-tigre-serpiente": "assets/images/leyendas/Oxapampa/El río Tigre y la serpiente madre.jpg",
    "tunche-sombra": "assets/images/leyendas/Oxapampa/El Tunche de la sombra de Oxapampa.webp",
  };
  const statsEl = document.querySelector("[data-story-stats]");

  const ensureStoryModal = () => {
    let modal = document.getElementById("storyReaderModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "storyReaderModal";
    modal.className = "reco-modal";
    modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <div class="reco-modal__backdrop" data-story-close></div>
      <div class="reco-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="storyReaderTitle">
        <button class="reco-modal__close" data-story-close aria-label="Cerrar">✕</button>
        <div class="reco-modal__header">
          <span class="pill pill--reco" id="storyReaderZone">—</span>
          <span class="pill pill--reco" id="storyReaderTipo">—</span>
          <span class="pill pill--reco" id="storyReaderAmbiente">—</span>
        </div>
        <div class="reco-modal__body">
          <h3 class="reco-modal__title" id="storyReaderTitle">Historia</h3>
          <p class="reco-modal__excerpt" id="storyReaderExcerpt"></p>
          <div class="reco-modal__text" id="storyReaderBody"></div>
          <div class="story-card__tags" id="storyReaderTags"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const closeBtns = modal.querySelectorAll("[data-story-close]");
    const close = () => {
      modal.classList.remove("reco-modal--open");
      modal.setAttribute("aria-hidden", "true");
    };
    closeBtns.forEach((btn) => btn.addEventListener("click", close));
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
    return modal;
  };

  const openStoryModal = (story) => {
    if (!story) return;
    const modal = ensureStoryModal();
    const zone = modal.querySelector("#storyReaderZone");
    const tipo = modal.querySelector("#storyReaderTipo");
    const amb = modal.querySelector("#storyReaderAmbiente");
    const title = modal.querySelector("#storyReaderTitle");
    const excerpt = modal.querySelector("#storyReaderExcerpt");
    const body = modal.querySelector("#storyReaderBody");
    const tags = modal.querySelector("#storyReaderTags");

    if (zone) zone.textContent = story.zona || "—";
    if (tipo) tipo.textContent = capitalize(story.tipo || "");
    if (amb) amb.textContent = story.ambiente || "—";
    if (title) title.textContent = story.titulo || "Historia";
    if (excerpt) excerpt.textContent = story.extracto || "";
    if (body)
      body.innerHTML = `${
        story.cuerpo || ""
      }<p class="story-card__lesson"><strong>Enseñanza:</strong> ${
        story.ensenanza || ""
      }</p>`;
    if (tags) {
      tags.innerHTML = (story.tags || [])
        .map((t) => `<span class="pill pill--tag">#${t}</span>`)
        .join("");
    }

    modal.classList.add("reco-modal--open");
    modal.setAttribute("aria-hidden", "false");
  };

  const coverClassFor = (story) => {
    if (story.ambiente === "Selva") return "story-card__cover--selva";
    if (story.ambiente === "Andes") return "story-card__cover--andes";
    return story.tipo === "mito"
      ? "story-card__cover--mito"
      : "story-card__cover--leyenda";
  };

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
    const coverClass = coverClassFor(story);
    const customCover = coverImages[story.id] || assetCoverImages[story.id];
    const coverStyle = customCover
      ? `style="background-image: url('${customCover}');"`
      : "";

    return `
      <article class="story-card${isRead ? " is-read" : ""}" data-story-id="${
      story.id
    }">
        <div class="story-card__cover ${coverClass}" ${coverStyle}>
          <div class="story-card__cover-badges">
            <span class="pill pill--${story.tipo}">${capitalize(
      story.tipo
    )}</span>
            <span class="pill">${story.zona}</span>
          </div>
          <button class="story-card__upload" type="button" data-story-upload="${
            story.id
          }" aria-label="Añadir imagen">📷</button>
          <input type="file" accept="image/*" hidden data-story-upload-input="${
            story.id
          }" />
          <button class="story-card__menu" type="button" data-story-menu="${
            story.id
          }" aria-expanded="false" aria-label="Opciones">
            ⋯
          </button>
          <div class="story-card__menu-list" hidden data-story-menu-list="${
            story.id
          }">
            <button class="story-menu__item" data-action-read data-story-id="${
              story.id
            }">${isRead ? "Leída" : "Marcar como leída"}</button>
            <button class="story-menu__item" data-action-share data-story-id="${
              story.id
            }">Compartir</button>
            <button class="story-menu__item" data-action-fav data-story-id="${
              story.id
            }">${
      favoriteStories.has(story.id) ? "Favorito" : "Añadir a favoritos"
    }</button>
            <button class="story-menu__item" data-action-tell data-story-id="${
              story.id
            }">${
      tellStories.has(story.id)
        ? "En lista para contar"
        : "Añadir a 'Quiero contar'"
    }</button>
            <button class="story-menu__item" data-action-offline data-story-id="${
              story.id
            }">${
      offlineStories.has(story.id) ? "Offline listo" : "Guardar offline"
    }</button>
            <button class="story-menu__item" data-action-pdf data-story-id="${
              story.id
            }">Exportar PDF</button>
            <button class="story-menu__item" data-action-open data-story-id="${
              story.id
            }">Leer historia</button>
          </div>
        </div>
        <div class="story-card__body">
          <div class="story-card__meta story-card__meta--utility">
            <span class="pill pill--time">⏱ ${readingMinutes} min</span>
            <span class="pill pill--status" data-story-read-flag="${
              story.id
            }">${isRead ? "Leída" : "Pendiente"}</span>
            <span class="pill pill--audio">${audioText}</span>
            <span class="pill">${story.ambiente}</span>
          </div>
          <h3>${story.titulo}</h3>
          <p class="story-card__excerpt">${story.extracto}</p>
          <div class="story-card__tags">${tagBadges}</div>
          <button class="story-action" data-action-open data-story-id="${
            story.id
          }">Leer historia completa</button>
        </div>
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

    document.querySelectorAll("[data-action-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.storyId;
        const story = byId[id];
        if (!story) return;
        openStoryModal(story);
      });
    });
  };

  const bindStoryUploads = () => {
    const buttons = document.querySelectorAll("[data-story-upload]");
    buttons.forEach((btn) => {
      const id = btn.dataset.storyUpload;
      const input = document.querySelector(
        `[data-story-upload-input="${id}"]`
      );
      const cover = document.querySelector(`[data-story-id="${id}"] .story-card__cover`);
      if (!input || !cover) return;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        input.click();
      });
      input.addEventListener("change", () => {
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result;
          if (typeof result === "string") {
            cover.style.backgroundImage = `url('${result}')`;
            coverImages[id] = result;
            saveCoverImages(coverImages);
          }
        };
        reader.readAsDataURL(file);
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
    bindStoryMenus();
    bindStoryUploads();
    updateStats(filtered);
  };

  const bindStoryMenus = () => {
    const buttons = Array.from(document.querySelectorAll("[data-story-menu]"));
    const lists = Array.from(
      document.querySelectorAll("[data-story-menu-list]")
    );
    const closeAll = () => {
      buttons.forEach((btn) => btn.setAttribute("aria-expanded", "false"));
      lists.forEach((menu) => (menu.hidden = true));
    };

    lists.forEach((menu) => {
      menu.addEventListener("click", (event) => {
        if (event.target.closest("button")) closeAll();
      });
    });

    buttons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const targetId = btn.dataset.storyMenu;
        const menu = document.querySelector(
          `[data-story-menu-list="${targetId}"]`
        );
        if (!menu) return;
        const isOpen = btn.getAttribute("aria-expanded") === "true";
        closeAll();
        if (!isOpen) {
          btn.setAttribute("aria-expanded", "true");
          menu.hidden = false;
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (buttons.some((btn) => btn.contains(e.target))) return;
      if (lists.some((menu) => menu.contains(e.target))) return;
      closeAll();
    });

    buttons.forEach((btn) => {
      const targetId = btn.dataset.storyMenu;
      const menu = document.querySelector(
        `[data-story-menu-list="${targetId}"]`
      );
      if (!menu) return;
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    });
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
