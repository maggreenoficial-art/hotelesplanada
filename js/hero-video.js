/* Hotel Esplanada — vídeo de drone no fundo do hero */
(() => {
  const video = document.querySelector(".hero-video");
  const toggle = document.querySelector(".hero-toggle");
  if (!video || !toggle) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  if (reduced || saveData) return; // fica só a foto

  const small = window.matchMedia("(max-width: 768px)").matches;
  video.src = small ? video.dataset.srcMobile : video.dataset.srcDesktop;
  video.preload = "auto";
  let userPaused = false;

  const setPausedUI = (paused) => {
    toggle.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? "Reproduzir vídeo de fundo" : "Pausar vídeo de fundo");
  };
  const tryPlay = () => { const p = video.play(); if (p) p.catch(() => {}); };

  video.addEventListener("playing", () => {
    video.classList.add("is-playing");
    toggle.hidden = false;
    setPausedUI(false);
  });
  video.addEventListener("pause", () => setPausedUI(true));
  toggle.addEventListener("click", () => {
    if (video.paused) { userPaused = false; tryPlay(); }
    else { userPaused = true; video.pause(); }
  });

  // pausa quando o topo sai da tela (economiza bateria)
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { if (!userPaused) tryPlay(); }
    else if (!video.paused) video.pause();
  }, { threshold: 0.05 }).observe(video.closest("section"));

  video.load();
})();
