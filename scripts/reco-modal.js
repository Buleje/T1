(() => {
  const recommendedOrder = ["huaguruncho", "dama-yanachaga", "puente-campanas"];

  const fallbackStories = {
    huaguruncho: {
      id: "huaguruncho",
      titulo: "El guardián del nevado Huaguruncho",
      tipo: "mito",
      zona: "Pasco",
      ambiente: "Andes",
      duracion: "5 min",
      audio: true,
      extracto:
        "Un nevado con espíritu de gigante vigila los valles y responde a quienes respetan sus laderas.",
      cuerpo:
        "El Huaguruncho, nevado emblemático de Pasco, guarda la forma de un gigante dormido. Los ancianos cuentan que fue un protector que pidió convertirse en montaña cuando un mal avanzaba sobre su pueblo. Desde entonces ruge con avalanchas cuando alguien irrespeta la montaña o cava sin permiso. Los arrieros aseguran que, en amaneceres despejados, la nieve toma la silueta de un guardián que levanta la mirada al sol.",
      ensenanza:
        "La tierra protege a quienes la honran; la soberbia despierta su rigor.",
    },
    "dama-yanachaga": {
      id: "dama-yanachaga",
      titulo: "La dama de Yánachaga",
      tipo: "leyenda",
      zona: "Oxapampa",
      ambiente: "Selva",
      duracion: "7 min",
      audio: true,
      extracto:
        "Guardiana vestida de blanco que aparece en la neblina y protege el Parque Yanachaga-Chemillén.",
      cuerpo:
        "En el Parque Nacional Yanachaga-Chemillén se habla de una mujer vestida de blanco que aparece en la neblina. La leyenda dice que fue una guardiana indígena que murió defendiendo el bosque de invasores hace siglos. Los guardaparques aseguran que ella protege plantas y animales y castiga a quienes dañan el ecosistema. Caminantes la han visto a la distancia: una figura etérea que flota suavemente sobre el sendero. Cuando intentan acercarse, la neblina se espesa y la mujer desaparece. Dicen que si la ves, el bosque te ha aceptado… o te está advirtiendo.",
      ensenanza: "El bosque protege a quienes lo respetan.",
    },
    "puente-campanas": {
      id: "puente-campanas",
      titulo: "El puente de las campanas",
      tipo: "leyenda",
      zona: "Daniel A. Carrión",
      ambiente: "Andes",
      duracion: "6 min",
      audio: false,
      extracto:
        "Un puente forjado con campanas de templos desaparecidos devuelve ecos del pasado a los viajeros nocturnos.",
      cuerpo:
        "En Yanahuanca se levantó un puente cuando los templos de pueblos cercanos fueron abandonados. Para reforzarlo, los pobladores fundieron campanas antiguas y mezclaron el metal con las vigas. Desde entonces, cuando cae neblina, se oyen campanadas que no provienen de ninguna torre. Los viajeros nocturnos sienten un leve temblor bajo los pies y escuchan susurros que recuerdan pactos y promesas de los antiguos pobladores. Quien cruza con respeto puede pasar sin temor; quien se burla del puente escucha un tañido grave que parece empujarlo de regreso.",
      ensenanza:
        "La memoria de los pueblos resuena en lo que construyen; el respeto abre el camino.",
    },
  };

  const capitalize = (text = "") =>
    text.length ? text.charAt(0).toUpperCase() + text.slice(1) : "";

  const getStoryById = (id) => {
    if (Array.isArray(window.storiesData)) {
      const found = window.storiesData.find((story) => story.id === id);
      if (found) return found;
    }
    return fallbackStories[id];
  };

  const hydrateStories = () =>
    recommendedOrder.map((id) => getStoryById(id)).filter(Boolean);

  const formatBody = (story) => {
    const raw = story?.cuerpo || "";
    const parts = raw.split(/\n\s*\n/).filter((p) => p.trim().length);
    const paragraphs = (parts.length ? parts : [raw]).map(
      (p) => `<p>${p.trim()}</p>`
    );
    const lesson = story?.ensenanza
      ? `<p class="reco-modal__lesson"><strong>Enseñanza:</strong> ${story.ensenanza}</p>`
      : "";
    return paragraphs.join("") + lesson;
  };

  const state = {
    stories: [],
    currentIndex: 0,
  };

  const refs = {};
  let keyboardBound = false;

  const ensureStories = () => {
    if (state.stories.length) return state.stories;
    state.stories = hydrateStories();
    return state.stories;
  };

  const handleKeyDown = (e) => {
    if (!refs.modal?.classList.contains("reco-modal--open")) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowRight") moveNext();
    if (e.key === "ArrowLeft") movePrev();
  };

  const setProgress = () => {
    if (!state.stories.length || !refs.progress) return;
    const pct = ((state.currentIndex + 1) / state.stories.length) * 100;
    refs.progress.style.width = `${pct}%`;
  };

  const renderStory = () => {
    const story = state.stories[state.currentIndex];
    if (!story) return;

    refs.title.textContent = story.titulo;
    refs.excerpt.textContent = story.extracto || "";
    refs.body.innerHTML = formatBody(story);
    refs.zone.textContent = story.zona;
    refs.tipo.textContent = capitalize(story.tipo || "");
    refs.ambiente.textContent = story.ambiente;

    setProgress();
  };

  const openAt = (index) => {
    const stories = ensureStories();
    if (!refs.modal || !stories.length) return;
    state.currentIndex = (index + stories.length) % stories.length;
    renderStory();
    refs.modal.classList.add("reco-modal--open");
    refs.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    refs.closeButton?.focus();
  };

  const closeModal = () => {
    if (!refs.modal) return;
    refs.modal.classList.remove("reco-modal--open");
    refs.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  };

  const moveNext = () => openAt(state.currentIndex + 1);
  const movePrev = () => openAt(state.currentIndex - 1);

  const attachTriggers = () => {
    document.querySelectorAll("[data-reco-story]").forEach((btn) => {
      if (btn.dataset.recoBound === "true") return;
      btn.dataset.recoBound = "true";
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const id = btn.dataset.recoStory;
        const stories = ensureStories();
        if (!stories.length) return;
        const idx = stories.findIndex((s) => s.id === id);
        openAt(idx >= 0 ? idx : 0);
      });
    });
  };

  const bindControls = () => {
    refs.closeButtons?.forEach((btn) => {
      if (btn.dataset.recoBound === "true") return;
      btn.dataset.recoBound = "true";
      btn.addEventListener("click", closeModal);
    });

    if (refs.next && refs.next.dataset.recoBound !== "true") {
      refs.next.dataset.recoBound = "true";
      refs.next.addEventListener("click", moveNext);
    }

    if (refs.prev && refs.prev.dataset.recoBound !== "true") {
      refs.prev.dataset.recoBound = "true";
      refs.prev.addEventListener("click", movePrev);
    }

    if (refs.backdrop && refs.backdrop.dataset.recoBound !== "true") {
      refs.backdrop.dataset.recoBound = "true";
      refs.backdrop.addEventListener("click", closeModal);
    }

    if (!keyboardBound) {
      document.addEventListener("keydown", handleKeyDown);
      keyboardBound = true;
    }
  };

  const initRecoModal = () => {
    refs.modal = document.getElementById("recoModal");
    if (!refs.modal) return;

    refs.title = document.getElementById("recoModalTitle");
    refs.excerpt = document.getElementById("recoModalExcerpt");
    refs.body = document.getElementById("recoModalBody");
    refs.zone = document.getElementById("recoModalZone");
    refs.tipo = document.getElementById("recoModalTipo");
    refs.ambiente = document.getElementById("recoModalAmbiente");
    refs.progress = document.getElementById("recoModalProgress");
    refs.next = document.querySelector("[data-reco-next]");
    refs.prev = document.querySelector("[data-reco-prev]");
    refs.backdrop = document.querySelector("#recoModal .reco-modal__backdrop");
    refs.closeButtons = Array.from(
      document.querySelectorAll("[data-reco-close]")
    );
    refs.closeButton = document.querySelector("#recoModal .reco-modal__close");

    state.stories = hydrateStories();
    attachTriggers();
    bindControls();
  };

  window.initRecoModal = initRecoModal;
  document.addEventListener("DOMContentLoaded", initRecoModal);
  window.addEventListener("nav:loaded", initRecoModal);
})();
