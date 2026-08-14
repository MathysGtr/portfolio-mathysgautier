/**
 * Fiabilise la lecture automatique des vidéos décoratives, en particulier sur
 * Safari iOS : la propriété `muted` doit être posée sur l'élément AVANT l'appel
 * à play(), et un nouvel essai est nécessaire quand la vidéo n'est pas encore
 * décodée (ou quand iOS a refusé le premier essai, par ex. en mode économie
 * d'énergie : la lecture repart alors à la première interaction).
 */
export function attachAutoplay(video: HTMLVideoElement | null) {
  if (!video) return;

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");

  let done = false;
  const tryPlay = () => {
    if (done) return;
    video.muted = true;
    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        done = true;
      }).catch(() => {
        /* nouvel essai au prochain événement */
      });
    }
  };

  tryPlay();
  video.addEventListener("loadeddata", tryPlay);
  video.addEventListener("canplay", tryPlay);
  document.addEventListener("touchstart", tryPlay, { passive: true, once: true });
  document.addEventListener("click", tryPlay, { once: true });

  return () => {
    video.removeEventListener("loadeddata", tryPlay);
    video.removeEventListener("canplay", tryPlay);
  };
}
