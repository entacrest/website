import config from "./pages.json";

// One source of truth for page titles, descriptions and share previews. Used by the build
// (src/seo/vitePlugin.ts writes them into each page's HTML for search engines and link previews)
// and in the browser (SeoManager keeps them right as visitors move between pages).

type PageSeo = { title: string; description: string; priority?: number; noindex?: boolean };

export const SITE = config.site;
export const PAGES = config.pages as Record<string, PageSeo>;

export type ResolvedSeo = {
  title: string;
  description: string;
  canonical: string;
  image: string;
  imageAlt: string;
  noindex: boolean;
};

const NOT_FOUND: PageSeo = { title: "Page not found | Entacrest", description: PAGES["/"].description, noindex: true };

export function resolveSeo(pathname: string): ResolvedSeo {
  const path = pathname !== "/" ? pathname.replace(/\/+$/, "") : "/";
  // Blog posts share the blog's details until they set their own title.
  const page = PAGES[path] ?? (path.startsWith("/blog/") ? PAGES["/blog"] : NOT_FOUND);
  return {
    title: page.title,
    description: page.description,
    canonical: `${SITE.origin}${path === "/" ? "/" : path}`,
    image: `${SITE.origin}${SITE.image}`,
    imageAlt: SITE.imageAlt,
    noindex: Boolean(page.noindex),
  };
}

// The head tags every page gets, as [attribute name, attribute value, content] for <meta> tags.
export function metaTags(seo: ResolvedSeo): Array<[string, string, string]> {
  return [
    ["name", "description", seo.description],
    ["name", "robots", seo.noindex ? "noindex, nofollow" : "index, follow"],
    ["property", "og:type", "website"],
    ["property", "og:site_name", SITE.name],
    ["property", "og:locale", "en_NG"],
    ["property", "og:title", seo.title],
    ["property", "og:description", seo.description],
    ["property", "og:url", seo.canonical],
    ["property", "og:image", seo.image],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    ["property", "og:image:alt", seo.imageAlt],
    ["name", "twitter:card", "summary_large_image"],
    ["name", "twitter:site", "@entacrest"],
    ["name", "twitter:title", seo.title],
    ["name", "twitter:description", seo.description],
    ["name", "twitter:image", seo.image],
  ];
}
