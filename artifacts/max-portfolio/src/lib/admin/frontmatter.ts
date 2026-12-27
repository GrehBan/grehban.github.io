export interface BlogFrontmatter {
  title: string;
  description: string;
  pubDate: string;
  updatedDate?: string;
  tags: string[];
  draft: boolean;
  locale: "en" | "ru";
}

export interface ParsedPost {
  frontmatter: BlogFrontmatter;
  body: string;
}

export const todayIso = (): string => new Date().toISOString().slice(0, 10);

export const normalizeSlug = (raw: string): string =>
  raw
    .trim()
    .toLowerCase()
    .replace(/\.(md|mdx)$/i, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const unquote = (value: string): string => {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    try {
      if (trimmed.startsWith('"')) return JSON.parse(trimmed) as string;
      return trimmed.slice(1, -1).replace(/''/g, "'");
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
};

const parseArray = (raw: string): string[] => {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("[") || !trimmed.endsWith("]")) {
    return trimmed ? trimmed.split(",").map((s) => unquote(s)).filter(Boolean) : [];
  }
  const inner = trimmed.slice(1, -1).trim();
  if (!inner) return [];
  const items: string[] = [];
  let current = "";
  let quote: string | null = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      if (ch === "\\" && i + 1 < inner.length) {
        current += ch + inner[i + 1];
        i++;
      } else if (ch === quote) {
        current += ch;
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === ",") {
      if (current.trim()) items.push(unquote(current));
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) items.push(unquote(current));
  return items;
};

export function parseMarkdownPost(raw: string, fallbackLocale: "en" | "ru" = "en"): ParsedPost {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const fm: BlogFrontmatter = {
    title: "",
    description: "",
    pubDate: todayIso(),
    tags: [],
    draft: false,
    locale: fallbackLocale,
  };

  if (!match) {
    return { frontmatter: fm, body: raw };
  }

  const [, header, body] = match;
  for (const line of header.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    if (!val && key !== "tags") continue;

    switch (key) {
      case "title":
        fm.title = unquote(val);
        break;
      case "description":
        fm.description = unquote(val);
        break;
      case "pubDate":
        fm.pubDate = unquote(val).slice(0, 10);
        break;
      case "updatedDate":
        fm.updatedDate = unquote(val).slice(0, 10);
        break;
      case "tags":
        fm.tags = parseArray(val);
        break;
      case "draft":
        fm.draft = val.toLowerCase() === "true";
        break;
      case "locale":
        fm.locale = val === "ru" || unquote(val) === "ru" ? "ru" : "en";
        break;
    }
  }

  return { frontmatter: fm, body: body.replace(/^\r?\n/, "") };
}

export function serializeMarkdownPost(fm: BlogFrontmatter, body: string): string {
  const lines: string[] = [
    "---",
    `title: ${JSON.stringify(fm.title.trim())}`,
    `description: ${JSON.stringify(fm.description.trim())}`,
    `pubDate: ${fm.pubDate.trim()}`,
  ];

  if (fm.updatedDate?.trim()) {
    lines.push(`updatedDate: ${fm.updatedDate.trim()}`);
  }

  lines.push(`tags: [${fm.tags.map((t) => JSON.stringify(t.trim())).filter((t) => t !== '""').join(", ")}]`);
  lines.push(`draft: ${fm.draft ? "true" : "false"}`);
  lines.push(`locale: ${fm.locale}`);
  lines.push("---", "");

  return `${lines.join("\n")}${body.trimEnd()}\n`;
}

export function validatePost(slug: string, fm: BlogFrontmatter): string | null {
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return "Slug должен быть в kebab-case (латиница, цифры и дефисы, например: my-first-post).";
  }
  if (!fm.title.trim()) return "Укажите заголовок (title).";
  if (!fm.description.trim()) return "Укажите короткое описание (description).";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.pubDate)) {
    return "pubDate должен быть в формате ГГГГ-ММ-ДД.";
  }
  if (fm.updatedDate && !/^\d{4}-\d{2}-\d{2}$/.test(fm.updatedDate)) {
    return "updatedDate должен быть в формате ГГГГ-ММ-ДД.";
  }
  return null;
}
