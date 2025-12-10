(function () {
  const container = document.querySelector("[data-include-nav]");
  if (!container) return;

  fetch("./partials/nav.html")
    .then((res) => (res.ok ? res.text() : Promise.reject(res.status)))
    .then((html) => {
      container.innerHTML = html;
      const event = new CustomEvent("nav:loaded");
      window.dispatchEvent(event);
    })
    .catch((err) => {
      console.error("No se pudo cargar la navegación reusable", err);
    });
})();
