"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Palette, X } from "lucide-react";
import {
  artwork,
  characters,
  scenes,
  guestAvatarKey,
  remember,
  type Scene,
  type Character,
} from "./artwork";
import { client } from "./db";
import "./stories.css";

export async function saveAvatar(avatar: Character) {
  const db = client();
  if (!db) throw Error("Profile unavailable.");
  const { error } = await db.auth.updateUser({
    data: { pravinya_avatar: avatar },
  });
  if (error) throw error;
}

export function CharacterPicker({
  value,
  change,
}: {
  value: Character;
  change: (value: Character) => void;
}) {
  return (
    <fieldset className="characters">
      <legend>Illustration character · Optional</legend>
      <div>
        {characters.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={c === value}
            onClick={() => change(c)}
          >
            <img src={`/stories/avatar-${c}.webp`} alt="" />
            {c[0].toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
const descriptions = {
  crochet: "Crocheting a lavender flower square",
  guitar: "Playing an acoustic guitar",
  coding: "Writing code on a laptop",
  painting: "Painting at an easel",
  photography: "Taking a photo with a camera",
  cooking: "Cooking a pot of soup",
  general: "A sleeping kitten on a stack of books",
};
function Story({ scene, avatar }: { scene: Scene; avatar: Character }) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState("");
  const requested = artwork(scene, avatar);
  const src = artwork(failed === requested ? "general" : scene, avatar);
  return (
    <AnimatePresence>
      <motion.img
        key={src}
        src={src}
        draggable={false}
        alt={descriptions[failed === requested ? "general" : scene]}
        initial={reduced ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.32 }}
        onError={() => setFailed(requested)}
      />
    </AnimatePresence>
  );
}
type Props = {
  scene: Scene;
  avatar: Character;
  uid: string;
  ready: boolean;
  onSave: (scene: Scene, character: Character) => void;
};
export function HeroArt({ scene, avatar, uid, ready, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, toggle] = useState(false);
  const [draft, choose] = useState(avatar),
    [preview, show] = useState(scene),
    [busy, wait] = useState(false),
    [error, note] = useState("");
  async function save() {
    wait(true);
    note("");
    try {
      if (uid && draft !== avatar) await saveAvatar(draft);
      if (!uid) localStorage.setItem(guestAvatarKey, draft);
      remember(uid, preview);
      onSave(preview, draft);
      dialog.current?.close();
    } catch {
      note(
        "Couldn’t save your artwork. Check your connection or browser storage and retry.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="art">
        {ready && <Story scene={scene} avatar={avatar} />}
      </div>
      <button
        className="artButton"
        aria-label="Personalize illustration"
        title="Personalize illustration"
        disabled={!ready}
        onClick={() => {
          toggle(true);
          choose(avatar);
          show(scene);
          note("");
          dialog.current?.showModal();
        }}
      >
        <Palette />
      </button>
      <dialog
        ref={dialog}
        className="storyDialog"
        aria-label="Personalize illustration"
        onClose={() => toggle(false)}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <button
          className="float-right"
          aria-label="Close illustration preferences"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h3>Make it yours</h3>
        {opened && (
          <>
            <div className="storyPreview">
              <Story scene={preview} avatar={draft} />
            </div>
            <fieldset disabled={busy}>
              <CharacterPicker value={draft} change={choose} />
              <fieldset className="sceneChoices">
                <legend>Scene</legend>
                <div>
                  {(Object.keys(scenes) as Array<keyof typeof scenes>).map(
                    (s) => (
                      <button
                        type="button"
                        key={s}
                        aria-pressed={s === preview}
                        onClick={() => show(s)}
                      >
                        {scenes[s]}
                      </button>
                    ),
                  )}
                </div>
              </fieldset>
            </fieldset>
          </>
        )}
        <p>
          {uid
            ? "Your character saves to your profile."
            : "Your choice saves on this device."}{" "}
          Opening a lesson changes the scene.
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy} onClick={save}>
          {busy ? "Saving…" : "Save illustration"}
        </button>
      </dialog>
    </>
  );
}
