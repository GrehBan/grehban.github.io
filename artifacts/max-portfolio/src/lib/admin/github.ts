export const REPO_OWNER = "GrehBan";
export const REPO_NAME = "grehban.github.io";
export const DEFAULT_BRANCH = "master";
export const CONTENT_BASE = "artifacts/max-portfolio/src/content/blog";

const API_BASE = "https://api.github.com";

export interface GitHubFileEntry {
  name: string;
  path: string;
  sha: string;
  type: "file" | "dir";
}

export interface GitHubFileContent {
  path: string;
  sha: string;
  content: string;
}

export interface RepoVerifyResult {
  login: string;
  canPush: boolean;
  defaultBranch: string;
}

export const encodeBase64Utf8 = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
};

export const decodeBase64Utf8 = (b64: string): string => {
  const clean = b64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
};

const ghHeaders = (token: string): HeadersInit => ({
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
});

const parseError = async (res: Response): Promise<string> => {
  try {
    const data = (await res.json()) as { message?: string };
    return data.message || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
};

export async function verifyAccess(token: string): Promise<RepoVerifyResult> {
  const [userRes, repoRes] = await Promise.all([
    fetch(`${API_BASE}/user`, { headers: ghHeaders(token) }),
    fetch(`${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}`, { headers: ghHeaders(token) }),
  ]);

  if (userRes.status === 401 || repoRes.status === 401) {
    throw new Error("Неверный или просроченный токен GitHub.");
  }
  if (!userRes.ok) {
    throw new Error(`Ошибка проверки пользователя: ${await parseError(userRes)}`);
  }
  if (!repoRes.ok) {
    throw new Error(
      `Нет доступа к ${REPO_OWNER}/${REPO_NAME}: ${await parseError(repoRes)}. Проверьте, что токен выдан на этот репозиторий.`,
    );
  }

  const user = (await userRes.json()) as { login: string };
  const repo = (await repoRes.json()) as {
    default_branch?: string;
    permissions?: { push?: boolean };
  };

  return {
    login: user.login,
    canPush: Boolean(repo.permissions?.push),
    defaultBranch: repo.default_branch || DEFAULT_BRANCH,
  };
}

export async function listBlogFiles(
  token: string,
  locale: "en" | "ru",
  branch = DEFAULT_BRANCH,
): Promise<GitHubFileEntry[]> {
  const dir = locale === "ru" ? `${CONTENT_BASE}/ru` : CONTENT_BASE;
  const res = await fetch(
    `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${dir}?ref=${encodeURIComponent(branch)}`,
    { headers: ghHeaders(token) },
  );

  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`Не удалось загрузить список файлов: ${await parseError(res)}`);
  }

  const entries = (await res.json()) as GitHubFileEntry[];
  return entries
    .filter((entry) => entry.type === "file" && /\.(md|mdx)$/i.test(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getFile(
  token: string,
  path: string,
  branch = DEFAULT_BRANCH,
): Promise<GitHubFileContent> {
  const res = await fetch(
    `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${path}?ref=${encodeURIComponent(branch)}`,
    { headers: ghHeaders(token) },
  );

  if (!res.ok) {
    throw new Error(`Не удалось открыть файл ${path}: ${await parseError(res)}`);
  }

  const data = (await res.json()) as { path: string; sha: string; content: string };
  return {
    path: data.path,
    sha: data.sha,
    content: decodeBase64Utf8(data.content),
  };
}

export async function saveFile(
  token: string,
  options: {
    path: string;
    content: string;
    message: string;
    sha?: string;
    branch?: string;
  },
): Promise<{ sha: string; commitUrl: string }> {
  const body: Record<string, string> = {
    message: options.message,
    content: encodeBase64Utf8(options.content),
    branch: options.branch || DEFAULT_BRANCH,
  };
  if (options.sha) body.sha = options.sha;

  const res = await fetch(
    `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${options.path}`,
    {
      method: "PUT",
      headers: ghHeaders(token),
      body: JSON.stringify(body),
    },
  );

  if (!res.ok) {
    throw new Error(`Не удалось сохранить файл: ${await parseError(res)}`);
  }

  const data = (await res.json()) as {
    content: { sha: string };
    commit: { html_url: string };
  };

  return {
    sha: data.content.sha,
    commitUrl: data.commit.html_url,
  };
}

export async function deleteFile(
  token: string,
  options: {
    path: string;
    sha: string;
    message: string;
    branch?: string;
  },
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${options.path}`,
    {
      method: "DELETE",
      headers: ghHeaders(token),
      body: JSON.stringify({
        message: options.message,
        sha: options.sha,
        branch: options.branch || DEFAULT_BRANCH,
      }),
    },
  );

  if (!res.ok) {
    throw new Error(`Не удалось удалить файл: ${await parseError(res)}`);
  }
}

export function blogPathFor(locale: "en" | "ru", slug: string, ext: "md" | "mdx" = "md"): string {
  const cleanSlug = slug.replace(/\.(md|mdx)$/i, "");
  return locale === "ru"
    ? `${CONTENT_BASE}/ru/${cleanSlug}.${ext}`
    : `${CONTENT_BASE}/${cleanSlug}.${ext}`;
}
