/** Keep pages searchable, without offering their images to search indexes. */
export function imageIndexingDirective(pathname: string, contentType: string): string | null {
  if (
    pathname.startsWith("/api/public/media/") ||
    contentType.toLowerCase().startsWith("image/") ||
    /\.(png|jpe?g|webp|avif|gif|bmp|svg|ico)$/i.test(pathname)
  ) {
    return "noindex, noimageindex";
  }
  return contentType.toLowerCase().includes("text/html") ? "noimageindex" : null;
}