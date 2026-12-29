"use client";
import { useEffect, useState, type FormEvent } from "react";
import { CharacterPicker, saveAvatar } from "../HeroArt";
import { character, type Character } from "../artwork";
import { client } from "../db";
import { lessons } from "../data";
const modes = [
  "Sign in",
  "Register",
  "Reset password",
  "New password",
  "My profile",
];
export default function Account() {
  const [avatar, choose] = useState<Character>("neutral");
  const [original, stored] = useState<Character>("neutral");
  const [mode, set] = useState(0),
    [uid, user] = useState(""),
    [message, note] = useState(""),
    [busy, wait] = useState(true);
  const [profile, fill] = useState({
    display_name: "",
    language: "en-IN",
    teach: "",
    learn: "",
  });
  const db = client();
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has("required")) note("Sign in to access this member area.");
    if (q.has("expired"))
      note("Invalid or expired link. Request a new one in this browser.");
    async function load() {
      if (!db) return;
      const {
        data: { user: u },
      } = await db.auth.getUser();
      if (!u) return;
      user(u.id);
      const preference = character(u.user_metadata?.pravinya_avatar);
      choose(preference);
      stored(preference);
      if (q.has("reset")) {
        set(3);
        return;
      }
      set(4);
      const { data, error } = await db
        .from("profiles")
        .select("display_name,language,teach,learn")
        .eq("user_id", u.id)
        .maybeSingle();
      if (error) throw error;
      if (data) fill(data);
      else {
        note("Welcome! Complete your profile before continuing.");
        fill((v) => ({ ...v, language: localStorage.language || "en-IN" }));
      }
    }
    load()
      .catch((e) => note(e.message))
      .finally(() => wait(false));
  }, [db]);
  async function action(fn: () => Promise<void>) {
    wait(true);
    note("");
    try {
      await fn();
    } catch (e) {
      note((e as Error).message || "Request failed. Try again.");
    } finally {
      wait(false);
    }
  }
  const callback = () => location.origin + "/auth/callback";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const credentials = {
      email: String(f.get("email")).trim(),
      password: String(f.get("password")),
    };
    action(async () => {
      if (!db) return;
      if (mode === 4) {
        const { error } = await db
          .from("profiles")
          .upsert({ ...profile, user_id: uid });
        if (error) throw error;
        if (avatar !== original) {
          try {
            await saveAvatar(avatar);
            stored(avatar);
          } catch {
            throw Error(
              "Profile saved, but the character selection could not be saved. Please retry.",
            );
          }
        }
        localStorage.language = profile.language;
        location.assign("/");
        return;
      }
      if (mode === 2) {
        const { error } = await db.auth.resetPasswordForEmail(
          credentials.email,
          { redirectTo: callback() + "?reset=1" },
        );
        if (error) throw error;
        note("If registered, check your inbox. Open the link in this browser.");
        return;
      }
      if (mode === 3) {
        const { error } = await db.auth.updateUser({
          password: credentials.password,
        });
        if (error) throw error;
        location.replace("/account");
        return;
      }
      const { data, error } =
        mode === 1
          ? await db.auth.signUp({
              ...credentials,
              options: { emailRedirectTo: callback() },
            })
          : await db.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (!data.session) {
        note(
          "Check your email for a confirmation link. Open it in this browser.",
        );
        return;
      }
      location.replace("/account");
    });
  }
  return (
    <main className="lesson wrap account">
      <a href="/">← Pravinya</a>
      <article>
        <img
          className="rounded-full"
          src={`/stories/avatar-${avatar}.webp`}
          width="74"
          alt=""
        />
        <h1>{modes[mode]}</h1>
        {!db && (
          <p role="alert">
            Accounts need Supabase configuration. You can still{" "}
            <a href="/#crochet">explore the public lesson</a>.
          </p>
        )}
        <form key={mode} onSubmit={submit}>
          {mode < 3 && (
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required />
            </label>
          )}
          {mode !== 2 && mode !== 4 && (
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={mode ? "new-password" : "current-password"}
                minLength={mode ? 8 : 1}
                required
              />
            </label>
          )}
          {mode === 4 && (
            <>
              <label>
                Display name
                <input
                  required
                  maxLength={48}
                  value={profile.display_name}
                  onChange={(e) =>
                    fill({ ...profile, display_name: e.target.value })
                  }
                />
              </label>
              <label>
                Preferred language
                <select
                  value={profile.language}
                  onChange={(e) =>
                    fill({ ...profile, language: e.target.value })
                  }
                >
                  {Object.entries(lessons).map(([id, d]) => (
                    <option key={id} value={id}>
                      {d[0]}
                    </option>
                  ))}
                </select>
              </label>
              <CharacterPicker value={avatar} change={choose} />
              <label>
                Skills I can teach
                <input
                  placeholder="Optional, comma separated"
                  maxLength={300}
                  value={profile.teach}
                  onChange={(e) => fill({ ...profile, teach: e.target.value })}
                />
              </label>
              <label>
                Skills I want to learn
                <input
                  required
                  maxLength={300}
                  value={profile.learn}
                  onChange={(e) => fill({ ...profile, learn: e.target.value })}
                />
              </label>
            </>
          )}
          <button disabled={!db || busy} className="primary">
            {busy
              ? "Please wait…"
              : mode === 4
                ? "Save profile"
                : mode === 2
                  ? "Send reset link"
                  : mode === 3
                    ? "Update password"
                    : modes[mode]}
          </button>
        </form>
        <div role="status" className="my-3">
          {message}
        </div>
        {uid ? (
          <button
            disabled={busy}
            onClick={() =>
              action(async () => {
                const { error } = await db!.auth.signOut({ scope: "local" });
                if (error) throw error;
                location.replace("/");
              })
            }
          >
            Log out
          </button>
        ) : (
          <>
            <div className="flex gap-5">
              {modes.slice(0, 3).map(
                (s, i) =>
                  mode !== i && (
                    <button
                      key={i}
                      onClick={() => {
                        set(i);
                        note("");
                      }}
                    >
                      {s}
                    </button>
                  ),
              )}
            </div>
            <button
              className="control mt-5"
              disabled={
                !db || busy || process.env.NEXT_PUBLIC_GOOGLE_ENABLED !== "true"
              }
              onClick={() =>
                action(async () => {
                  const { error } = await db!.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: callback() },
                  });
                  if (error) throw error;
                })
              }
            >
              Continue with Google
              {process.env.NEXT_PUBLIC_GOOGLE_ENABLED !== "true"
                ? " · Not configured"
                : ""}
            </button>
          </>
        )}
      </article>
    </main>
  );
}
