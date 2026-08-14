import { useCallback, useEffect, useRef, useState } from "react";

const DURATION_MS = 5000;
const FADE_MS = 600;

/**
 * Voile d'introduction affiché à chaque arrivée sur la page d'accueil.
 * L'animation joue ~5 s pendant que le reste du site se charge en arrière-plan,
 * puis le voile disparaît en fondu. Un minuteur garantit toujours la sortie
 * (autoplay bloqué, vidéo indisponible, connexion lente…).
 */
export function IntroOverlay() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timers = useRef<number[]>([]);

  const dismiss = useCallback((delay = 0) => {
    timers.current.push(
      window.setTimeout(() => setLeaving(true), delay),
      window.setTimeout(() => setVisible(false), delay + FADE_MS),
    );
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Verrouille le scroll pendant l'intro.
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    window.scrollTo(0, 0);

    // Tentative de lecture explicite (iOS/Android bloquent parfois l'autoplay).
    videoRef.current?.play?.().catch(() => {
      /* pas grave : le minuteur gère la sortie */
    });

    // Fin garantie après 5 s, quel que soit l'état du chargement des ressources.
    dismiss(reduced ? 300 : DURATION_MS);

    const t = timers.current;
    return () => {
      t.forEach(window.clearTimeout);
      html.style.overflow = prevOverflow;
    };
  }, [dismiss]);

  // Déverrouille le scroll dès la fin de l'intro (le composant reste monté).
  useEffect(() => {
    if (!visible) {
      document.documentElement.style.overflow = "";
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Animation d’introduction"
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-background transition-opacity ease-out ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      {videoFailed ? (
        <div className="flex flex-col items-center gap-4" role="status">
          <span
            className="h-12 w-12 animate-spin rounded-full border-2 border-foreground/20 border-t-copper"
            aria-hidden
          />
          <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
            Chargement…
          </span>
        </div>
      ) : (
        <video
          ref={videoRef}
          src="/intro.mp4"
          autoPlay
          muted
          loop={false}
          playsInline
          disablePictureInPicture
          controls={false}
          preload="auto"
          onError={() => setVideoFailed(true)}
          onEnded={() => dismiss(0)}
          aria-hidden
          className="h-[min(70vw,60vh)] w-[min(70vw,60vh)] object-contain"
        >
          {/* Piste vide : l’animation ne contient aucun dialogue (exigence Lighthouse). */}
          <track kind="captions" srcLang="fr" label="Sans dialogue" default src="data:text/vtt,WEBVTT" />
        </video>
      )}
    </div>
  );
}
