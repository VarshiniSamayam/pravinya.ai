import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { url, key } from "../../db";
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const jar = await cookies();
  let target = "/account?expired=1";
  if (code && url && key) {
    const db = createServerClient(url, key, {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (values) =>
          values.forEach((c) => jar.set(c.name, c.value, c.options)),
      },
    });
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error)
      target =
        req.nextUrl.searchParams.get("reset") === "1"
          ? "/account?reset=1"
          : "/account";
  }
  const res = NextResponse.redirect(new URL(target, req.url));
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
