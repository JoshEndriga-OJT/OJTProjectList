import "server-only";

export const OWNER = "JoshEndriga-OJT";

export type Project = {
  name: string;
  description: string | null;
  language: string | null;
  pushedAt: string;
  repoUrl: string;
  liveUrl: string | null;
};

type Repo = {
  name: string;
  description: string | null;
  language: string | null;
  pushed_at: string;
  html_url: string;
  homepage: string | null;
  private: boolean;
};

/** Accepts only http(s) links, so a repo's Website field can't inject other schemes. */
function safeUrl(value: string | null): string | null {
  if (!value?.trim()) return null;
  const raw = value.trim();
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export async function getProjects(): Promise<Project[]> {
  const repos: Repo[] = [];
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "ojt-project-list",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  for (let page = 1; page <= 5; page++) {
    const res = await fetch(
      `https://api.github.com/users/${OWNER}/repos?per_page=100&page=${page}`,
      { headers, next: { revalidate: 300 } },
    );
    if (!res.ok) {
      throw new Error(`GitHub responded ${res.status} (remaining: ${res.headers.get("x-ratelimit-remaining")})`);
    }
    const batch = (await res.json()) as Repo[];
    repos.push(...batch);
    if (batch.length < 100) break;
  }

  return repos
    .filter((repo) => !repo.private) // a token must never expose private repos
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at))
    .map((repo) => ({
      name: repo.name,
      description: repo.description,
      language: repo.language,
      pushedAt: repo.pushed_at,
      repoUrl: repo.html_url,
      liveUrl: safeUrl(repo.homepage),
    }));
}
