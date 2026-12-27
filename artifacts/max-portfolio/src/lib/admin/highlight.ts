import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

const LANG_ALIASES: Record<string, string> = {
  py: "python",
  python3: "python",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  yml: "yaml",
  ts: "typescript",
  js: "javascript",
  md: "markdown",
  docker: "dockerfile",
  conf: "ini",
  nginx: "ini",
};

const LOADED_LANGS = [
  () => import("shiki/langs/python"),
  () => import("shiki/langs/bash"),
  () => import("shiki/langs/json"),
  () => import("shiki/langs/yaml"),
  () => import("shiki/langs/toml"),
  () => import("shiki/langs/sql"),
  () => import("shiki/langs/typescript"),
  () => import("shiki/langs/javascript"),
  () => import("shiki/langs/html"),
  () => import("shiki/langs/css"),
  () => import("shiki/langs/markdown"),
  () => import("shiki/langs/diff"),
  () => import("shiki/langs/dockerfile"),
  () => import("shiki/langs/xml"),
  () => import("shiki/langs/ini"),
];

let highlighterPromise: Promise<HighlighterCore> | null = null;

export const getHighlighter = (): Promise<HighlighterCore> => {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [import("shiki/themes/vesper")],
      langs: LOADED_LANGS,
      engine: createJavaScriptRegexEngine({ forgiving: true }),
    });
  }
  return highlighterPromise;
};

export async function highlightCodeBlocks(
  container: HTMLElement,
  isStale: () => boolean = () => false,
): Promise<void> {
  const codeNodes = container.querySelectorAll<HTMLElement>("pre > code");
  if (!codeNodes.length) return;

  const highlighter = await getHighlighter();
  if (isStale()) return;

  const available = new Set(highlighter.getLoadedLanguages());

  for (const codeEl of codeNodes) {
    if (isStale()) return;
    const preEl = codeEl.parentElement;
    if (!preEl || !container.contains(preEl)) continue;

    const langClass = Array.from(codeEl.classList).find((c) => c.startsWith("language-"));
    const rawLang = langClass ? langClass.slice("language-".length).toLowerCase() : "text";
    const resolved = LANG_ALIASES[rawLang] || rawLang;
    const lang = available.has(resolved) ? resolved : "text";
    const source = codeEl.textContent ?? "";

    const html = highlighter.codeToHtml(source, {
      lang,
      theme: "vesper",
    });

    const wrapper = document.createElement("div");
    wrapper.innerHTML = html;
    const nextPre = wrapper.firstElementChild;
    if (nextPre) {
      nextPre.classList.add("astro-code");
      preEl.replaceWith(nextPre);
    }
  }
}
