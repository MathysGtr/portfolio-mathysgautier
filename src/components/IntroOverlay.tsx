import { useEffect, useRef, useState } from "react";
import introAsset from "@/assets/intro.mp4.asset.json";

const SESSION_KEY = "mg-intro-seen";
const DURATION_MS = 5000;

/**
 * Voile d'introduction affiché au premier chargement de la session :
 * l'animation joue pendant ~5 s pendant que le site se charge en arrière-plan,
 * puis le voile disparaît en fondu.
 */
export function IntroOverlay() {
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || sessionStorage.getItem(SESSION_KEY)) return;
    sessionStorage.setItem(SESSION_KEY, "1");
    setActive(true);
  }, []);

  useEffect(() => {
    if (!active) return;
    document.documentElement.style.overflow = "hidden";
    const leave = window.setTimeout(() => setLeaving(true), DURATION_MS);
    const done = window.setTimeout(() => setActive(false), DURATION_MS + 600);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(done);
      document.documentElement.style.overflow = "";
    };
  }, [active]);

  if (!mounted || !active) return null;

  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-background transition-opacity duration-[600ms] ease-out ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        src={introAsset.url}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={() => setLeaving(true)}
        className="h-[min(60vw,60vh)] w-[min(60vw,60vh)] object-contain"
      />
    </div>
  );
}
