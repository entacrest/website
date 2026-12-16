import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { metaTags, resolveSeo } from "./seo";

// Keeps the title, description, canonical link and share tags right as visitors move between
// pages in the app. The built HTML already has them for each page; this covers in-app navigation.

function setMeta(attr: string, key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

const SeoManager = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const seo = resolveSeo(pathname);
    document.title = seo.title;
    setCanonical(seo.canonical);
    metaTags(seo).forEach(([attr, key, content]) => setMeta(attr, key, content));
  }, [pathname]);
  return null;
};

export default SeoManager;
