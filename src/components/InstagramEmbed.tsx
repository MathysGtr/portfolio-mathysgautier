import { useEffect } from "react";

export function InstagramEmbed({ url, title }: { url: string; title: string }) {
  useEffect(() => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.instagram.com/embed.js"]');
    if (!existing) {
      const s = document.createElement("script");
      s.src = "https://www.instagram.com/embed.js";
      s.async = true;
      document.body.appendChild(s);
    } else {
      // @ts-expect-error – Instagram provides this global once embed.js is loaded
      window.instgrm?.Embeds?.process?.();
    }
  }, [url]);

  const permalink = `${url}?utm_source=ig_embed&utm_campaign=loading`;

  return (
    <blockquote
      className="instagram-media"
      data-instgrm-captioned
      data-instgrm-permalink={permalink}
      data-instgrm-version="14"
      style={{
        background: "#FFF",
        border: 0,
        borderRadius: 3,
        boxShadow: "0 0 1px 0 rgba(0,0,0,0.5), 0 1px 10px 0 rgba(0,0,0,0.15)",
        margin: "1px auto",
        maxWidth: 540,
        minWidth: 280,
        padding: 0,
        width: "calc(100% - 2px)",
      }}
    >
      <div style={{ padding: 16 }}>
        <a href={permalink} target="_blank" rel="noopener noreferrer">
          {title} — voir cette publication sur Instagram
        </a>
      </div>
    </blockquote>
  );
}

export default InstagramEmbed;
