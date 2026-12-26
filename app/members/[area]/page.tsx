import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { url, key } from "../../db";
export default async function Members({
  params,
}: {
  params: Promise<{ area: string }>;
}) {
  const { area } = await params;
  if (!["swap", "projects"].includes(area)) notFound();
  if (!url || !key) redirect("/account");
  const jar = await cookies();
  const db = createServerClient(url, key, {
    cookies: { getAll: () => jar.getAll(), setAll() {} },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/account?required=1");
  const { data } = await db
    .from("profiles")
    .select("display_name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) redirect("/account");
  return (
    <main className="lesson wrap">
      <a href="/">← Pravinya</a>
      <article>
        <small>Member preview · {data.display_name}</small>
        <h1>{area === "swap" ? "Skill Swap" : "Project Hub"}</h1>
        <p>
          {area === "swap"
            ? "Demo match · Asha teaches photography and wants to learn crochet. Exchange requests are planned."
            : "Planned project · Make a granny square blanket together. Collaboration is coming soon."}
        </p>
        <a href="/account">My profile</a>
      </article>
    </main>
  );
}
