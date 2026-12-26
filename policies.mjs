import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const a = "00000000-0000-4000-8000-000000000001",
  b = a.slice(0, -1) + "2";
await db.exec(`create schema auth; create role anon; create role authenticated;
create table auth.users(id uuid primary key); insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub')::uuid$$;`);
await db.exec(
  readFileSync("supabase/migrations/202612260001_learning.sql", "utf8"),
);
await db.exec(`set role authenticated; set request.jwt.claim.sub='${a}';
insert into profiles values ('${a}','Test','te-IN','Music','Crochet');
insert into lesson_progress values ('${a}','chain',1,false);
update lesson_progress set completed=true;`);
for (const t of ["profiles", "lesson_progress"]) {
  await db.exec(`set role authenticated;set request.jwt.claim.sub='${a}'`);
  assert.equal((await db.query("select * from " + t)).rows.length, 1);
  await assert.rejects(
    db.exec(`update ${t} set user_id='${b}'`),
    /row-level security/,
  );
  await db.exec(`set request.jwt.claim.sub='${b}'`);
  assert.equal((await db.query("select * from " + t)).rows.length, 0);
  assert.equal(
    (await db.query("update " + t + " set user_id=user_id")).affectedRows,
    0,
  );
  await db.exec("set role anon");
  await assert.rejects(db.exec("select * from " + t), /permission denied/);
}
await db.close();
console.log("Profile and progress isolation passed");
