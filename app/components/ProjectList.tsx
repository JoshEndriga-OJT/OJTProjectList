"use client";

import { useState } from "react";
import type { Project } from "@/lib/github";

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "Asia/Manila" });

export default function ProjectList({ projects }: { projects: Project[] }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? projects.filter((p) => `${p.name} ${p.description ?? ""} ${p.language ?? ""}`.toLowerCase().includes(needle))
    : projects;
  const live = projects.filter((p) => p.liveUrl).length;

  if (projects.length === 0) return <div className="notice">No public projects yet.</div>;

  return (
    <>
      <div className="toolbar">
        <p className="muted">{projects.length} projects · {live} live</p>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search projects"
          aria-label="Search projects"
        />
      </div>

      {shown.length === 0 ? (
        <div className="notice">No projects match “{query.trim()}”.</div>
      ) : (
        <ul className="grid">
          {shown.map((p) => (
            <li key={p.name} className="card">
              <div className="card-head">
                <h2>{p.name}</h2>
                <span className={p.liveUrl ? "badge live" : "badge"}>{p.liveUrl ? "Live" : "Not deployed"}</span>
              </div>
              {p.description && <p>{p.description}</p>}
              <p className="muted small">
                {p.language ? `${p.language} · ` : ""}Pushed {date.format(new Date(p.pushedAt))}
              </p>
              {p.liveUrl && (
                <a className="url" href={p.liveUrl} target="_blank" rel="noopener noreferrer">
                  {p.liveUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              )}
              <div className="actions">
                {p.liveUrl && (
                  <a className="button" href={p.liveUrl} target="_blank" rel="noopener noreferrer">Open site</a>
                )}
                <a className="button ghost" href={p.repoUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
