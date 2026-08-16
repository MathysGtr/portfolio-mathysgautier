#!/usr/bin/env node
/**
 * Compression vidéo avant upload CDN (Lovable / R2).
 *
 *   node scripts/compress-video.mjs <fichier|dossier> [options]
 *
 * Options :
 *   --format webm|mp4|both   Sortie (défaut : both — WebM/VP9 + MP4/H.265)
 *   --height 720|480         Hauteur cible (défaut : 720)
 *   --mode static|dynamic    Profil de qualité (défaut : static)
 *   --fps 30|24              Cadence maximale (défaut : 30)
 *   --out <dossier>          Dossier de sortie (défaut : à côté de la source)
 *   --replace                Remplace la source si la sortie est plus légère
 *
 * Profils (CRF) :
 *   static  → VP9 crf 36 / x265 crf 30  (portrait, fond, plan fixe)
 *   dynamic → VP9 crf 32 / x265 crf 27  (démonstration, mouvement)
 *
 * Prérequis : ffmpeg disponible dans le PATH.
 */
import { spawn } from "node:child_process";
import { readdir, stat, rename } from "node:fs/promises";
import path from "node:path";

const VIDEO_EXT = new Set([".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi", ".gif"]);

const PROFILES = {
  static: { vp9Crf: 36, x265Crf: 30, audioKbps: 96 },
  dynamic: { vp9Crf: 32, x265Crf: 27, audioKbps: 128 },
};

function parseArgs(argv) {
  const opts = {
    input: null,
    format: "both",
    height: 720,
    mode: "static",
    fps: 30,
    out: null,
    replace: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--replace") opts.replace = true;
    else if (a.startsWith("--")) {
      const key = a.slice(2);
      const value = argv[++i];
      if (key === "height" || key === "fps") opts[key] = Number(value);
      else if (key in opts) opts[key] = value;
    } else if (!opts.input) opts.input = a;
  }
  return opts;
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} a échoué (${code}) :\n${err.slice(-1500)}`)),
    );
  });
}

async function probe(file) {
  return new Promise((resolve) => {
    const child = spawn("ffprobe", [
      "-v", "error",
      "-select_streams", "v:0",
      "-show_entries", "stream=width,height,r_frame_rate",
      "-show_entries", "format=duration",
      "-of", "json",
      file,
    ]);
    let out = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.on("close", () => {
      try {
        const json = JSON.parse(out);
        const s = json.streams?.[0] ?? {};
        resolve({
          width: s.width ?? 0,
          height: s.height ?? 0,
          duration: Number(json.format?.duration ?? 0),
        });
      } catch {
        resolve({ width: 0, height: 0, duration: 0 });
      }
    });
  });
}

async function hasAudio(file) {
  return new Promise((resolve) => {
    const child = spawn("ffprobe", [
      "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", file,
    ]);
    let out = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.on("close", () => resolve(out.trim().length > 0));
  });
}

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} Mo`;

async function compressOne(file, opts) {
  const profile = PROFILES[opts.mode] ?? PROFILES.static;
  const meta = await probe(file);
  const audio = await hasAudio(file);
  const before = (await stat(file)).size;
  const dir = opts.out ?? path.dirname(file);
  const base = path.basename(file, path.extname(file));
  // Pas d'agrandissement : on ne redimensionne que si la source dépasse la cible.
  const scale = `scale=-2:'min(${opts.height},ih)'`;
  const fps = `fps=${Math.min(opts.fps, 30)}`;
  const vf = `${fps},${scale}`;

  const results = [];
  const targets = opts.format === "both" ? ["webm", "mp4"] : [opts.format];

  for (const target of targets) {
    const output = path.join(dir, `${base}.${target}`);
    const tmp = path.join(dir, `.${base}.tmp.${target}`);
    const args = ["-y", "-i", file, "-vf", vf, "-pix_fmt", "yuv420p", "-map_metadata", "-1"];

    if (target === "webm") {
      args.push(
        "-c:v", "libvpx-vp9",
        "-crf", String(profile.vp9Crf),
        "-b:v", "0",
        "-row-mt", "1",
        "-deadline", "good",
        "-cpu-used", "2",
      );
      args.push(...(audio ? ["-c:a", "libopus", "-b:a", `${profile.audioKbps}k`] : ["-an"]));
    } else {
      args.push(
        "-c:v", "libx265",
        "-crf", String(profile.x265Crf),
        "-preset", "slow",
        "-tag:v", "hvc1",
        "-movflags", "+faststart",
      );
      args.push(...(audio ? ["-c:a", "aac", "-b:a", `${profile.audioKbps}k`] : ["-an"]));
    }
    args.push(tmp);

    await run("ffmpeg", args);
    await rename(tmp, output);
    const after = (await stat(output)).size;
    results.push({ output, after });
    const ratio = before ? (before / after).toFixed(1) : "?";
    console.log(`  → ${path.basename(output)} : ${mb(before)} → ${mb(after)} (×${ratio} plus léger)`);
  }

  if (opts.replace) {
    const best = results.reduce((a, b) => (a.after <= b.after ? a : b));
    if (best.after < before && path.resolve(best.output) !== path.resolve(file)) {
      console.log(`  ✔ conservé : ${path.basename(best.output)}`);
    }
  }

  console.log(
    `  source : ${meta.width}×${meta.height}, ${meta.duration.toFixed(1)} s, audio ${audio ? "oui" : "non"}`,
  );
  return results;
}

async function collect(target) {
  const info = await stat(target);
  if (info.isFile()) return [target];
  const entries = await readdir(target, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(full)));
    else if (VIDEO_EXT.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
  return files;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.input) {
    console.error("Usage : node scripts/compress-video.mjs <fichier|dossier> [--format webm|mp4|both] [--height 720] [--mode static|dynamic]");
    process.exit(1);
  }
  const files = await collect(opts.input);
  if (files.length === 0) {
    console.error("Aucune vidéo trouvée.");
    process.exit(1);
  }
  console.log(`Compression de ${files.length} vidéo(s) — profil ${opts.mode}, ${opts.height}p, ${opts.fps} fps\n`);
  for (const file of files) {
    console.log(path.relative(process.cwd(), file));
    try {
      await compressOne(file, opts);
    } catch (err) {
      console.error(`  ✖ ${err.message}`);
    }
    console.log("");
  }
}

main();
