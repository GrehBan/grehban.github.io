import DOMPurify from "dompurify";
import { marked } from "marked";
import {
  blogPathFor,
  deleteFile,
  getFile,
  listBlogFiles,
  REPO_NAME,
  REPO_OWNER,
  saveFile,
  verifyAccess,
  type GitHubFileEntry,
} from "../lib/admin/github";
import {
  normalizeSlug,
  parseMarkdownPost,
  serializeMarkdownPost,
  todayIso,
  validatePost,
  type BlogFrontmatter,
} from "../lib/admin/frontmatter";
import { highlightCodeBlocks } from "../lib/admin/highlight";

const TOKEN_SESSION_KEY = "max-admin-gh-token-session";
const TOKEN_LOCAL_KEY = "max-admin-gh-token-local";
const DRAFTS_KEY = "max-admin-local-drafts";

type TabMode = "en" | "ru" | "local";

interface LocalDraft {
  id: string;
  slug: string;
  ext: "md" | "mdx";
  frontmatter: BlogFrontmatter;
  body: string;
  remotePath?: string;
  remoteSha?: string;
  savedAt: string;
}

marked.setOptions({ gfm: true, breaks: false });

const state = {
  token: "",
  login: "",
  branch: "master",
  activeTab: "ru" as TabMode,
  remoteFiles: [] as GitHubFileEntry[],
  editing: {
    localId: null as string | null,
    remotePath: null as string | null,
    remoteSha: null as string | null,
    ext: "md" as "md" | "mdx",
  },
};

const qs = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
};

// DOM references
const loginView = qs("#admin-login-view");
const appView = qs("#admin-app-view");
const loginForm = qs<HTMLFormElement>("#admin-login-form");
const tokenInput = qs<HTMLInputElement>("#admin-token-input");
const rememberCheckbox = qs<HTMLInputElement>("#admin-remember");
const loginError = qs("#admin-login-error");
const loginSubmit = qs<HTMLButtonElement>("#admin-login-submit");

const userBadge = qs("#admin-user-badge");
const logoutBtn = qs<HTMLButtonElement>("#admin-logout");
const refreshBtn = qs<HTMLButtonElement>("#admin-refresh");
const newPostBtn = qs<HTMLButtonElement>("#admin-new-post");
const tabButtons = document.querySelectorAll<HTMLButtonElement>("[data-tab]");
const fileListEl = qs("#admin-file-list");
const statusBar = qs("#admin-status");

const fSlug = qs<HTMLInputElement>("#f-slug");
const fLocale = qs<HTMLSelectElement>("#f-locale");
const fExt = qs<HTMLSelectElement>("#f-ext");
const fTitle = qs<HTMLInputElement>("#f-title");
const fDesc = qs<HTMLInputElement>("#f-desc");
const fPubDate = qs<HTMLInputElement>("#f-pubdate");
const fUpdatedDate = qs<HTMLInputElement>("#f-updateddate");
const fTags = qs<HTMLInputElement>("#f-tags");
const fDraft = qs<HTMLInputElement>("#f-draft");
const fBody = qs<HTMLTextAreaElement>("#f-body");
const previewEl = qs("#admin-preview");
const pathLabel = qs("#admin-current-path");

const saveLocalBtn = qs<HTMLButtonElement>("#btn-save-local");
const publishBtn = qs<HTMLButtonElement>("#btn-publish");
const deleteBtn = qs<HTMLButtonElement>("#btn-delete");
const viewSplitButtons = document.querySelectorAll<HTMLButtonElement>("[data-view-mode]");
const editorPane = qs("#editor-pane");
const previewPane = qs("#preview-pane");

const getSavedToken = (): string =>
  sessionStorage.getItem(TOKEN_SESSION_KEY) || localStorage.getItem(TOKEN_LOCAL_KEY) || "";

const storeToken = (token: string, remember: boolean) => {
  sessionStorage.removeItem(TOKEN_SESSION_KEY);
  localStorage.removeItem(TOKEN_LOCAL_KEY);
  if (remember) localStorage.setItem(TOKEN_LOCAL_KEY, token);
  else sessionStorage.setItem(TOKEN_SESSION_KEY, token);
};

const clearToken = () => {
  sessionStorage.removeItem(TOKEN_SESSION_KEY);
  localStorage.removeItem(TOKEN_LOCAL_KEY);
};

const loadLocalDrafts = (): LocalDraft[] => {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    return raw ? (JSON.parse(raw) as LocalDraft[]) : [];
  } catch {
    return [];
  }
};

const saveLocalDrafts = (drafts: LocalDraft[]) => {
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
};

const setStatus = (
  message: string,
  kind: "idle" | "info" | "ok" | "err" = "info",
  linkUrl?: string,
) => {
  statusBar.innerHTML = "";
  const span = document.createElement("span");
  span.textContent = message;
  statusBar.appendChild(span);
  if (linkUrl) {
    const a = document.createElement("a");
    a.href = linkUrl;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.textContent = "Открыть коммит ↗";
    a.className = "ml-3 underline decoration-accent underline-offset-4 hover:text-accent";
    statusBar.appendChild(a);
  }
  statusBar.dataset.kind = kind;
};

const readForm = (): { slug: string; ext: "md" | "mdx"; fm: BlogFrontmatter; body: string } => {
  const slug = normalizeSlug(fSlug.value);
  const locale = fLocale.value === "ru" ? "ru" : "en";
  const ext = fExt.value === "mdx" ? "mdx" : "md";
  const tags = fTags.value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    slug,
    ext,
    fm: {
      title: fTitle.value.trim(),
      description: fDesc.value.trim(),
      pubDate: fPubDate.value.trim() || todayIso(),
      updatedDate: fUpdatedDate.value.trim() || undefined,
      tags,
      draft: fDraft.checked,
      locale,
    },
    body: fBody.value,
  };
};

const updatePathLabel = () => {
  const { slug, ext, fm } = readForm();
  if (state.editing.remotePath) {
    pathLabel.textContent = state.editing.remotePath;
  } else if (slug) {
    pathLabel.textContent = `${blogPathFor(fm.locale, slug, ext)} (новый)`;
  } else {
    pathLabel.textContent = "новый пост (локальный)";
  }
  deleteBtn.hidden = !state.editing.remotePath && !state.editing.localId;
};

let previewVersion = 0;

const renderPreview = () => {
  const version = ++previewVersion;
  const html = marked.parse(fBody.value || "") as string;
  previewEl.innerHTML = DOMPurify.sanitize(html);
  void highlightCodeBlocks(previewEl, () => version !== previewVersion).catch(() => {
    // Keep plain sanitized code block if Shiki fails to load
  });
};

const populateForm = (opts: {
  slug: string;
  ext: "md" | "mdx";
  fm: BlogFrontmatter;
  body: string;
  localId: string | null;
  remotePath: string | null;
  remoteSha: string | null;
}) => {
  fSlug.value = opts.slug;
  fLocale.value = opts.fm.locale;
  fExt.value = opts.ext;
  fTitle.value = opts.fm.title;
  fDesc.value = opts.fm.description;
  fPubDate.value = opts.fm.pubDate;
  fUpdatedDate.value = opts.fm.updatedDate || "";
  fTags.value = opts.fm.tags.join(", ");
  fDraft.checked = opts.fm.draft;
  fBody.value = opts.body;

  state.editing = {
    localId: opts.localId,
    remotePath: opts.remotePath,
    remoteSha: opts.remoteSha,
    ext: opts.ext,
  };

  updatePathLabel();
  renderPreview();
  renderFileList();
};

const startNewPost = (locale?: "en" | "ru") => {
  const targetLocale = locale ?? (state.activeTab === "en" ? "en" : "ru");
  populateForm({
    slug: "",
    ext: "md",
    fm: {
      title: "",
      description: "",
      pubDate: todayIso(),
      tags: ["Python"],
      draft: false,
      locale: targetLocale,
    },
    body: "## Вступление\n\nНапишите текст статьи в Markdown.\n",
    localId: null,
    remotePath: null,
    remoteSha: null,
  });
  setStatus("Новый черновик. Сохраняй локально или публикуй в GitHub.", "idle");
  fTitle.focus();
};

const renderFileList = () => {
  fileListEl.innerHTML = "";
  const drafts = loadLocalDrafts();

  if (state.activeTab === "local") {
    if (!drafts.length) {
      const p = document.createElement("p");
      p.className = "px-3 py-6 text-center font-mono text-xs text-ink-muted";
      p.textContent = "Локальных черновиков пока нет.";
      fileListEl.appendChild(p);
      return;
    }

    for (const draft of drafts) {
      const btn = document.createElement("button");
      const active = state.editing.localId === draft.id;
      btn.type = "button";
      btn.className = `w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
        active
          ? "border-accent bg-accent-wash"
          : "border-transparent hover:border-line-strong hover:bg-surface-raised"
      }`;
      const title = document.createElement("div");
      title.className = "truncate font-display text-sm font-semibold text-ink";
      title.textContent = draft.frontmatter.title || draft.slug || "(без названия)";
      const meta = document.createElement("div");
      meta.className = "mt-1 flex items-center gap-2 font-mono text-[10px] text-ink-muted";
      meta.textContent = `${draft.frontmatter.locale.toUpperCase()} · приватный черновик`;
      btn.append(title, meta);
      btn.addEventListener("click", () => {
        populateForm({
          slug: draft.slug,
          ext: draft.ext,
          fm: draft.frontmatter,
          body: draft.body,
          localId: draft.id,
          remotePath: draft.remotePath ?? null,
          remoteSha: draft.remoteSha ?? null,
        });
        setStatus("Открыт локальный черновик (хранится только в этом браузере).", "info");
      });
      fileListEl.appendChild(btn);
    }
    return;
  }

  if (!state.remoteFiles.length) {
    const p = document.createElement("p");
    p.className = "px-3 py-6 text-center font-mono text-xs text-ink-muted";
    p.textContent = "В этой папке пока нет статей.";
    fileListEl.appendChild(p);
    return;
  }

  for (const file of state.remoteFiles) {
    const btn = document.createElement("button");
    const active = state.editing.remotePath === file.path;
    btn.type = "button";
    btn.className = `w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
      active
        ? "border-accent bg-accent-wash"
        : "border-transparent hover:border-line-strong hover:bg-surface-raised"
    }`;
    const name = document.createElement("div");
    name.className = "truncate font-mono text-xs font-medium text-ink";
    name.textContent = file.name;
    const meta = document.createElement("div");
    meta.className = "mt-1 font-mono text-[10px] text-ink-muted";
    meta.textContent = file.path;
    btn.append(name, meta);
    btn.addEventListener("click", async () => {
      try {
        setStatus(`Загружаю ${file.name}…`, "info");
        const loaded = await getFile(state.token, file.path, state.branch);
        const locale = state.activeTab === "ru" ? "ru" : "en";
        const parsed = parseMarkdownPost(loaded.content, locale);
        const ext = file.name.endsWith(".mdx") ? "mdx" : "md";
        const slug = file.name.replace(/\.(md|mdx)$/i, "");
        populateForm({
          slug,
          ext,
          fm: parsed.frontmatter,
          body: parsed.body,
          localId: null,
          remotePath: loaded.path,
          remoteSha: loaded.sha,
        });
        setStatus(`Открыт ${file.name}`, "ok");
      } catch (err) {
        setStatus(err instanceof Error ? err.message : String(err), "err");
      }
    });
    fileListEl.appendChild(btn);
  }
};

const loadTab = async (tab: TabMode) => {
  state.activeTab = tab;
  tabButtons.forEach((btn) => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle("border-accent", isActive);
    btn.classList.toggle("text-ink", isActive);
    btn.classList.toggle("bg-accent-wash", isActive);
    btn.classList.toggle("border-line", !isActive);
    btn.classList.toggle("text-ink-muted", !isActive);
  });

  if (tab === "local") {
    renderFileList();
    return;
  }

  try {
    setStatus(`Загружаю ${tab.toUpperCase()} статьи из GitHub…`, "info");
    state.remoteFiles = await listBlogFiles(state.token, tab, state.branch);
    renderFileList();
    setStatus(`Готово: ${state.remoteFiles.length} файлов (${tab.toUpperCase()}).`, "idle");
  } catch (err) {
    setStatus(err instanceof Error ? err.message : String(err), "err");
  }
};

const enterApp = async (token: string) => {
  const result = await verifyAccess(token);
  if (!result.canPush) {
    throw new Error(
      `Токен принадлежит @${result.login}, но без права записи (Contents: Read & write) в ${REPO_OWNER}/${REPO_NAME}.`,
    );
  }
  state.token = token;
  state.login = result.login;
  state.branch = result.defaultBranch;

  userBadge.textContent = `@${result.login}`;
  loginView.hidden = true;
  appView.hidden = false;

  await loadTab("ru");
  startNewPost("ru");
};

// Login submit
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.hidden = true;
  const token = tokenInput.value.trim();
  if (!token) {
    loginError.textContent = "Вставьте Fine-grained PAT.";
    loginError.hidden = false;
    return;
  }
  loginSubmit.disabled = true;
  loginSubmit.textContent = "Проверяю доступ…";
  try {
    await enterApp(token);
    storeToken(token, rememberCheckbox.checked);
    tokenInput.value = "";
  } catch (err) {
    loginError.textContent = err instanceof Error ? err.message : String(err);
    loginError.hidden = false;
  } finally {
    loginSubmit.disabled = false;
    loginSubmit.textContent = "Войти в редактор";
  }
});

// Logout
logoutBtn.addEventListener("click", () => {
  clearToken();
  state.token = "";
  state.remoteFiles = [];
  appView.hidden = true;
  loginView.hidden = false;
  loginError.hidden = true;
});

// Tabs & actions
tabButtons.forEach((btn) =>
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab as TabMode;
    void loadTab(tab);
  }),
);

refreshBtn.addEventListener("click", () => void loadTab(state.activeTab));
newPostBtn.addEventListener("click", () => startNewPost());

// Live form bindings
[fSlug, fLocale, fExt].forEach((el) => el.addEventListener("input", updatePathLabel));
fBody.addEventListener("input", renderPreview);

// Tab indentation inside textarea
fBody.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const start = fBody.selectionStart;
    const end = fBody.selectionEnd;
    fBody.value = `${fBody.value.slice(0, start)}  ${fBody.value.slice(end)}`;
    fBody.selectionStart = fBody.selectionEnd = start + 2;
    renderPreview();
  }
});

// Save private local draft (never touches GitHub!)
saveLocalBtn.addEventListener("click", () => {
  const { slug, ext, fm, body } = readForm();
  const drafts = loadLocalDrafts();
  const id = state.editing.localId || crypto.randomUUID();
  const entry: LocalDraft = {
    id,
    slug,
    ext,
    frontmatter: fm,
    body,
    remotePath: state.editing.remotePath ?? undefined,
    remoteSha: state.editing.remoteSha ?? undefined,
    savedAt: new Date().toISOString(),
  };

  const existingIdx = drafts.findIndex((d) => d.id === id);
  if (existingIdx >= 0) drafts[existingIdx] = entry;
  else drafts.unshift(entry);
  saveLocalDrafts(drafts);

  state.editing.localId = id;
  updatePathLabel();
  if (state.activeTab === "local") renderFileList();
  setStatus("Черновик сохранён локально в браузере (приватно, вне GitHub).", "ok");
});

// Publish commit to GitHub
publishBtn.addEventListener("click", async () => {
  const { slug, ext, fm, body } = readForm();
  fSlug.value = slug;
  const errMsg = validatePost(slug, fm);
  if (errMsg) {
    setStatus(errMsg, "err");
    return;
  }

  const targetPath = state.editing.remotePath || blogPathFor(fm.locale, slug, ext);
  const content = serializeMarkdownPost(fm, body);
  const isUpdate = Boolean(state.editing.remotePath && state.editing.remoteSha);
  const commitMsg = isUpdate
    ? `content(blog): update ${fm.locale}/${slug}`
    : `content(blog): add ${fm.locale}/${slug}`;

  publishBtn.disabled = true;
  try {
    setStatus("Отправляю коммит в GitHub…", "info");
    const result = await saveFile(state.token, {
      path: targetPath,
      content,
      message: commitMsg,
      sha: isUpdate ? (state.editing.remoteSha ?? undefined) : undefined,
      branch: state.branch,
    });

    // Clear matching local draft if published from local drafts
    if (state.editing.localId) {
      const remaining = loadLocalDrafts().filter((d) => d.id !== state.editing.localId);
      saveLocalDrafts(remaining);
      state.editing.localId = null;
    }

    state.editing.remotePath = targetPath;
    state.editing.remoteSha = result.sha;
    updatePathLabel();
    await loadTab(fm.locale);
    setStatus("Опубликовано! GitHub Actions пересоберёт сайт за ~30–40 сек.", "ok", result.commitUrl);
  } catch (err) {
    setStatus(err instanceof Error ? err.message : String(err), "err");
  } finally {
    publishBtn.disabled = false;
  }
});

// Delete local draft or remote file
deleteBtn.addEventListener("click", async () => {
  if (state.editing.localId && !state.editing.remotePath) {
    const remaining = loadLocalDrafts().filter((d) => d.id !== state.editing.localId);
    saveLocalDrafts(remaining);
    startNewPost();
    if (state.activeTab === "local") renderFileList();
    setStatus("Локальный черновик удалён.", "ok");
    return;
  }

  if (state.editing.remotePath && state.editing.remoteSha) {
    const confirmed = window.confirm(
      `Удалить ${state.editing.remotePath} из ветки ${state.branch}? Это создаст коммит удаления.`,
    );
    if (!confirmed) return;

    deleteBtn.disabled = true;
    try {
      await deleteFile(state.token, {
        path: state.editing.remotePath,
        sha: state.editing.remoteSha,
        message: `content(blog): delete ${state.editing.remotePath.split("/").pop()}`,
        branch: state.branch,
      });
      if (state.editing.localId) {
        saveLocalDrafts(loadLocalDrafts().filter((d) => d.id !== state.editing.localId));
      }
      const tab = state.activeTab;
      startNewPost();
      await loadTab(tab);
      setStatus("Файл удалён из репозитория.", "ok");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err), "err");
    } finally {
      deleteBtn.disabled = false;
    }
  }
});

// Responsive editor/preview switch
viewSplitButtons.forEach((btn) =>
  btn.addEventListener("click", () => {
    const mode = btn.dataset.viewMode;
    viewSplitButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("text-ink", active);
      b.classList.toggle("border-accent", active);
      b.classList.toggle("text-ink-muted", !active);
      b.classList.toggle("border-line", !active);
    });
    if (mode === "edit") {
      editorPane.classList.remove("hidden");
      editorPane.classList.add("lg:col-span-2");
      previewPane.classList.add("hidden");
      previewPane.classList.remove("lg:col-span-2");
    } else if (mode === "preview") {
      editorPane.classList.add("hidden");
      editorPane.classList.remove("lg:col-span-2");
      previewPane.classList.remove("hidden");
      previewPane.classList.add("lg:col-span-2");
      renderPreview();
    } else {
      editorPane.classList.remove("hidden", "lg:col-span-2");
      previewPane.classList.remove("hidden", "lg:col-span-2");
      renderPreview();
    }
  }),
);

// Auto-login if token exists in storage
const existingToken = getSavedToken();
if (existingToken) {
  enterApp(existingToken).catch(() => {
    clearToken();
    loginView.hidden = false;
    appView.hidden = true;
  });
}
