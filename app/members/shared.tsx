"use client";
import { useEffect, useState, useRef } from "react";
type Operation = () => PromiseLike<{ error: { message: string } | null }>;
export function useMember(load: () => Promise<void>) {
  const [status, note] = useState("Loading…"),
    [busy, set] = useState(false);
  const lock = useRef(false);
  async function run(operation?: Operation) {
    if (lock.current) return false;
    lock.current = true;
    set(true);
    note("Updating…");
    try {
      if (operation) {
        const { error } = await operation();
        if (error) throw error;
      }
      await load();
      note("");
      return true;
    } catch (e) {
      const m = (e as Error).message;
      note(
        /schema cache|does not exist|permission denied/.test(m)
          ? "Database setup required. Apply the latest Supabase migrations."
          : m || "Unable to connect. Retry.",
      );
      return false;
    } finally {
      lock.current = false;
      set(false);
    }
  }
  useEffect(() => {
    void run();
  }, []);
  const bar = (
    <div className="flex gap-3 flex-wrap my-4">
      <button className="control" disabled={busy} onClick={() => run()}>
        Refresh
      </button>
      <span role="status">{status}</span>
    </div>
  );
  return { run, bar, busy };
}
export function Entry({
  label,
  action,
  submit,
  type = "text",
}: {
  label: string;
  action: string;
  submit: (v: string) => Promise<boolean>;
  type?: string;
}) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget;
        const value = String(new FormData(f).get("value")).trim();
        if (value && (await submit(value))) f.reset();
      }}
    >
      <input
        name="value"
        required
        aria-label={label}
        type={type}
        placeholder={label}
        maxLength={800}
      />
      <button className="primary">{action}</button>
    </form>
  );
}
