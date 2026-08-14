import { useCallback, useEffect, useRef, useState } from "react";
import introAsset from "@/assets/intro.mp4.asset.json";

const SESSION_KEY = "mg-intro-seen";
const DURATION_MS = 5000;
const FADE_MS = 600;

/**
 * Voile d'introduction rendu dès le premier paint (SSR inclus) : l'animation
 * joue ~5 s sur tous les appareils pendant que le site se charge en arrière-plan,
 * puis le voile disparaît en fondu. Robuste si la lecture auto échoue (mobile) :
 * un minuteur garantit toujours la sortie.
 */
export function IntroOverlay() {
  // Rendu par défaut côté serveur ET au premier rendu client (pas de mismatch).
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const timers = useRef<number[]>([]);

  const dismiss = useCallback((delay = 0) => {
    timers.current.push(
      window.setTimeout(() => setLeaving(true), delay),
      window.setTimeout(() => setVisible(false), delay + FADE_MS),
    );
  }, []);

  useEffect(() => {
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SESSION_KEY) === "1";
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* stockage indisponible : on joue l'intro */
    }

    if (alreadySeen) {
      setVisible(false);
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Verrouille le scroll pendant l'intro.
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    window.scrollTo(0, 0);

    // Tentative de lecture explicite (iOS/Android bloquent parfois l'autoplay).
    const v = videoRef.current;
    v?.play?.().catch(() => {
      /* pas grave : le minuteur gère la sortie */
    });

    dismiss(reduced ? 300 : DURATION_MS);

    const t = timers.current;
    return () => {
      t.forEach(window.clearTimeout);
      html.style.overflow = prevOverflow;
    };
  }, [dismiss]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Animation d’introduction"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-background transition-opacity ease-out ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      <video
        ref={videoRef}
        src={introAsset.url}
        autoPlay
        muted
        loop={false}
        playsInline
        disablePictureInPicture
        controls={false}
        preload="auto"
        onEnded={() => dismiss(0)}
        aria-hidden
        className="h-[min(70vw,60vh)] w-[min(70vw,60vh)] object-contain"
      >
        {/* Piste vide : l’animation ne contient aucun dialogue (exigence Lighthouse). */}
        <track kind="captions" srcLang="fr" label="Sans dialogue" default src="data:text/vtt,WEBVTT" />
      </video>
      <button
        type="button"
        onClick={() => dismiss(0)}
        className="absolute bottom-8 rounded-full border border-foreground/30 px-4 py-2 text-xs uppercase tracking-[0.18em] text-foreground/70 transition hover:text-foreground"
      >
        Passer l’introduction
      </button>
    </div>
  );
}
