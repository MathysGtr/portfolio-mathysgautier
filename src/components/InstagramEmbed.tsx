import { ExternalFrame } from "@/components/ExternalFrame";
import { externalUrl } from "@/lib/external-content";

export function InstagramEmbed({ url, title }: { url: string; title: string }) {
  const safe = externalUrl(url);
  if (!safe) return null;
  const parsed = new URL(safe);
  if (!/(^|\.)instagram\.com$/i.test(parsed.hostname) || !/^\/(p|reel|tv)\/[\w-]+\/?$/.test(parsed.pathname)) return null;
  const permalink = `https://www.instagram.com${parsed.pathname.replace(/\/+$/, "")}/`;
  return (
    <div className="w-full max-w-[540px]">
      <ExternalFrame src={`${permalink}embed/captioned/`} title={title} height={620} className="w-full border-0 bg-background" />
      <a href={permalink} target="_blank" rel="noopener noreferrer" className="mt-3 block text-xs text-ocean underline underline-offset-4">Voir cette publication sur Instagram</a>
    </div>
  );
}

export default InstagramEmbed;
