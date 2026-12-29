export const scenes = {
  crochet: "Crochet",
  guitar: "Guitar",
  coding: "Coding",
  painting: "Painting",
  photography: "Photography",
  cooking: "Cooking",
} as const;
export type Scene = keyof typeof scenes | "general";
export const characters = ["neutral", "female", "male"] as const;
export type Character = (typeof characters)[number];
export function character(value: unknown): Character {
  return value === "female" || value === "male" ? value : "neutral";
}
export function sceneFor(value: string): Scene {
  const skill = value.split(",")[0].trim().toLowerCase();
  if (Object.hasOwn(scenes, skill)) return skill as Scene;
  switch (skill) {
    case "chain":
    case "crocheting":
    case "crochet basics":
      return "crochet";
    case "acoustic guitar":
    case "guitar basics":
      return "guitar";
    case "programming":
    case "web development":
    case "computer programming":
      return "coding";
    case "watercolour":
    case "watercolor":
    case "watercolor painting":
      return "painting";
    case "photo":
    case "phone photography":
    case "nature photography":
      return "photography";
    case "cookery":
    case "baking":
      return "cooking";
    default:
      return "general";
  }
}
export function artwork(scene: Scene, avatar: Character) {
  if (scene === "crochet" && avatar === "female") return "/hero.webp";
  return scene === "general"
    ? "/stories/general.webp"
    : `/stories/${scene}-${avatar}.webp`;
}
export function sceneKey(uid: string) {
  return "pravinya:scene:" + (uid || "guest");
}
export function readScene(uid: string, initial: string) {
  try {
    return sceneFor(localStorage.getItem(sceneKey(uid)) || initial);
  } catch {
    return sceneFor(initial);
  }
}
export function remember(uid: string, scene: Scene) {
  try {
    localStorage.setItem(sceneKey(uid), scene);
  } catch {
    /* The current tab still tracks the active lesson. */
  }
}
export const guestAvatarKey = "pravinya:avatar:guest";
