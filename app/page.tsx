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
import { Chain } from "./Chain";
const skills = [
  "Crochet",
  "Guitar",
  "Photography",
  "Coding",
  "Cooking",
  "Mathematics",
];
const colors = [
  "#eee6ff",
  "#ffead6",
  "#e0eee2",
  "#e5edff",
  "#ffe3df",
  "#fff2cc",
];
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
const previews = [
  "",
  "",
  "",
  "Demo match · Asha teaches photography and wants to learn crochet. Exchange requests are planned.",
  "Listen to your crochet lesson in four languages. Live questions are planned.",
  "Coming soon · Arrange the steps of a chain stitch.",
  "Planned project · Make a granny square blanket together.",
  "Varsha · Demo learner. Progress is saved on this device.",
];
export default function Home() {
  const [lang, set] = useState<Lang>("en-IN"),
    [lesson, open] = useState(false),
    [menu, toggle] = useState(false),
    [query, type] = useState(""),
    [modal, show] = useState(""),
    [done, mark] = useState(false),
    [voice, status] = useState("");
  const [person, identify] = useState(""),
    [uid, user] = useState(""),
    [step, position] = useState(0),
    [notice, note] = useState("");
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    const db = client();
    if (!db) return;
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
      if (!u || !live) return;
      const [profile, progress] = await Promise.all([
        db
          .from("profiles")
          .select("language,display_name")
          .eq("user_id", u.id)
          .maybeSingle(),
        db
          .from("lesson_progress")
          .select("step,completed")
          .eq("user_id", u.id)
          .eq("lesson_id", "chain")
          .maybeSingle(),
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
      identify(profile.data.display_name);
      set(profile.data.language);
      if (progress.data) {
        mark(progress.data.completed);
        position(Math.min(progress.data.step, 3));
      }
    }
    restore().catch((e) => note(e.message));
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, []);
  function save(n: number, completed = done) {
    position(n);
    if (!uid) return;
    writes.current = writes.current
      .then(async () => {
        const { error } = await client()!
          .from("lesson_progress")
          .upsert({ user_id: uid, lesson_id: "chain", step: n, completed });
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
      open(location.hash === "#crochet");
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
    if (name === "Play & Practice") {
      position(3);
      name = "Crochet";
    }
    toggle(false);
    dialog.current?.close();
    if (name === "Crochet" || name === "AI Learning Partner") {
      location.hash = "crochet";
      return;
    }
    if (name === "Home" || name === "Explore Skills") {
      location.hash = name === "Home" ? "home" : "skills";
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
              <img src="/8.webp" alt="" />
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
              <ArrowLeft /> Back home
            </button>
            <Chain
              key={uid + ":" + step}
              lang={lang}
              initial={step}
              onStep={save}
              finish={() => {
                save(0, true);
                mark(true);
                go("Home");
              }}
            />
            {!uid && (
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
              <img
                className="art"
                src="/hero.webp"
                alt="A learner crocheting beside a sleepy kitten"
              />
              <div className="intro">
                <h1>
                  Welcome back, <em>{person || "Varsha"}!</em>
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
                    <button className="primary" onClick={() => go("Crochet")}>
                      <Play fill="currentColor" />
                      {done ? "Review" : "Continue"} lesson
                    </button>
                  </div>
                </article>
              </section>
              <section>
                <h2>AI learning partner</h2>
                <article className="tutor">
                  <div>
                    <h3>Meet Tara!</h3>
                    <p>Listen to your lesson in your language.</p>
                    <button onClick={() => go("Crochet")}>
                      <Headphones />
                      Listen to AI Tutor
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
            <section id="skills">
              <h2>Explore skills</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {matches.map((s) => {
                  const i = skills.indexOf(s);
                  return (
                    <motion.button
                      whileHover={{ y: -5 }}
                      key={s}
                      style={{ background: colors[i] }}
                      className="tile"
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
              {person || "Demo profile · Varsha"}{" "}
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
      <dialog ref={dialog}>
        <button
          className="float-right"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h3>{modal}</h3>
        <p>
          {modal === "My Journey"
            ? "Discover → Learn → Practice → Collaborate → Master. Crochet lesson 1 " +
              (done ? "complete." : "ready.")
            : previews[links.indexOf(modal)] ||
              "Coming soon. Crochet is available now."}
        </p>
        <button className="primary" onClick={() => go("Crochet")}>
          Open crochet <ArrowRight />
        </button>
      </dialog>
    </div>
  );
}
