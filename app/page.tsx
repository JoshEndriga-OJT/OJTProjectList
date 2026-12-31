import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProjects, type Project } from "@/lib/github";
import { ping } from "@/lib/status";
import { getOverrides, type Overrides } from "@/lib/store";
import Header from "./components/Header";
import ProjectList, { type Card } from "./components/ProjectList";

async function toCard(project: Project, edit: Overrides[string] | undefined): Promise<Card> {
  const liveUrl = edit?.url ?? project.liveUrl;
  return {
    ...project,
    repoName: project.name,
    name: edit?.name ?? project.name,
    liveUrl,
    edited: Boolean(edit),
    status: liveUrl ? await ping(liveUrl) : "none",
  };
}

export default async function Home() {
  const user = await requireUser();
  if (user.mustChangePassword) redirect("/profile");

  let projects: Project[] | null = null;
  let overrides: Overrides | null = null;
  await Promise.all([
    getProjects().then((value) => (projects = value)).catch((error) => console.error("could not load projects", error)),
    getOverrides().then((value) => (overrides = value)).catch((error) => console.error("could not load edits", error)),
  ]);

  const cards = projects && (await Promise.all((projects as Project[]).map((p) => toCard(p, (overrides as Overrides | null)?.[p.id]))));

  return (
    <>
      <Header />
      <main className="container">
        {cards && !overrides && (
          <p className="notice error" role="alert">Saved edits couldn&apos;t be loaded, so GitHub values are shown and editing is off.</p>
        )}
        {cards ? (
          <ProjectList projects={cards} canEdit={Boolean(overrides)} />
        ) : (
          <div className="notice error" role="alert">
            Couldn&apos;t load projects from GitHub. It may be rate limiting us, so try again in a few minutes.{" "}
            <a href="/">Retry</a>
          </div>
        )}
      </main>
    </>
  );
}
