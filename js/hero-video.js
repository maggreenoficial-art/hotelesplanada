/* Hotel Esplanada — vídeos de fundo (drone no topo e café da manhã)
   Cada <video class="hero-video"> toca só enquanto está visível na tela,
   tem botão de pausa e fica só a foto para quem usa economia de dados
   ou prefere movimento reduzido. */
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  if (reduced || saveData) return; // fica só a foto

  const small = window.matchMedia("(max-width: 768px)").matches;

  document.querySelectorAll("video.hero-video").forEach((video) => {
    const box = video.closest("figure, section");
    const toggle = box && box.querySelector(".hero-toggle");
    if (!toggle) return;
    const label = toggle.dataset.label || "vídeo de fundo";
    let userPaused = false;
    let loaded = false;

    const setPausedUI = (paused) => {
      toggle.classList.toggle("is-paused", paused);
      toggle.setAttribute("aria-label", `${paused ? "Reproduzir" : "Pausar"} ${label}`);
    };
    const tryPlay = () => {
      if (!loaded) {
        video.src = small ? video.dataset.srcMobile : video.dataset.srcDesktop;
        video.preload = "auto";
        loaded = true;
      }
      const p = video.play();
      if (p) p.catch(() => {});
    };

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

    // só carrega e toca quando aparece na tela; pausa ao sair (economiza dados e bateria)
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { if (!userPaused) tryPlay(); }
      else if (!video.paused) video.pause();
    }, { threshold: 0.15, rootMargin: "100px 0px" }).observe(box);
  });
})();
