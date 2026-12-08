/** Local previews cannot be reused as bearer links to private storage. */
export class EditorialMediaPreviews {
  private generation = 0;
  private urls = new Set<string>();

  constructor(
    private createUrl: (blob: Blob) => string = URL.createObjectURL,
    private revokeUrl: (url: string) => void = URL.revokeObjectURL,
  ) {}

  async resolve(load: () => Promise<Blob>): Promise<string> {
    const generation = this.generation;
    const blob = await load();
    if (generation !== this.generation) throw new Error("Session terminée.");
    const url = this.createUrl(blob);
    this.urls.add(url);
    return url;
  }

  release(url: string): void {
    if (this.urls.delete(url)) this.revokeUrl(url);
  }

  clear(): void {
    this.generation++;
    for (const url of this.urls) this.revokeUrl(url);
    this.urls.clear();
  }
}