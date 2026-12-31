"use client";

import { useState } from "react";
import type { Project } from "@/lib/github";
import type { Status } from "@/lib/status";
import EditProject from "./EditProject";
import { ExternalIcon, GitHubIcon } from "./icons";

export type Card = Project & { repoName: string; edited: boolean; status: Status | "none" };

const BADGES = { live: "Live", protected: "Login required", down: "Not responding", none: "Not deployed" };

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "Asia/Manila" });

export default function ProjectList({ projects, canEdit }: { projects: Card[]; canEdit: boolean }) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? projects.filter((p) => `${p.name} ${p.repoName} ${p.description ?? ""} ${p.language ?? ""}`.toLowerCase().includes(needle))
    : projects;
  const live = projects.filter((p) => p.status === "live").length;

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
            <li key={p.id} className="card">
              <div className="card-head">
                <h2>{p.name}</h2>
                <span className={`badge ${p.status}`}>{BADGES[p.status]}</span>
              </div>
              {p.description && <p>{p.description}</p>}
              <p className="muted small">
                {p.language ? `${p.language} · ` : ""}Pushed {date.format(new Date(p.pushedAt))}{p.edited ? " · Edited" : ""}
              </p>
              {p.liveUrl && (
                <a className="url" href={p.liveUrl} target="_blank" rel="noopener noreferrer">
                  {p.liveUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>
              )}
              <div className="actions">
                {p.liveUrl && (
                  <a className="button icon" href={p.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.name} site`} title="Open site">
                    <ExternalIcon />
                  </a>
                )}
                <a className="button ghost icon" href={p.repoUrl} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on GitHub`} title="GitHub">
                  <GitHubIcon />
                </a>
                {canEdit && <EditProject project={p} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
