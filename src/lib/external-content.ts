import { z } from "zod";

export const externalUrlSchema = z.string().trim().max(2048).url().refine((raw) => {
  const url = new URL(raw);
  return url.protocol === "https:" && !url.username && !url.password &&
    (!url.port || url.port === "443") && url.hostname !== "localhost" &&
    !/^(127\.|10\.|192\.168\.|169\.254\.|\[)/.test(url.hostname);
});

export function externalUrl(raw: string) {
  const result = externalUrlSchema.safeParse(raw);
  return result.success ? result.data : null;
}