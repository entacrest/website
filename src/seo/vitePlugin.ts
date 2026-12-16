import fs from "node:fs";
import path from "node:path";
import type { Plugin, ResolvedConfig } from "vite";
import { PAGES, SITE, metaTags, resolveSeo } from "./seo";

// At build time: put each page's title, description and share-preview tags into real HTML
// (dist/<route>/index.html), so search engines and WhatsApp/LinkedIn/Facebook previews see them
// without running JavaScript, and write sitemap.xml from the same page list.

const START = "<!-- seo:start -->";
const END = "<!-- seo:end -->";

const escapeAttr = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function headFor(route: string) {
  const seo = resolveSeo(route);
  const lines = [
    `<title>${escapeAttr(seo.title)}</title>`,
    `<link rel="canonical" href="${seo.canonical}" />`,
    ...metaTags(seo).map(([attr, key, content]) => `<meta ${attr}="${key}" content="${escapeAttr(content)}" />`),
  ];
  return `${START}\n    ${lines.join("\n    ")}\n    ${END}`;
}

function injectSeo(html: string, route: string) {
  const start = html.indexOf(START);
  const end = html.indexOf(END);
  if (start === -1 || end === -1) throw new Error(`index.html is missing the ${START} ... ${END} markers`);
  return html.slice(0, start) + headFor(route) + html.slice(end + END.length);
}

function sitemap(today: string) {
  const urls = Object.entries(PAGES)
    .filter(([, page]) => !page.noindex)
    .map(([route, page]) => {
      const loc = `${SITE.origin}${route === "/" ? "/" : route}`;
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${(page.priority ?? 0.5).toFixed(1)}</priority>\n  </url>`;
    });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

export default function seoPlugin(): Plugin {
  let config: ResolvedConfig;
  return {
    name: "entacrest-seo",
    configResolved(resolved) {
      config = resolved;
    },
    // Home page tags, in dev and in the built index.html.
    transformIndexHtml(html) {
      return injectSeo(html, "/");
    },
    closeBundle() {
      if (config.command !== "build") return;
      const outDir = path.resolve(config.root, config.build.outDir);
      const template = fs.readFileSync(path.join(outDir, "index.html"), "utf-8");
      for (const route of Object.keys(PAGES)) {
        if (route === "/") continue;
        const dir = path.join(outDir, route);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), injectSeo(template, route));
      }
      fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemap(new Date().toISOString().slice(0, 10)));
    },
  };
}
