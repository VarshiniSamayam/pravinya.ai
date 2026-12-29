"use client";
import { client } from "../db";
import { useEffect, useState } from "react";
import { useMember, Entry } from "./shared";
type Match = {
  peer: string;
  display_name: string;
  language: string;
  offer: string;
  wanted: string;
};
type Exchange = {
  id: string;
  sender: string;
  recipient: string;
  sender_name: string;
  recipient_name: string;
  offer: string;
  wanted: string;
  status: string;
  session_at: string | null;
};
type Message = {
  id: string;
  exchange_id: string;
  author: string;
  body: string;
  created_at: string;
};
export function Swap({ uid }: { uid: string }) {
  const db = client()!;
  const [listed, opt] = useState(false),
    [matches, show] = useState<Match[]>([]),
    [pairs, update] = useState<Exchange[]>([]),
    [chat, messages] = useState<Message[]>([]);
  async function load() {
    const [mine, m, e, c] = await Promise.all([
      db.from("swap_opt_in").select("user_id").eq("user_id", uid),
      db.rpc("swap_matches"),
      db
        .from("exchanges")
        .select("*")
        .order("created_at", { ascending: false }),
      db
        .from("swap_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    for (const r of [mine, m, e, c]) if (r.error) throw r.error;
    opt(!!mine.data?.length);
    show(m.data);
    update(e.data || []);
    messages(c.data?.reverse() || []);
  }
  const { run, bar } = useMember(load);
  return (
    <>
      <h1>Skill Swap</h1>
      <p>
        Trade a lesson for a lesson. Add comma-separated skills in{" "}
        <a href="/account">your profile</a>. Matches see your display name,
        language and shared skills. Leave contact details out.
      </p>
      {bar}
      <button
        className="primary"
        onClick={() =>
          run(() =>
            listed
              ? db.from("swap_opt_in").delete().eq("user_id", uid)
              : db.from("swap_opt_in").insert({ user_id: uid }),
          )
        }
      >
        {listed ? "Stop matching" : "Join matching"}
      </button>
      {listed && (
        <>
          <h2>Reciprocal matches</h2>
          {!matches.length && (
            <p>No new two-way matches yet. Check back as more learners join.</p>
          )}
          {matches.map((m) => (
            <article key={m.peer}>
              <small>{m.language}</small>
              <h3>{m.display_name}</h3>
              <p>
                You teach {m.offer}. They teach {m.wanted}.
              </p>
              <button
                className="primary"
                onClick={() =>
                  run(() => db.rpc("request_swap", { target: m.peer }))
                }
              >
                Request exchange
              </button>
            </article>
          ))}
        </>
      )}
      {pairs.length > 0 && <h2>My exchanges</h2>}
      {pairs.map((e) => {
        const mine = uid === e.sender;
        const change = (action: string, starts?: string) =>
          run(() => db.rpc("change_swap", { exchange: e.id, action, starts }));
        return (
          <article key={e.id}>
            <small>{e.status}</small>
            <h3>{mine ? e.recipient_name : e.sender_name}</h3>
            <p>
              Teach {mine ? e.offer : e.wanted} · Learn{" "}
              {mine ? e.wanted : e.offer}
            </p>
            {e.status === "pending" &&
              (mine ? (
                <button onClick={() => change("cancelled")}>
                  Cancel request
                </button>
              ) : (
                <div className="flex gap-4">
                  <button
                    className="primary"
                    onClick={() => change("accepted")}
                  >
                    Accept
                  </button>
                  <button onClick={() => change("declined")}>Decline</button>
                </div>
              ))}
            {e.status === "accepted" && (
              <>
                <p>
                  {e.session_at
                    ? "Session · " + new Date(e.session_at).toLocaleString()
                    : "Agree on a time in chat, then schedule in your local time."}
                </p>
                <Entry
                  label="Session time"
                  action="Schedule"
                  type="datetime-local"
                  submit={(v) => change("schedule", new Date(v).toISOString())}
                />
                <h3>Messages</h3>
                <div className="messages">
                  {chat
                    .filter((m) => m.exchange_id === e.id)
                    .map((m) => (
                      <p key={m.id}>
                        <b>
                          {m.author === uid
                            ? "You"
                            : mine
                              ? e.recipient_name
                              : e.sender_name}
                        </b>{" "}
                        · {new Date(m.created_at).toLocaleString()}
                        <br />
                        {m.body}
                      </p>
                    ))}
                </div>
                <Entry
                  label="Message your partner"
                  action="Send"
                  submit={(body) =>
                    run(() =>
                      db
                        .from("swap_messages")
                        .insert({ exchange_id: e.id, body }),
                    )
                  }
                />
                <button
                  onClick={() => {
                    if (confirm("End this exchange and close the chat?"))
                      change("cancelled");
                  }}
                >
                  End exchange
                </button>
              </>
            )}
          </article>
        );
      })}
    </>
  );
}
