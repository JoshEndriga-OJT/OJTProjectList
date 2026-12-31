import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getProjects, type Project } from "@/lib/github";
import Header from "./components/Header";
import ProjectList from "./components/ProjectList";

export default async function Home() {
  const user = await requireUser();
  if (user.mustChangePassword) redirect("/profile");

  let projects: Project[] | null = null;
  try {
    projects = await getProjects();
  } catch (error) {
    console.error("could not load projects", error);
  }

  return (
    <>
      <Header username={user.username} />
      <main className="container">
        {projects ? (
          <ProjectList projects={projects} />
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
