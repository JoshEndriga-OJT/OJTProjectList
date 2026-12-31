import "server-only";
import { safeUrl } from "./url";

export const OWNER = "JoshEndriga-OJT";

export type Project = {
  /** GitHub repo id: stays the same when a repo is renamed. */
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  pushedAt: string;
  repoUrl: string;
  liveUrl: string | null;
};

type Repo = {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  pushed_at: string;
  html_url: string;
  homepage: string | null;
  private: boolean;
};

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
      id: repo.id,
      name: repo.name,
      description: repo.description,
      language: repo.language,
      pushedAt: repo.pushed_at,
      repoUrl: repo.html_url,
      liveUrl: safeUrl(repo.homepage),
    }));
}
