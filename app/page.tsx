"use client";
import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import {
  House,
  Compass,
  Route,
  ArrowLeftRight,
  ChevronDown,
  Globe,
  Search,
  Mic,
  ArrowRight,
  ArrowLeft,
  Headphones,
  Clock3,
  Play,
  Pause,
  Square,
  RotateCcw,
  Menu,
  X,
  Flower,
  Check,
  Volume2,
} from "lucide-react";
import { lessons, type Lang } from "./data";

import { client } from "./db";
import { HeroArt } from "./HeroArt";
import {
  character,
  guestAvatarKey,
  readScene,
  remember,
  sceneFor,
  type Scene,
  type Character,
} from "./artwork";
import { Tara } from "./Tara";
import { Chain } from "./Chain";
import { Guitar } from "./Guitar";
import { Photo } from "./Photo";
type Course = "chain" | "guitar" | "photo";
const dateKey = (d = 0) =>
  new Date(Date.now() + 19800000 - 86400000 * d).toISOString().slice(0, 10);
function streak(days: string[]) {
  const today = days.includes(dateKey()) ? 0 : 1;
  let count = 0;
  while (days.includes(dateKey(today + count))) count++;
  return count;
}
const courses = {
  photo: { label: "Photography", last: 3 },
  chain: { label: "Crochet", last: 3 },
  guitar: { label: "Guitar", last: 6 },
};
const skills = ["Crochet", "Guitar", "Photography"];
const colors = [
  "#eee6ff",
  "#ffead6",
  "#e0eee2",
  "#e5edff",
  "#ffe3df",
  "#fff2cc",
];
const actions = {
  "en-IN": [
    "Learn",
    "Practice",
    "Skill Swap",
    "Collaborate",
    "Ask Tara",
    "Back home",
    "Explore skills",
  ],
  "te-IN": [
    "నేర్చుకోండి",
    "సాధన",
    "నైపుణ్య మార్పిడి",
    "కలిసి చేయండి",
    "తారను అడగండి",
    "హోమ్",
    "నైపుణ్యాలు",
  ],
  "hi-IN": [
    "सीखें",
    "अभ्यास",
    "हुनर बदलें",
    "साथ बनाएँ",
    "तारा से पूछें",
    "होम",
    "हुनर खोजें",
  ],
  "ta-IN": [
    "கற்க",
    "பயிற்சி",
    "திறன் பரிமாற்றம்",
    "இணைந்து செய்",
    "தாராவிடம் கேளுங்கள்",
    "முகப்பு",
    "திறன்கள்",
  ],
};
const links = [
  "Home",
  "Explore Skills",
  "My Journey",
  "Skill Swap",
  "AI Learning Partner",
  "Play & Practice",
  "Project Hub",
  "Profile",
];

export default function Home() {
  const [scene, setScene] = useState<Scene>("crochet");
  const [avatar, setAvatar] = useState<Character>("neutral");
  const [days, setDays] = useState<string[]>([]),
    [scores, score] = useState<Record<string, number>>({}),
    [stats, enable] = useState(false);
  const [tara, ask] = useState(false);
  const [lang, set] = useState<Lang>("en-IN"),
    [lesson, open] = useState<Course | null>(null),
    [menu, toggle] = useState(false),
    [query, type] = useState(""),
    [modal, show] = useState(""),
    [voice, status] = useState("");
  const [person, identify] = useState(""),
    [uid, user] = useState(""),
    [records, update] = useState({
      photo: { step: 0, completed: false },
      chain: { step: 0, completed: false },
      guitar: { step: 0, completed: false },
    }),
    [ready, loaded] = useState(false),
    [notice, note] = useState("");
  useEffect(() => {
    if (!ready || !lesson) return;
    const current = sceneFor(lesson);
    setScene(current);
    remember(uid, current);
  }, [lesson, ready, uid]);
  const active = lesson ?? "chain";
  const CoursePlayer =
    active === "chain" ? Chain : active === "photo" ? Photo : Guitar;
  const { step, completed: done } = records[active];
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    const db = client();
    function guestArt() {
      setScene(readScene("", "crochet"));
      try {
        setAvatar(character(localStorage.getItem(guestAvatarKey)));
      } catch {
        setAvatar("neutral");
      }
    }
    if (!db) {
      guestArt();
      loaded(true);
      return;
    }
    let live = true;
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") location.reload();
    });
    async function restore() {
      if (!db) return;
      const {
        data: { user: u },
      } = await db.auth.getUser();
      if (!live) return;
      if (!u) {
        guestArt();
        return;
      }
      const [profile, progress] = await Promise.all([
        db
          .from("profiles")
          .select("language,display_name,learn")
          .eq("user_id", u.id)
          .maybeSingle(),
        db
          .from("lesson_progress")
          .select("*")
          .eq("user_id", u.id)
          .in("lesson_id", ["chain", "guitar", "photo"]),
      ]);
      if (!live) return;
      if (profile.error || progress.error)
        throw Error(
          "Couldn’t load your profile or progress. Check the Supabase migration.",
        );
      if (!profile.data) {
        location.replace("/account");
        return;
      }
      user(u.id);
      setAvatar(character(u.user_metadata?.pravinya_avatar));
      const started =
        progress.data?.filter((p) => !p.completed && p.step > 0) ?? [];
      setScene(
        readScene(
          u.id,
          started.length === 1 ? started[0].lesson_id : profile.data.learn,
        ),
      );
      identify(profile.data.display_name);
      set(profile.data.language);
      score(
        Object.fromEntries(
          (progress.data ?? [])
            .filter((r) => r.last_score != null)
            .map((r) => [r.lesson_id, r.last_score]),
        ),
      );
      const activity = await db
        .from("learning_days")
        .select("day")
        .eq("user_id", u.id)
        .order("day", { ascending: false });
      if (!live) return;
      if (!activity.error) {
        enable(true);
        setDays(activity.data.map((r) => r.day));
      }
      update((old) => {
        const restored = { ...old };
        for (const row of progress.data ?? []) {
          const id = row.lesson_id as Course;
          restored[id] = {
            step: Math.min(row.step, courses[id].last),
            completed: row.completed,
          };
        }
        return restored;
      });
    }
    restore()
      .catch((e) => note(e.message))
      .finally(() => {
        if (live) loaded(true);
      });
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, []);
  function save(n: number, completed = done, result?: number) {
    if (result !== undefined) score((old) => ({ ...old, [active]: result }));
    setDays((old) => [dateKey(), ...old.filter((d) => d !== dateKey())]);
    update((old) => ({ ...old, [active]: { step: n, completed } }));
    if (!uid) return;
    writes.current = writes.current
      .then(async () => {
        const { error } = await client()!
          .from("lesson_progress")
          .upsert({
            user_id: uid,
            lesson_id: active,
            step: n,
            completed,
            ...(stats && result !== undefined ? { last_score: result } : {}),
          });
        if (error) throw error;
        note("");
      })
      .catch(() =>
        note("Couldn’t save progress. Check your connection and retry."),
      );
  }
  function language(l: Lang) {
    set(l);
    localStorage.language = l;
    if (uid)
      client()!
        .from("profiles")
        .update({ language: l })
        .eq("user_id", uid)
        .then(({ error }) => {
          if (error) note("Language preference could not be saved.");
        });
  }
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const l = localStorage.language;
    if (l && Object.hasOwn(lessons, l)) set(l);
    function sync() {
      open(
        location.hash === "#photography"
          ? "photo"
          : location.hash === "#crochet"
            ? "chain"
            : location.hash === "#guitar"
              ? "guitar"
              : null,
      );
      window.scrollTo(0, 0);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function go(name: string) {
    if (["Profile", "Skill Swap", "Project Hub"].includes(name)) {
      location.assign(
        name === "Profile"
          ? "/account"
          : name === "Skill Swap"
            ? "/members/swap"
            : "/members/projects",
      );
      return;
    }
    toggle(false);
    dialog.current?.close();
    if (name === "AI Learning Partner") {
      document.querySelectorAll("audio").forEach((a) => a.pause());
      ask(true);
      return;
    }
    if (name === "Photography") {
      location.hash = "photography";
      return;
    }
    if (name === "Guitar") {
      location.hash = "guitar";
      return;
    }
    if (name === "Crochet") {
      location.hash = "crochet";
      return;
    }
    if (name === "Home" || name === "Explore Skills") {
      location.hash = name === "Home" ? "home" : "skills";
      if (name === "Explore Skills") type("");
      setTimeout(
        () =>
          document
            .getElementById(name === "Home" ? "home" : "skills")
            ?.scrollIntoView(),
        100,
      );
      return;
    }
    show(name);
    dialog.current?.showModal();
  }
  function speak() {
    const w = window as any,
      Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) {
      status("Voice search unavailable here. Type a skill instead.");
      return;
    }
    const r = new Recognition();
    r.lang = lang;
    r.onresult = (e: any) => {
      type(e.results[0][0].transcript.replace(/[.?!]$/, ""));
      status("");
    };
    r.onerror = () =>
      status("Couldn’t hear you. Check microphone access or type a skill.");
    r.onend = () => status((v) => (v === "Listening…" ? "" : v));
    try {
      r.start();
      status("Listening…");
    } catch {
      status("Microphone unavailable.");
    }
  }
  const matches = skills.filter((s) =>
    s.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const data = lessons[lang];
  const labels = actions[lang];
  return (
    <div id="home">
      <header>
        <div className="wrap flex items-center justify-between gap-3">
          <button className="logo" onClick={() => go("Home")}>
            <Flower />
            Pravinya
          </button>
          <nav>
            {[House, Compass, Route, ArrowLeftRight].map((Icon, i) => (
              <button
                key={i}
                className={!i && !lesson ? "active" : ""}
                onClick={() => go(links[i])}
              >
                <Icon />
                {links[i]}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3 relative">
            <button
              className="more"
              aria-expanded={menu}
              onClick={() => toggle(!menu)}
            >
              <span>More</span>
              <ChevronDown />
              <Menu />
            </button>
            {menu && (
              <div className="popover">
                {links.map((s) => (
                  <button key={s} onClick={() => go(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            <label>
              <Globe />
              {data[0]}
              <ChevronDown />
              <select
                aria-label="Lesson language"
                value={lang}
                onChange={(e) => {
                  language(e.target.value as Lang);
                }}
              >
                {Object.entries(lessons).map(([id, d]) => (
                  <option key={id} value={id}>
                    {d[0]}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="avatar"
              aria-label="Profile"
              onClick={() => go("Profile")}
            >
              <img src={`/stories/avatar-${avatar}.webp`} alt="" />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {notice && <p role="alert">{notice}</p>}
        {lesson ? (
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="lesson"
          >
            <button onClick={() => go("Home")}>
              <ArrowLeft /> {labels[5]}
            </button>
            <button className="ask" onClick={() => go("AI Learning Partner")}>
              <img src="/6.webp" width="34" alt="" /> {labels[4]}
            </button>
            {ready ? (
              <CoursePlayer
                key={uid + active + step}
                lang={lang}
                initial={step}
                onStep={save}
                finish={(result) => {
                  save(0, true, result);

                  go("Home");
                }}
              />
            ) : (
              <p role="status">Loading progress…</p>
            )}
            {ready && !uid && (
              <p>
                Guest session ·{" "}
                <a href="/account" className="underline">
                  Sign in
                </a>{" "}
                to save progress.
              </p>
            )}
          </motion.section>
        ) : (
          <>
            <section className="hero">
              <HeroArt
                uid={uid}
                ready={ready}
                scene={scene}
                avatar={avatar}
                onSave={(s, c) => {
                  setScene(s);
                  setAvatar(c);
                }}
              />
              <div className="intro">
                <h1>
                  Welcome back, <em>{person || "learner"}!</em>
                </h1>
                <p>Learn what you love. Teach what you know.</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    go(matches.length === 1 ? matches[0] : "Explore Skills");
                  }}
                >
                  <Search />
                  <input
                    aria-label="Search skills"
                    placeholder="What would you like to learn?"
                    value={query}
                    onChange={(e) => type(e.target.value)}
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Clear"
                      onClick={() => type("")}
                    >
                      <X />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Voice search"
                    onClick={speak}
                  >
                    <Mic />
                  </button>
                  <button aria-label="Search" className="submit">
                    <ArrowRight />
                  </button>
                  {query && (
                    <div className="popover">
                      {matches.length
                        ? matches.map((s) => (
                            <button
                              type="button"
                              key={s}
                              onClick={() => {
                                type("");
                                go(s);
                              }}
                            >
                              {s}
                            </button>
                          ))
                        : "No skills found"}
                    </div>
                  )}
                </form>
                <div role="status">{voice}</div>
              </div>
            </section>
            <div className="shortcuts" lang={lang}>
              {[
                "Explore Skills",
                "Play & Practice",
                "Skill Swap",
                "Project Hub",
              ].map((name, i) => (
                <motion.button
                  key={name}
                  disabled={!ready}
                  whileHover={{ y: -3 }}
                  style={{ background: colors[i] }}
                  onClick={() => go(name)}
                >
                  <img src={"/" + [7, 5, 0, 2][i] + ".webp"} alt="" />
                  {labels[i]}
                  <ArrowRight />
                </motion.button>
              ))}
            </div>
            <div className="grid md:grid-cols-[1.65fr_1fr] gap-6">
              <section>
                <h2>Continue learning</h2>
                <article className="course">
                  <div className="yarn">
                    <img src="/0.webp" alt="" />
                  </div>
                  <div className="grow">
                    <small>Beginner</small>
                    <h3>Crochet basics</h3>
                    <p>Lesson 1 · Your first chain stitch</p>
                    <button
                      className="primary"
                      disabled={!ready}
                      onClick={() => go("Crochet")}
                    >
                      <Play fill="currentColor" />
                      {records.chain.completed ? "Review" : "Continue"} lesson
                    </button>
                  </div>
                </article>
                {(records.guitar.step > 0 || records.guitar.completed) && (
                  <button className="guitarResume" onClick={() => go("Guitar")}>
                    <img src="/1.webp" alt="" width="56" />
                    {records.guitar.completed ? "Review" : "Resume"} guitar ·
                    Step {records.guitar.step + 1} of 7 <ArrowRight />
                  </button>
                )}
              </section>
              <section>
                <h2>AI learning partner</h2>
                <article className="tutor">
                  <div>
                    <h3>Meet Tara!</h3>
                    <p>Ask a question or get a simpler explanation.</p>
                    <button onClick={() => go("AI Learning Partner")}>
                      <Headphones />
                      {labels[4]}
                    </button>
                  </div>
                  <motion.img
                    whileHover={{ rotate: 10, y: -6 }}
                    src="/6.webp"
                    alt="Tara the star"
                  />
                </article>
              </section>
            </div>
            {(records.photo.step > 0 || records.photo.completed) && (
              <button
                className="guitarResume"
                onClick={() => go("Photography")}
              >
                <img width="52" alt="" src="/2.webp" />
                {records.photo.completed ? "Review" : "Resume"} photography ·
                Step {records.photo.step + 1} of 4 <ArrowRight />
              </button>
            )}
            <section id="skills">
              <h2>{labels[6]}</h2>
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {matches.map((s) => {
                  const i = skills.indexOf(s);
                  return (
                    <motion.button
                      whileHover={{ y: -5 }}
                      key={s}
                      style={{ background: colors[i] }}
                      className="tile"
                      disabled={!ready}
                      onClick={() => go(s)}
                    >
                      <img src={"/" + i + ".webp"} alt="" />
                      {s}
                    </motion.button>
                  );
                })}
              </div>
            </section>
            <footer>
              {person || "Guest learner"}{" "}
              <a href="/account">{uid ? "My profile" : "Sign in"}</a>{" "}
              {links.slice(2, 7).map((s) => (
                <button key={s} onClick={() => go(s)}>
                  {s}
                </button>
              ))}
            </footer>
          </>
        )}
      </main>
      {tara && (
        <Tara
          course={active}
          step={step}
          lang={lang}
          close={() => ask(false)}
        />
      )}
      <dialog ref={dialog}>
        <button
          className="float-right"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h3>{modal}</h3>
        {modal === "My Journey" && (
          <div className="hint">
            {streak(days)} day streak ·{" "}
            {Object.values(records).filter((r) => r.completed).length}/3
            complete
            {Object.values(records).some((r) => r.completed) && (
              <p>★ First finish</p>
            )}
            {Object.values(scores).includes(100) && <p>★ Perfect practice</p>}
            {uid && !stats && (
              <p>Apply the activity migration to sync scores and study days.</p>
            )}
          </div>
        )}
        {(["chain", "guitar", "photo"] as const).map((id) => (
          <button
            key={id}
            className="primary mt-3"
            onClick={() => {
              if (modal === "Play & Practice")
                update((old) => ({
                  ...old,
                  [id]: { ...old[id], step: courses[id].last },
                }));
              go(courses[id].label);
            }}
          >
            {courses[id].label}{" "}
            {scores[id] != null ? "· " + scores[id] + "/100" : ""} ·{" "}
            {modal === "Play & Practice"
              ? "Practice"
              : records[id].completed
                ? "Completed · Review"
                : "Step " +
                  (records[id].step + 1) +
                  " of " +
                  (courses[id].last + 1)}{" "}
            <ArrowRight />
          </button>
        ))}
      </dialog>
    </div>
  );
}
