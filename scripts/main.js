let uiInitialized = false;
let currentUser = null;

const AUTH_ROLE_KEY = "app-auth-role";
const AUTH_PROFILE_KEY = "app-auth-profile";
const AUTH_EDIT_KEY = "app-editable-content";
const ADMIN_EMAIL = "aatanaciopinas@gmail.com";
const ADMIN_NAME = "Allison Atanacio piñas";
const ADMIN_PASSWORD = "123456789";
const WELCOME_FLAG_KEY = "app-welcome-shown-role";

const clearAuthState = () => {
  localStorage.removeItem(AUTH_ROLE_KEY);
  localStorage.removeItem(AUTH_PROFILE_KEY);
  localStorage.removeItem(AUTH_EDIT_KEY);
  sessionStorage.removeItem(WELCOME_FLAG_KEY);
};

const THEME_KEY = "preferred-theme";

// Muestra en pantalla los errores de consola para depurar sin abrir devtools.
const initErrorConsole = () => {
  if (window.__errorConsoleInit) return;
  window.__errorConsoleInit = true;

  const panel = document.createElement("section");
  panel.id = "clientErrorConsole";
  panel.className = "error-console";
  panel.innerHTML = `
    <div class="error-console__header">
      <span>Errores en consola</span>
      <div class="error-console__actions">
        <button type="button" data-error-toggle>Ocultar</button>
        <button type="button" data-error-clear>Limpiar</button>
      </div>
    </div>
    <div class="error-console__body" aria-live="polite"></div>
  `;
  document.body.appendChild(panel);

  const body = panel.querySelector(".error-console__body");
  const toggleBtn = panel.querySelector("[data-error-toggle]");
  const clearBtn = panel.querySelector("[data-error-clear]");

  const formatValue = (val) => {
    if (val instanceof Error) return val.stack || val.message;
    if (typeof val === "object") {
      try {
        return JSON.stringify(val, null, 2);
      } catch (e) {
        return String(val);
      }
    }
    return String(val);
  };

  const addEntry = (source, payload) => {
    if (!body) return;
    const entry = document.createElement("article");
    entry.className = "error-console__item";
    const when = new Date().toLocaleTimeString();
    const message = Array.isArray(payload)
      ? payload.map(formatValue).join("\n")
      : formatValue(payload);
    entry.innerHTML = `
      <header>${source} · ${when}</header>
      <pre>${message}</pre>
    `;
    body.prepend(entry);
    while (body.children.length > 8) {
      body.removeChild(body.lastChild);
    }
    panel.classList.add("error-console--visible");
  };

  toggleBtn?.addEventListener("click", () => {
    panel.classList.toggle("error-console--collapsed");
    toggleBtn.textContent = panel.classList.contains("error-console--collapsed")
      ? "Mostrar"
      : "Ocultar";
  });

  clearBtn?.addEventListener("click", () => {
    if (body) body.innerHTML = "";
  });

  const originalError = console.error.bind(console);
  console.error = (...args) => {
    addEntry("console.error", args);
    originalError(...args);
  };

  window.addEventListener("error", (event) => {
    addEntry("window.error", [event.message, event.filename, event.lineno]);
  });

  window.addEventListener("unhandledrejection", (event) => {
    addEntry("promise", [event.reason]);
  });
};

const getPreferredTheme = () => {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === "light" || stored === "dark") return stored;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
};

const applyTheme = (theme) => {
  const next = theme === "light" ? "light" : "dark";
  document.body.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", next === "light" ? "true" : "false");
    btn.textContent = next === "light" ? "☀️ Claro" : "🌙 Oscuro";
  });
};

// Aplicar tema lo antes posible para evitar parpadeos de estilo
applyTheme(getPreferredTheme());

document.addEventListener("DOMContentLoaded", initErrorConsole);
window.addEventListener("nav:loaded", initErrorConsole);

const loadAuthState = () => {
  const role = localStorage.getItem(AUTH_ROLE_KEY) || "";
  const profile = localStorage.getItem(AUTH_PROFILE_KEY);
  let parsed = null;
  try {
    parsed = profile ? JSON.parse(profile) : null;
  } catch (e) {
    parsed = null;
  }
  return { role, profile: parsed };
};

const saveAuthState = (role, profile = null) => {
  localStorage.setItem(AUTH_ROLE_KEY, role);
  if (profile) localStorage.setItem(AUTH_PROFILE_KEY, JSON.stringify(profile));
  else localStorage.removeItem(AUTH_PROFILE_KEY);
};

const ensureProfileChip = () => {
  const root = document.querySelector("[data-profile-chip]");
  if (!root) return null;
  const btn = root.querySelector(".profile-chip__btn");
  const menu = root.querySelector(".profile-chip__menu");
  const switchBtn = root.querySelector("[data-profile-switch]");
  return { root, btn, menu, switchBtn };
};

const renderProfileChip = (role, profile) => {
  const chip = document.querySelector("[data-profile-chip]");
  if (!chip) return;
  const initialEl = chip.querySelector("[data-profile-initial]");
  const nameEl = chip.querySelector("[data-profile-name]");
  const roleEl = chip.querySelector("[data-profile-role]");
  const emailEl = chip.querySelector("[data-profile-email]");
  const methodEl = chip.querySelector("[data-profile-method]");

  const isAdmin = role === "admin";
  const isGuest = role === "guest" || !role;
  const displayName = profile?.name || (isGuest ? "Invitado" : "Usuario");
  const displayEmail = profile?.email || (isGuest ? "—" : "Sin correo");
  const method = isAdmin
    ? "Administrador"
    : profile?.email
    ? "Registrado"
    : "Invitado";
  const roleLabel = isAdmin
    ? "Administrador"
    : isGuest
    ? "Invitado"
    : "Usuario";
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase() || "?";

  if (initialEl) initialEl.textContent = initials;
  if (nameEl) nameEl.textContent = displayName;
  if (roleEl) roleEl.textContent = roleLabel;
  if (emailEl) emailEl.textContent = displayEmail;
  if (methodEl) methodEl.textContent = method;
};

const applyRoleUI = (role) => {
  document.body.dataset.role = role || "guest";
  document.body.classList.toggle("admin-mode", role === "admin");
};

const ensureEditableContent = () => {
  if (!document.body.classList.contains("admin-mode")) return;
  const editableSelectors = [
    "#hero h1",
    "#hero .hero__subtitle",
    "#hero .hero__trust",
  ];
  const stored = (() => {
    try {
      return JSON.parse(localStorage.getItem(AUTH_EDIT_KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  })();

  editableSelectors.forEach((sel) => {
    const el = document.querySelector(sel);
    if (!el) return;
    el.dataset.editable = "true";
    if (stored[sel]) el.innerHTML = stored[sel];
  });

  const toggleEdit = (active) => {
    editableSelectors.forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.contentEditable = active ? "true" : "false";
      el.classList.toggle("is-editing", active);
      if (!active) {
        stored[sel] = el.innerHTML;
        localStorage.setItem(AUTH_EDIT_KEY, JSON.stringify(stored));
      }
    });
  };

  return { toggleEdit };
};

const ensureAdminPanel = () => {
  const panelId = "adminPanel";
  let panel = document.getElementById(panelId);
  if (panel) return panel;
  panel = document.createElement("div");
  panel.id = panelId;
  panel.className = "admin-panel";
  panel.innerHTML = `
    <div class="admin-panel__role" data-admin-role>Admin</div>
    <div class="admin-panel__actions">
      <button type="button" data-admin-edit>Editar</button>
      <button type="button" data-admin-logout>Salir</button>
    </div>
  `;
  document.body.appendChild(panel);
  return panel;
};

const ensureAuthGate = () => {
  const existing = document.getElementById("authGate");
  if (existing) return existing;

  const gate = document.createElement("section");
  gate.id = "authGate";
  gate.className = "auth-gate";
  gate.innerHTML = `
    <div class="auth-gate__overlay"></div>
    <div class="auth-gate__dialog" role="dialog" aria-modal="true" aria-labelledby="authGateTitle">
      <h2 id="authGateTitle">Bienvenido</h2>
      <p class="auth-gate__subtitle">Elige cómo deseas entrar</p>
      <form class="auth-gate__form" data-auth-register>
        <label>Nombre <input name="name" required placeholder="Tu nombre" /></label>
        <label>Correo <input name="email" type="email" required placeholder="tu@correo.com" /></label>
        <button type="submit" class="btn solid">Registrarme</button>
      </form>
      <div class="auth-gate__actions">
        <button type="button" data-auth-guest class="btn ghost">Entrar como invitado</button>
        <button type="button" data-auth-admin class="btn outline">Entrar como administrador</button>
      </div>
    </div>
  `;
  document.body.appendChild(gate);
  return gate;
};

const ensureAdminModal = () => {
  let modal = document.getElementById("adminModal");
  if (modal) return modal;
  modal = document.createElement("section");
  modal.id = "adminModal";
  modal.className = "admin-modal";
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="admin-modal__backdrop" data-admin-close></div>
    <div class="admin-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="adminModalTitle">
      <header class="admin-modal__header">
        <div>
          <p class="admin-modal__eyebrow">Acceso privado</p>
          <h3 id="adminModalTitle">Entrar como administrador</h3>
        </div>
        <button type="button" class="admin-modal__close" data-admin-close aria-label="Cerrar">✕</button>
      </header>
      <form class="admin-modal__form" data-admin-form>
        <label>Correo del administrador
          <input name="email" type="email" required placeholder="correo@ejemplo.com" autocomplete="username" />
        </label>
        <label class="admin-modal__password">Contraseña
          <div class="admin-modal__password-field">
            <input name="password" type="password" required placeholder="Ingresa la clave" autocomplete="current-password" />
            <button type="button" class="admin-modal__toggle" data-admin-toggle aria-pressed="false">Ver</button>
          </div>
        </label>
        <div class="admin-modal__actions">
          <button type="button" class="btn ghost" data-admin-close>Cancelar</button>
          <button type="submit" class="btn solid">Entrar</button>
        </div>
      </form>
      <p class="admin-modal__hint">Solo Allison puede acceder a esta sección.</p>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
};

const ensureWelcomeModal = () => {
  let modal = document.getElementById("welcomeModal");
  if (modal) return modal;
  modal = document.createElement("section");
  modal.id = "welcomeModal";
  modal.className = "welcome-modal";
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="welcome-modal__backdrop" data-welcome-close></div>
    <div class="welcome-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="welcomeTitle">
      <div class="welcome-modal__icon">👋</div>
      <h3 id="welcomeTitle" class="welcome-modal__title">Bienvenido</h3>
      <p class="welcome-modal__message" data-welcome-message>Disfruta tu visita.</p>
      <button type="button" class="btn solid" data-welcome-close>Cerrar</button>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
};

const shouldShowWelcome = (role) => {
  const last = sessionStorage.getItem(WELCOME_FLAG_KEY);
  return (role || "guest") !== (last || "");
};

const markWelcomeShown = (role) => {
  sessionStorage.setItem(WELCOME_FLAG_KEY, role || "guest");
};

const ensureAuthResetButton = () => {
  let btn = document.getElementById("authResetBtn");
  if (btn) return btn;
  btn = document.createElement("button");
  btn.id = "authResetBtn";
  btn.className = "auth-reset-btn";
  btn.type = "button";
  btn.title = "Cambiar usuario";
  btn.textContent = "🔒";
  document.body.appendChild(btn);
  return btn;
};

const initUI = () => {
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelector(".nav-links");
  const loginButtons = document.querySelectorAll("[data-login-google]");
  const logoutButtons = document.querySelectorAll("[data-logout]");
  const userNameEls = document.querySelectorAll("[data-user-name]");
  const userEmailEls = document.querySelectorAll("[data-user-email]");
  const userAvatarEls = document.querySelectorAll("[data-user-avatar]");
  const themeToggles = document.querySelectorAll("[data-theme-toggle]");
  const isStaticHost = window.location.hostname.endsWith("github.io");

  if (!navToggle || !navLinks) return;
  if (uiInitialized) return;
  uiInitialized = true;

  const url = new URL(window.location.href);
  const forceReset =
    url.searchParams.get("resetAuth") === "1" || url.hash.includes("resetAuth");

  if (forceReset) {
    clearAuthState();
  }

  const { role, profile } = loadAuthState();
  applyRoleUI(role || "guest");
  renderProfileChip(role, profile);

  // Controla el menú hamburguesa en mobile
  navToggle.addEventListener("click", () => {
    navLinks.classList.toggle("nav-links--open");
    navToggle.classList.toggle("nav-toggle--open");
  });

  // Auth UI simple (login Google via backend). En GitHub Pages no hay backend,
  // así que ocultamos los botones para evitar redirecciones fallidas.
  if (isStaticHost) {
    loginButtons.forEach((btn) => (btn.style.display = "none"));
    logoutButtons.forEach((btn) => (btn.style.display = "none"));
    document.querySelectorAll(".auth-anon, .auth-logged").forEach((el) => {
      el.style.display = "none";
    });
  }

  // Auth UI simple (login Google via backend)
  const initialsFrom = (name = "") => {
    const trimmed = name.trim();
    if (!trimmed) return "?";
    const parts = trimmed.split(/\s+/).slice(0, 2);
    return parts
      .map((p) => p[0])
      .join("")
      .toUpperCase();
  };

  const setUser = (user) => {
    const authed = Boolean(user);
    document.body.classList.toggle("authenticated", authed);
    currentUser = user;

    if (!authed) return;

    userNameEls.forEach((el) => (el.textContent = user.name || "Visitante"));
    userEmailEls.forEach((el) => (el.textContent = user.email || ""));
    userAvatarEls.forEach((el) => {
      el.textContent = initialsFrom(user.name || user.email || "?");
    });
  };

  const fetchMe = async () => {
    try {
      const res = await fetch("/api/me", { credentials: "include" });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user);
    } catch (err) {
      console.error("No se pudo obtener la sesión", err);
    }
  };

  loginButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      window.location.href = "/auth/google";
    });
  });

  logoutButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await fetch("/auth/logout", { method: "POST", credentials: "include" });
      } catch (err) {
        console.error("Error al cerrar sesión", err);
      } finally {
        document.body.classList.remove("authenticated");
        setUser(null);
        window.location.href = "/";
      }
    });
  });

  // Tema claro/oscuro con recuerdo de preferencia
  const currentTheme = getPreferredTheme();
  applyTheme(currentTheme);

  themeToggles.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = document.body.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next);
    });
  });

  fetchMe();

  // Auth Gate interactions
  const gate = ensureAuthGate();
  const form = gate.querySelector("[data-auth-register]");
  const guestBtn = gate.querySelector("[data-auth-guest]");
  const adminBtn = gate.querySelector("[data-auth-admin]");
  const hideGate = () => gate.classList.add("auth-gate--hidden");
  const showGate = () => gate.classList.remove("auth-gate--hidden");
  const profileChip = ensureProfileChip();
  const closeProfileMenu = () => {
    if (!profileChip?.menu || !profileChip?.btn) return;
    profileChip.menu.hidden = true;
    profileChip.btn.setAttribute("aria-expanded", "false");
  };
  closeProfileMenu();
  const adminModal = ensureAdminModal();
  const adminForm = adminModal.querySelector("[data-admin-form]");
  const adminCloseButtons = adminModal.querySelectorAll("[data-admin-close]");
  const adminPwdInput = adminModal.querySelector("input[name='password']");
  const adminPwdToggle = adminModal.querySelector("[data-admin-toggle]");
  const openAdminModal = () => {
    adminModal.classList.add("admin-modal--open");
    adminModal.setAttribute("aria-hidden", "false");
    adminModal.querySelector("input[name='email']")?.focus();
  };
  const closeAdminModal = () => {
    adminModal.classList.remove("admin-modal--open");
    adminModal.setAttribute("aria-hidden", "true");
    if (adminPwdInput) adminPwdInput.type = "password";
    if (adminPwdToggle) {
      adminPwdToggle.textContent = "Ver";
      adminPwdToggle.setAttribute("aria-pressed", "false");
    }
  };
  adminCloseButtons.forEach((btn) =>
    btn.addEventListener("click", closeAdminModal)
  );
  adminModal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAdminModal();
  });
  adminPwdToggle?.addEventListener("click", () => {
    if (!adminPwdInput) return;
    const show = adminPwdInput.type === "password";
    adminPwdInput.type = show ? "text" : "password";
    adminPwdToggle.textContent = show ? "Ocultar" : "Ver";
    adminPwdToggle.setAttribute("aria-pressed", show ? "true" : "false");
  });

  const welcomeModal = ensureWelcomeModal();
  const welcomeMessageEl = welcomeModal.querySelector("[data-welcome-message]");
  const welcomeCloseBtns = welcomeModal.querySelectorAll(
    "[data-welcome-close]"
  );
  const openWelcome = (role, profileData) => {
    if (!shouldShowWelcome(role)) return;
    const isAdmin = role === "admin";
    const isGuest = role === "guest" || !role;
    const name =
      profileData?.name || (isGuest ? "Invitado" : "Usuario registrado");
    const message = isAdmin
      ? `Bienvenido ${ADMIN_NAME}`
      : isGuest
      ? "Bienvenido, explora libremente como invitado."
      : `Bienvenido ${name}`;
    if (welcomeMessageEl) welcomeMessageEl.textContent = message;
    welcomeModal.classList.add("welcome-modal--open");
    welcomeModal.setAttribute("aria-hidden", "false");
    markWelcomeShown(role);
  };
  const closeWelcome = () => {
    welcomeModal.classList.remove("welcome-modal--open");
    welcomeModal.setAttribute("aria-hidden", "true");
  };
  welcomeCloseBtns.forEach((btn) =>
    btn.addEventListener("click", closeWelcome)
  );
  welcomeModal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeWelcome();
  });

  const startRole = (nextRole, profile) => {
    saveAuthState(nextRole, profile || null);
    applyRoleUI(nextRole);
    renderProfileChip(nextRole, profile || null);
    if (nextRole === "admin") {
      const panel = ensureAdminPanel();
      const editor = ensureEditableContent();
      const editBtn = panel.querySelector("[data-admin-edit]");
      const logoutBtn = panel.querySelector("[data-admin-logout]");
      let editing = false;

      editBtn.onclick = () => {
        editing = !editing;
        editor?.toggleEdit(editing);
        editBtn.textContent = editing ? "Guardar" : "Editar";
      };

      logoutBtn.onclick = () => {
        clearAuthState();
        applyRoleUI("guest");
        renderProfileChip("guest", null);
        panel.remove();
        window.location.reload();
      };
    }
    hideGate();
    openWelcome(nextRole, profile || null);
  };

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = (data.get("name") || "").toString().trim();
    const email = (data.get("email") || "").toString().trim();
    if (!name || !email) return;
    startRole("user", { name, email });
  });

  guestBtn?.addEventListener("click", () => startRole("guest"));

  adminBtn?.addEventListener("click", () => {
    openAdminModal();
  });

  adminForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(adminForm);
    const email = (data.get("email") || "").toString().trim().toLowerCase();
    const password = (data.get("password") || "").toString();
    const isValidEmail = email === ADMIN_EMAIL.toLowerCase();
    const isValidPassword = password === ADMIN_PASSWORD;
    if (isValidEmail && isValidPassword) {
      closeAdminModal();
      startRole("admin", { name: ADMIN_NAME, email: ADMIN_EMAIL });
      alert(`Bienvenido ${ADMIN_NAME}`);
    } else {
      alert("Correo o contraseña incorrectos");
    }
  });

  const resetBtn = ensureAuthResetButton();
  resetBtn.onclick = () => {
    clearAuthState();
    applyRoleUI("guest");
    renderProfileChip("guest", null);
    document.querySelector("#adminPanel")?.remove();
    showGate();
  };

  if (profileChip?.btn) {
    profileChip.btn.addEventListener("click", () => {
      if (!profileChip.menu) return;
      const expanded = profileChip.btn.getAttribute("aria-expanded") === "true";
      const next = !expanded;
      profileChip.btn.setAttribute("aria-expanded", String(next));
      profileChip.menu.hidden = !next;
    });
  }

  if (profileChip?.switchBtn) {
    profileChip.switchBtn.addEventListener("click", () => {
      clearAuthState();
      applyRoleUI("guest");
      renderProfileChip("guest", null);
      document.querySelector("#adminPanel")?.remove();
      closeProfileMenu();
      showGate();
    });
  }

  document.addEventListener("click", (e) => {
    if (!profileChip?.root) return;
    if (profileChip.root.contains(e.target)) return;
    closeProfileMenu();
  });

  if (!role || forceReset) {
    showGate();
  } else {
    hideGate();
    if (role === "admin") {
      ensureAdminPanel();
      ensureEditableContent();
    }
    openWelcome(role, profile);
  }
};
document.addEventListener("DOMContentLoaded", initUI);
window.addEventListener("nav:loaded", initUI);
window.initSiteUI = initUI;

const initWhatsAppFab = () => {
  const fab = document.querySelector(".whatsapp-fab");
  if (!fab) return;
  const phone = fab.dataset.waPhone || "51905775565";
  const button = fab.querySelector(".whatsapp-fab__button");
  const menu = fab.querySelector(".whatsapp-fab__menu");
  const items = fab.querySelectorAll("[data-wa-template]");

  const templates = {
    colaborar: {
      subject: "Colaborar con el proyecto",
      details: [
        "- Tipo de aporte: investigación, redacción, audio o diseño.",
        "- Disponibilidad: (comenta días/horas).",
        "- En qué historia o zona quieres apoyar:",
      ],
    },
    sugerir: {
      subject: "Sugerir una nueva historia o corrección",
      details: [
        "- Nombre de la historia o lugar:",
        "- Qué se debería agregar o corregir:",
        "- Fuente o referencia (si la tienes):",
      ],
    },
    soporte: {
      subject: "Soporte de acceso o guardado",
      details: [
        "- Qué estabas intentando hacer (leer, marcar, compartir):",
        "- Mensaje de error o comportamiento observado:",
        "- Dispositivo/navegador y horario aproximado:",
      ],
    },
  };

  const buildMessage = (key) => {
    const template = templates[key] || templates.colaborar;
    const lines = ["Hola Alexander y Alison,"];

    if (currentUser && (currentUser.name || currentUser.email)) {
      const name = currentUser.name || "Visitante";
      const email = currentUser.email ? ` (${currentUser.email})` : "";
      lines.push(`Soy ${name}${email}.`);
    }

    lines.push("", `Solicitud: ${template.subject}`, "Detalles:");
    template.details.forEach((line) => lines.push(line));
    lines.push("", "Gracias por tu tiempo. Quedo atento/a.");

    return lines.join("\n").trim();
  };

  const sendWhatsApp = (templateKey) => {
    const message = buildMessage(templateKey);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  };

  if (button && menu) {
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      const next = !expanded;
      button.setAttribute("aria-expanded", String(next));
      menu.hidden = !next;
    });
  }

  items.forEach((item) => {
    item.addEventListener("click", () => {
      sendWhatsApp(item.dataset.waTemplate);
    });
  });

  document.addEventListener("click", (e) => {
    if (!fab.contains(e.target)) {
      if (button) button.setAttribute("aria-expanded", "false");
      if (menu) menu.hidden = true;
    }
  });
};

document.addEventListener("DOMContentLoaded", initWhatsAppFab);
window.addEventListener("nav:loaded", initWhatsAppFab);

const initEmblemModal = () => {
  const trigger = document.querySelector("[data-emblem-trigger]");
  const modal = document.getElementById("emblemModal");
  if (!trigger || !modal) return;

  const backdrop = modal.querySelector(".emblem-modal__backdrop");
  const dialog = modal.querySelector(".emblem-modal__dialog");
  const closeButtons = modal.querySelectorAll("[data-emblem-close]");

  const openModal = () => {
    modal.classList.add("emblem-modal--open");
    modal.setAttribute("aria-hidden", "false");
    dialog?.focus();
    document.body.classList.add("modal-open");
  };

  const closeModal = () => {
    modal.classList.remove("emblem-modal--open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  };

  trigger.addEventListener("click", openModal);
  backdrop?.addEventListener("click", closeModal);
  closeButtons.forEach((btn) => btn.addEventListener("click", closeModal));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
};

document.addEventListener("DOMContentLoaded", initEmblemModal);
window.addEventListener("nav:loaded", initEmblemModal);

const initGuideModal = () => {
  const trigger = document.querySelector("[data-guide-trigger]");
  const modal = document.getElementById("guideModal");
  if (!trigger || !modal) return;

  const backdrop = modal.querySelector(".guide-modal__backdrop");
  const dialog = modal.querySelector(".guide-modal__dialog");
  const closeButtons = modal.querySelectorAll("[data-guide-close]");

  const open = () => {
    modal.classList.add("guide-modal--open");
    modal.setAttribute("aria-hidden", "false");
    dialog?.focus();
    document.body.classList.add("modal-open");
  };

  const close = () => {
    modal.classList.remove("guide-modal--open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  };

  trigger.addEventListener("click", open);
  backdrop?.addEventListener("click", close);
  closeButtons.forEach((btn) => btn.addEventListener("click", close));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
};

document.addEventListener("DOMContentLoaded", initGuideModal);
window.addEventListener("nav:loaded", initGuideModal);

const ensureStoryModal = () => {
  let modal = document.getElementById("sodModal");
  if (modal) return modal;
  modal = document.createElement("div");
  modal.id = "sodModal";
  modal.className = "reco-modal";
  modal.setAttribute("aria-hidden", "true");
  modal.innerHTML = `
    <div class="reco-modal__backdrop" data-sod-close></div>
    <div class="reco-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="sodModalTitle">
      <button class="reco-modal__close" data-sod-close aria-label="Cerrar">✕</button>
      <div class="reco-modal__header">
        <span class="pill pill--reco" id="sodModalZone">—</span>
        <span class="pill pill--reco" id="sodModalTipo">—</span>
        <span class="pill pill--reco" id="sodModalAmbiente">—</span>
      </div>
      <div class="reco-modal__body">
        <h3 class="reco-modal__title" id="sodModalTitle">Historia</h3>
        <p class="reco-modal__excerpt" id="sodModalExcerpt"></p>
        <div class="reco-modal__text" id="sodModalBody"></div>
      </div>
      <div class="reco-modal__controls">
        <div class="reco-progress" aria-hidden="true">
          <div class="reco-progress__bar" style="width: 100%"></div>
        </div>
        <div class="reco-modal__nav">
          <button class="button" data-sod-close>Cerrar</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
};

const openStoryModal = (story) => {
  if (!story) return;
  const modal = ensureStoryModal();
  const zone = modal.querySelector("#sodModalZone");
  const tipo = modal.querySelector("#sodModalTipo");
  const amb = modal.querySelector("#sodModalAmbiente");
  const title = modal.querySelector("#sodModalTitle");
  const excerpt = modal.querySelector("#sodModalExcerpt");
  const body = modal.querySelector("#sodModalBody");

  if (zone) zone.textContent = story.zona || "—";
  if (tipo) tipo.textContent = story.tipo || "—";
  if (amb) amb.textContent = story.ambiente || "—";
  if (title) title.textContent = story.titulo || "Historia";
  if (excerpt) excerpt.textContent = story.extracto || "";
  if (body)
    body.innerHTML = `${
      story.cuerpo || ""
    }<p class="reco-modal__lesson"><strong>Enseñanza:</strong> ${
      story.ensenanza || ""
    }</p>`;

  modal.classList.add("reco-modal--open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");

  const closeAll = () => {
    modal.classList.remove("reco-modal--open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  };

  modal.querySelectorAll("[data-sod-close]").forEach((btn) => {
    btn.onclick = closeAll;
  });
  modal
    .querySelector(".reco-modal__backdrop")
    ?.addEventListener("click", closeAll, { once: true });
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") closeAll();
    },
    { once: true }
  );
};

const pickStoryOfDay = () => {
  if (!Array.isArray(window.storiesData) || !window.storiesData.length) return;
  const slots = document.querySelectorAll("[data-story-of-day]");
  if (!slots.length) return;
  const countWords = (text = "") => {
    const matches = text.trim().match(/\b\w+\b/g);
    return matches ? matches.length : 0;
  };
  const story =
    window.storiesData[Math.floor(Math.random() * window.storiesData.length)];

  slots.forEach((slot) => {
    const titleEl = slot.querySelector("[data-sod-title]");
    const excerptEl = slot.querySelector("[data-sod-excerpt]");
    const bodyEl = slot.querySelector("[data-sod-body]");
    const zoneEl = slot.querySelector("[data-sod-zone]");
    const ambEl = slot.querySelector("[data-sod-ambiente]");
    const timeEl = slot.querySelector("[data-sod-tiempo]");
    const readBtn = slot.querySelector("[data-sod-read]");
    const shareBtn = slot.querySelector("[data-sod-share]");

    const readingMinutes = Math.max(
      1,
      Math.ceil(countWords(story.cuerpo || "") / 180)
    );

    if (titleEl) titleEl.textContent = story.titulo;
    if (excerptEl) excerptEl.textContent = story.extracto;
    if (zoneEl) zoneEl.textContent = story.zona;
    if (ambEl) ambEl.textContent = story.ambiente;
    if (timeEl) timeEl.textContent = `⏱ ${readingMinutes} min`;
    if (bodyEl) {
      bodyEl.innerHTML = `${
        story.cuerpo
      }<p class="story-card__lesson"><strong>Enseñanza:</strong> ${
        story.ensenanza || ""
      }</p>`;
      bodyEl.hidden = true;
    }

    const openBody = () => openStoryModal(story);

    const doShare = async () => {
      const shareData = {
        title: story.titulo,
        text: `${story.titulo} — ${story.extracto}`,
        url: `${window.location.origin}${window.location.pathname}#${story.id}`,
      };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
        } else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(
            `${shareData.title}\n${shareData.text}\n${shareData.url}`
          );
          if (shareBtn) {
            shareBtn.textContent = "Copiado";
            setTimeout(() => (shareBtn.textContent = "Compartir"), 1200);
          }
        }
      } catch (e) {
        console.error("No se pudo compartir", e);
      }
    };

    readBtn?.addEventListener("click", openBody);
    shareBtn?.addEventListener("click", doShare);
  });
};

document.addEventListener("DOMContentLoaded", pickStoryOfDay);
window.addEventListener("nav:loaded", pickStoryOfDay);

// Exponer inicializadores para reusarlos al navegar sin recargar.
window.initWhatsAppFab = initWhatsAppFab;
window.initEmblemModal = initEmblemModal;
window.initGuideModal = initGuideModal;
window.pickStoryOfDay = pickStoryOfDay;
window.openStoryModal = openStoryModal;

const registerServiceWorker = () => {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register("/sw.js")
    .catch((err) => console.warn("SW no se pudo registrar", err));
};

document.addEventListener("DOMContentLoaded", registerServiceWorker);
