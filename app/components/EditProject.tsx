"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveProject, type FormState } from "../actions";
import type { Card } from "./ProjectList";
import { EditIcon } from "./icons";

export default function EditProject({ project }: { project: Card }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button ghost icon" onClick={() => setOpen(true)} aria-label={`Edit ${project.name}`} title="Edit">
        <EditIcon />
      </button>
      {/* Mounted only while open, so each visit starts with fresh values and no old errors. */}
      {open && <EditDialog project={project} close={() => setOpen(false)} />}
    </>
  );
}

function EditDialog({ project, close }: { project: Card; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(async (previous: FormState, form: FormData) => {
    const result = await saveProject(previous, form);
    if (result.success) close();
    return { ...result, name: String(form.get("name")), url: String(form.get("url")) };
  }, {} as FormState & { name?: string; url?: string });

  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} onClose={close} aria-labelledby={`edit-${project.id}`}>
      <form action={action} className="panel">
        <h2 id={`edit-${project.id}`}>Edit {project.repoName}</h2>
        <input type="hidden" name="id" value={project.id} />
        <label>
          Name
          <input name="name" defaultValue={state.name ?? project.name} maxLength={60} placeholder={project.repoName} />
        </label>
        <label>
          Vercel URL
          <input name="url" inputMode="url" autoCapitalize="none" defaultValue={state.url ?? project.liveUrl ?? ""} maxLength={300} placeholder="https://your-app.vercel.app" />
        </label>
        <p className="muted small">Leave a field empty to use the GitHub value. Changes only affect this site.</p>
        {state.error && <p className="notice error" role="alert">{state.error}</p>}
        <div className="dialog-actions">
          <button className="button" name="intent" value="save" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
          <button type="button" className="button ghost" onClick={close}>Cancel</button>
          {project.edited && (
            <button className="button ghost reset" name="intent" value="reset" disabled={pending}>Reset to GitHub</button>
          )}
        </div>
      </form>
    </dialog>
  );
}
