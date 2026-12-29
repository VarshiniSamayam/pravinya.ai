"use client";
import { useState } from "react";
import { client } from "../db";
import { Entry, useMember } from "./shared";
type Project = { id: string; title: string; goal: string };
type Member = { project_id: string; user_id: string; display_name: string };
type Item = {
  id: string;
  project_id: string;
  body: string;
  kind: string;
  done: boolean;
  author: string;
  created_at: string;
};
export function Projects({ uid }: { uid: string }) {
  const db = client()!;
  const [projects, list] = useState<Project[]>([]),
    [members, team] = useState<Member[]>([]),
    [items, board] = useState<Item[]>([]);
  const { run, bar, busy } = useMember(async () => {
    const [p, m, t] = await Promise.all([
      db
        .from("projects")
        .select("id,title,goal")
        .order("created_at", { ascending: false }),
      db.rpc("team_names"),
      db.from("project_items").select("*").order("created_at"),
    ]);
    for (const r of [p, m, t]) if (r.error) throw r.error;
    list(p.data || []);
    team(m.data || []);
    board(t.data || []);
  });
  return (
    <>
      <h1>Project Hub</h1>
      <p>
        Make something together. Signed-in learners can see your title and goal
        and join your project. Team members see your display name, tasks and
        updates.
      </p>
      {bar}
      <details>
        <summary>＋ Start a project</summary>
        <form
          className="createProject"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget,
              d = new FormData(f);
            if (
              await run(() =>
                db
                  .from("projects")
                  .insert({
                    title: String(d.get("title")).trim(),
                    goal: String(d.get("goal")).trim(),
                  }),
              )
            )
              f.reset();
          }}
        >
          <input
            required
            maxLength={80}
            name="title"
            placeholder="Project title"
            aria-label="Project title"
          />
          <textarea
            required
            maxLength={500}
            name="goal"
            placeholder="What will you make together?"
            aria-label="Project goal"
          />
          <button disabled={busy} className="primary">
            Create and join
          </button>
        </form>
      </details>
      <h2>Discover projects</h2>
      {!projects.length && !busy && (
        <p>No projects to show yet. Start one above.</p>
      )}
      {projects.map((p) => {
        const group = members.filter((m) => m.project_id === p.id),
          mine = group.some((m) => m.user_id === uid);
        const entries = items.filter((i) => i.project_id === p.id),
          tasks = entries.filter((i) => i.kind === "task");
        const add = (body: string, kind: string) =>
          run(() =>
            db.from("project_items").insert({ body, kind, project_id: p.id }),
          );
        return (
          <article key={p.id}>
            <small>{mine ? "Your team" : "Open to join"}</small>
            <h3>{p.title}</h3>
            <p>{p.goal}</p>
            {mine ? (
              <>
                <div className="hint">
                  Members · {group.map((m) => m.display_name).join(", ")}
                </div>
                <h3>
                  Tasks · {tasks.filter((t) => t.done).length}/{tasks.length}
                </h3>
                {tasks.map((t) => (
                  <label key={t.id} className="task">
                    <input
                      type="checkbox"
                      checked={t.done}
                      disabled={busy}
                      onChange={() =>
                        run(() =>
                          db
                            .from("project_items")
                            .update({ done: !t.done })
                            .eq("id", t.id)
                            .select("id")
                            .single(),
                        )
                      }
                    />
                    {t.done ? <s>{t.body}</s> : t.body}
                  </label>
                ))}
                <Entry
                  label="New task"
                  action="Add task"
                  submit={(v) => add(v, "task")}
                />
                <h3>Updates</h3>
                {entries
                  .filter((i) => i.kind === "update")
                  .reverse()
                  .map((i) => (
                    <p key={i.id}>
                      <b>
                        {group.find((m) => m.user_id === i.author)
                          ?.display_name || "Former member"}
                      </b>{" "}
                      · {new Date(i.created_at).toLocaleString()}
                      <br />
                      {i.body}
                    </p>
                  ))}
                <Entry
                  label="Share an update"
                  action="Post"
                  submit={(v) => add(v, "update")}
                />
                <button
                  onClick={() => {
                    if (
                      confirm(
                        "Leave this project? Your contributions stay with the team.",
                      )
                    )
                      run(() =>
                        db
                          .from("project_members")
                          .delete()
                          .eq("project_id", p.id)
                          .eq("user_id", uid),
                      );
                  }}
                >
                  Leave project
                </button>
              </>
            ) : (
              <button
                className="primary"
                onClick={() =>
                  run(() =>
                    db.from("project_members").insert({ project_id: p.id }),
                  )
                }
              >
                Join project
              </button>
            )}
          </article>
        );
      })}
    </>
  );
}
