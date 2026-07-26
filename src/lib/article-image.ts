import { supabase } from "@/integrations/supabase/client";

export const ARTICLE_IMAGES_BUCKET = "article-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 Mo
export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg"];
/** ~100 ans : l'URL reste stable pour un affichage public. */
const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 100;

/** Valide le fichier choisi (png/jpg/jpeg, 5 Mo max). Renvoie un message d'erreur ou null. */
export function validateImageFile(file: File): string | null {
  const name = file.name.toLowerCase();
  const extOk = /\.(png|jpe?g)$/.test(name);
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type) || !extOk) {
    return "Format non accepté : uniquement PNG, JPG ou JPEG.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image trop lourde : 5 Mo maximum.";
  }
  return null;
}

/** Convertit systématiquement l'image en WebP côté navigateur. */
export async function convertToWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Conversion WebP impossible.");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.85),
  );
  if (!blob) throw new Error("Conversion WebP impossible.");
  return blob;
}

/** Convertit en WebP, envoie dans le bucket et renvoie l'URL lisible publiquement. */
export async function uploadArticleImage(file: File): Promise<string> {
  const webp = await convertToWebp(file);
  const path = `${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage
    .from(ARTICLE_IMAGES_BUCKET)
    .upload(path, webp, { contentType: "image/webp", upsert: false });
  if (error) throw error;

  const { data: signed, error: signErr } = await supabase.storage
    .from(ARTICLE_IMAGES_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL);
  if (signErr || !signed?.signedUrl) {
    const { data } = supabase.storage.from(ARTICLE_IMAGES_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }
  return signed.signedUrl;
}
