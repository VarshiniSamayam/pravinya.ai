import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const pg = new PGlite();
const q = async (sql) => (await pg.query(sql)).rows;
const ids = [1, 2, 3].map((n) => "00000000-0000-4000-8000-00000000000" + n);
const [a, b, c] = ids;
const as = async (id) =>
  pg.exec(`set role authenticated; set request.jwt.claim.sub='${id}'`);
const denied = async (sql) =>
  assert.rejects(
    q(sql),
    /permission denied|row-level|Check permissions|no longer available|duplicate key/,
  );
try {
  await pg.exec(
    `create schema auth; create role anon; create role authenticated;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub')::uuid$$;grant usage on schema auth to authenticated;`,
  );
  for (const file of readdirSync("supabase/migrations").sort())
    await pg.exec(readFileSync("supabase/migrations/" + file, "utf8"));
  for (const id of ids) await pg.exec(`insert into auth.users values('${id}')`);
  for (const id of ids) {
    await as(id);
    await q(
      `insert into profiles values('${id}','SQL test','en-IN','${id === a ? "Guitar, crochet" : "Drawing"}','${id === a ? "Drawing" : " guitar"}')`,
    );
  }
  await as(a);
  await q(`insert into swap_opt_in values('${a}')`);
  assert.equal((await q("select * from swap_matches()")).length, 0);
  await as(b);
  await q(`insert into swap_opt_in values('${b}')`);
  assert.deepEqual(await q("select offer,wanted from swap_matches()"), [
    { offer: "drawing", wanted: "guitar" },
  ]);
  await denied(`select request_swap('${c}')`);
  const request = async () => {
    await as(a);
    await q(`select request_swap('${b}')`);
    return (await q("select id from exchanges where status='pending'"))[0].id;
  };
  let ex = await request();
  await denied(`select change_swap('${ex}','accepted')`);
  await q(`select change_swap('${ex}','cancelled')`);
  ex = await request();
  await as(b);
  await q(`select change_swap('${ex}','declined')`);
  ex = await request();
  const msg = `insert into swap_messages(exchange_id,body) values('${ex}','Test')`;
  await denied(msg);
  await as(b);
  await q(`select change_swap('${ex}','accepted')`);
  await q(`select change_swap('${ex}','schedule',now()+interval '1 day')`);
  await q(msg);
  await as(a);
  assert.equal((await q("select * from swap_messages")).length, 1);
  await as(c);
  await denied(msg);
  assert.equal((await q("select * from exchanges")).length, 0);
  assert.equal((await q("select * from swap_messages")).length, 0);
  await as(a);
  await q(
    `insert into lesson_progress(user_id,lesson_id,step,completed,last_score) values('${a}','photo',0,true,90),('${a}','chain',2,false,null)`,
  );
  assert.equal((await q("select * from learning_days")).length, 1);
  assert.equal(
    (
      await q("select last_score from lesson_progress where lesson_id='photo'")
    )[0].last_score,
    90,
  );
  await as(c);
  assert.equal((await q("select * from learning_days")).length, 0);
  console.log("Private learning days and scores passed");
  console.log(
    "Swap policies, matching, lifecycle, schedule and chat passed in PGlite",
  );
  await as(a);
  const project = (
    await q(
      "insert into projects(title,goal) values ('Test','Practice') returning id",
    )
  )[0].id;
  const task = (
    await q(
      `insert into project_items(project_id,kind,body) values('${project}','task','Task') returning id`,
    )
  )[0].id;
  await as(b);
  assert.equal((await q("select * from projects")).length, 1);
  assert.equal((await q("select * from project_items")).length, 0);
  assert.equal((await q("select * from team_names()")).length, 0);
  const post = `insert into project_items(project_id,kind,body) values('${project}','update','An update')`;
  await denied(post);
  await q(`insert into project_members(project_id) values('${project}')`);
  assert.equal((await q("select * from team_names()")).length, 2);
  await q(post);
  await q(`update project_items set done=true where id='${task}'`);
  await denied("update project_items set body='different'");
  await q("delete from project_members");
  assert.equal((await q("select * from project_items")).length, 0);
  await as(a);
  assert.equal((await q("select * from project_items")).length, 2);
  assert.equal(
    (await q("select done from project_items where kind='task'"))[0].done,
    true,
  );
  assert.equal((await q("select * from team_names()")).length, 1);
  await pg.exec("set role anon");
  await denied("select * from projects");
  await denied("select * from swap_matches()");
  console.log(
    "Project create, join, tasks, posts, leave and access checks passed",
  );
} finally {
  await pg.close();
}
