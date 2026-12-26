<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Do not write or run tests, screenshots or check scripts (visual-check.py, text-check.py, test-*.py, bun test) unless explicitly asked. This overrides every rule below.
- Two views. « Onglets » = /onglets plus /portfolio, /projets, /dataviz, /parcours, /contact with tab/rail/dock navigation. « Scrollytelling » = /; /recit redirects to /.
- The Onglets view must NOT change. The only allowed changes on it, exhaustively: E1 Getty-style opening replacing the intro video; E2 Getty-style hover on the home scene; E3 the view selector in the navigation; E4 invisible fixes (metadata, security, cache); E5 selection of 6 articles, grid without overlap, « Sélection » label, vertical mobile opening. Any other visual or functional difference is a regression; python3 scripts/visual-check.py --check must pass after every change.
- Story code is imported only by routes/index.tsx. Six chapters: no « À la une », no portrait.
- Story CV: experiences then formations in /parcours order (lib/story-career.ts); one thread per block at every width.
- View choice lives in localStorage (mg-view) plus a nonce’d head script redirecting only "/"; never in cookies or server HTML, so CDN-cached pages stay identical for everyone.
- Page text shared with / lives in components/*Parts, HomeProfile and PortfolioCover, rendered unchanged by the original route.
- Story reads data through recitChaptersQueryOptions (lib/recit-queries.ts), never the full page queries, with the pages’ mappers (toArticle, toEntry).
- Motion: every story chapter has entrance, scroll-linked and ambient motion; scroll effects write CSS variables through the shared subscribeScroll loop, never React state per frame; reduced motion shows the final state. Story graphics: text-free, aria-hidden, seeded (never Math.random at render). Story link labels come from navItems or shared link components. Then run scripts/test-home-chapters.py and test-recit-*.py.
- Text policy: every visible string in / must be copied from the existing site, character for character (punctuation, typographic apostrophes, non-breaking spaces, italics, line breaks). Never add, reword, translate, shorten, number or caption text: no counters, legends, taglines, chapter numbers or invented labels. Never retype a string: reuse the existing component, or extract it into a shared component that the original page also renders unchanged. Omitting existing text is allowed; adding is not. Only exceptions (data-text-exempt, listed in text-check.py): the two labels of the view selector (Onglets, Scrollytelling) and its aria-label (Vue); the Venn scene labels (Sciences sociales, Mathématiques, Datajournalisme, Investigation, OSINT, Analyse de données) are allowed; the back-to-top aria-label; the DUT/BUT admissions chart of the dataviz chapter (title, subtitle, series names, values, note and credit, taken from the author’s Datawrapper chart, data in lib/admissions-data.ts). Run python3 scripts/text-check.py with the visual check.
- Render the floating podcast player through a body portal so page transforms cannot alter its fixed positioning or overlay order.
- Preserve a single child in Button's asChild mode so Radix can safely style links without receiving loading-icon siblings.
- Use one shared editorial form for Dataviz and Projets so fields, attachment parsing and validation remain identical; retain legacy project embeds for backward-compatible display.
- Apply image indexing directives through the shared response helper, root metadata, robots.txt and static asset headers so pages remain searchable while their images are excluded.
- Gate third-party previews through ExternalFrame with per-content activation; avoid page-level Instagram scripts to prevent connections before a visitor requests them.
- Decode editorial entities as text at import/save time and remove only known tracking parameters; never use raw HTML to fix excerpts.
- Cache only fingerprinted static assets immutably; public media is `private, max-age=300` (browser only, publication re-checked on every server hit); media signing and private/API responses remain no-store.
- Article media renders whole at its stored ratio (`image_width`/`image_height`, else natural size): no fixed aspect box or object-cover on article thumbnails; upload sizing, bitrate and byte budgets live in `lib/media-encode.ts`.
- Serve public media by streaming the policy-checked authenticated storage endpoint without public signed redirects; each new request must respect publication withdrawal while preserving video ranges.
- Resolve editorial previews with authenticated no-store downloads into local object URLs; revoke them on sign-out, disposal and interrupted downloads so drafts never receive reusable signed links.
- Let dynamic route imports drive automatic production chunking rather than broad vendor chunks, which can pull editor/chart dependencies into initial preloads; keep public source maps disabled.

- Use cmdk's native fuzzy scorer for search, normalizing accents and retaining field priorities and category limits to avoid a second search engine.
- Render editorial view histograms with responsive React SVG and integer scales, retaining period controls and keyboard-accessible value tooltips without a chart dependency.
- Keep the home editorial scene in HomeEditorial with a bounded visual selection, semantic theme tokens and CSS-only pointer/focus feedback (sole exception: usePointerLens on the story profile lens, passive, one CSS-variable write per frame); its compact inset opens only on activation and closes outside the scene to preserve the profile.
- Run the node:test suites with `bun test src/lib/*.test.ts`, not Vitest; retain `python3 scripts/test-home-editorial.py` for home interaction checks because inset activation, themes and scrolling require a browser.
- Render editorial rich text through RichText (allow-listed parse to React elements), never innerHTML, so stored content cannot become markup or scripts.
- Pass the per-request CSP nonce via the request context to the router's `ssr.nonce`; never rewrite the rendered HTML, which would bless injected scripts and break streaming.
- Keep the restrictive `mfa_requise_*` policies on every RLS table and storage.objects, and add them to new tables, gating writes, private reads and editorial server actions on `editorial_session_is_active()` (aal2 and live auth.sessions row) so sign-out revokes access.
