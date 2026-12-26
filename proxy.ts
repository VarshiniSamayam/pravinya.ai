import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { url, key } from "./app/db";
export async function proxy(request: NextRequest) {
  const login = () =>
    NextResponse.redirect(new URL("/account?required=1", request.url));
  if (!url || !key) return login();
  let res = NextResponse.next({ request });
  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        for (const c of values) request.cookies.set(c.name, c.value);
        res = NextResponse.next({ request });
        for (const c of values) res.cookies.set(c.name, c.value, c.options);
      },
    },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return login();
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const config = { matcher: ["/members/:path*"] };
