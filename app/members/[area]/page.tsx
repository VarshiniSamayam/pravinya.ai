import { Projects } from "../Projects";
import { Swap } from "../Swap";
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
    <main className="lesson wrap member">
      <div className="flex items-center gap-4 flex-wrap mb-5">
        <a href="/" className="logo">
          ← Pravinya
        </a>
        <a href="/members/swap">Skill Swap</a>
        <a href="/members/projects">Project Hub</a>
        <a href="/account">Profile</a>
      </div>
      <img
        width="95"
        alt=""
        className="float-right"
        src={area === "swap" ? "/7.webp" : "/5.webp"}
      />
      {area === "swap" ? <Swap uid={user.id} /> : <Projects uid={user.id} />}
    </main>
  );
}
