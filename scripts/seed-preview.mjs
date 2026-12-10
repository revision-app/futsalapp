// 画面確認用のデータをローカルの Supabase に入れる（本番には接続しない）。
// 使い方: npm run db:start のあと node scripts/seed-preview.mjs
// ログイン: ID preview-admin / パスワード preview-pass-2026（ローカル専用の確認用アカウント）
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const LOGIN_ID = "preview-admin";
const PASSWORD = "preview-pass-2026";

const status = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const local = {};
for (const line of status.split(/\r?\n/)) {
  const match = line.match(/^([A-Z_]+)="?(.*?)"?$/);
  if (match) local[match[1]] = match[2];
}
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+/.test(local.API_URL ?? "")) {
  throw new Error(`接続先がローカルではありません: ${local.API_URL}`);
}
const db = createClient(local.API_URL, local.SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

async function must(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

// 確認用の管理者
const email = `${LOGIN_ID}@revision.local`;
let { data: existing } = await db.from("profiles").select("id").eq("email", email).maybeSingle();
let adminId = existing?.id;
if (!adminId) {
  const created = await must(
    db.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: "確認用管理者", login_id: LOGIN_ID },
    })
  );
  adminId = created.user.id;
}
await must(db.from("profiles").update({ role: "admin", is_active: true, must_change_password: false, login_id: LOGIN_ID }).eq("id", adminId));

// 以前の確認用データを消してから作り直す
await must(db.from("seasons").delete().like("name", "確認用%"));

const members = await must(db.from("profiles").select("id").eq("is_active", true).neq("id", adminId).order("uniform_no").limit(10));
const m = members.map((row) => row.id);

const season = await must(
  db.from("seasons").insert({ name: "確認用シーズン2026", start_date: "2026-01-01", end_date: "2026-12-31", created_by: adminId }).select("id").single()
);

async function event(title, date, attending) {
  const row = await must(
    db
      .from("events")
      .insert({ season_id: season.id, title, event_type: "practice", event_date: date, end_date: date.replace("T10", "T12"), created_by: adminId })
      .select("id")
      .single()
  );
  await must(
    db.from("attendances").upsert(
      attending.map((id) => ({ event_id: row.id, user_id: id, status: "attending" })),
      { onConflict: "event_id,user_id" }
    )
  );
  return row.id;
}

async function guest(eventId, name) {
  return (await must(db.from("event_guests").insert({ event_id: eventId, display_name: name, created_by: adminId }).select("id").single())).id;
}

async function session(eventId, players, games, { confirm = false, ownGoals = {} } = {}) {
  const row = await must(
    db
      .from("match_sessions")
      .insert({
        event_id: eventId,
        session_no: 1,
        created_by: adminId,
        team_count: 2,
        rev1_opponent_own_goals: ownGoals.rev1 ?? 0,
        rev2_opponent_own_goals: ownGoals.rev2 ?? 0,
      })
      .select("id")
      .single()
  );
  await must(
    db.from("match_session_players").insert(
      players.map(([p, team, goals, assists]) => ({
        session_id: row.id,
        ...(p.guest ? { user_id: null, guest_id: p.guest } : { user_id: p, guest_id: null }),
        team,
        goals,
        assists,
      }))
    )
  );
  await must(
    db.from("match_games").insert(
      games.map(([a, b, gk1, gk2], index) => ({
        session_id: row.id,
        game_no: index + 1,
        team_a: "rev1",
        team_b: "rev2",
        score_a: a,
        score_b: b,
        rev1_gk_id: gk1,
        rev2_gk_id: gk2,
      }))
    )
  );
  if (confirm) {
    await must(db.from("match_sessions").update({ status: "confirmed", confirmed_by: adminId, confirmed_at: new Date().toISOString() }).eq("id", row.id));
  }
  return row.id;
}

// 1日目: ゲスト 佐藤・田中。確定済み
const day1 = await event("確認用 練習1", "2026-11-01T10:00:00+09:00", m);
const sato1 = await guest(day1, "佐藤");
await guest(day1, "田中");
await session(
  day1,
  [[m[0], "rev1", 3, 0], [m[1], "rev1", 1, 2], [m[2], "rev1", 0, 1], [{ guest: sato1 }, "rev1", 1, 0], [m[3], "rev2", 2, 1], [m[4], "rev2", 1, 1], [m[5], "rev2", 0, 0]],
  [[2, 1, m[2], m[5]], [2, 0, m[1], m[5]], [1, 2, m[2], m[4]]],
  { confirm: true }
);

// 2日目: ゲスト 佐藤・鈴木。確定済み
const day2 = await event("確認用 練習2", "2026-11-15T10:00:00+09:00", m.slice(0, 8));
await guest(day2, "佐藤");
await guest(day2, "鈴木");
await session(
  day2,
  [[m[0], "rev1", 1, 1], [m[6], "rev1", 2, 0], [m[2], "rev1", 0, 1], [m[3], "rev2", 1, 0], [m[7], "rev2", 2, 2], [m[5], "rev2", 0, 1]],
  [[2, 1, m[2], m[5]], [1, 2, m[6], m[5]]],
  { confirm: true }
);

// 3日目（今日の活動）: ゲスト 佐藤だけ登録済み。下書きで、合計が合っていない
const day3 = await event("確認用 練習3", "2026-12-06T10:00:00+09:00", m.slice(0, 8));
const sato3 = await guest(day3, "佐藤");
await session(
  day3,
  // REV1: スコア合計 5 / ゴール 4（1点足りない）/ REV2: スコア 3 / ゴール 3、アシスト 4（ゴールより多い）
  [[m[0], "rev1", 2, 1], [m[1], "rev1", 1, 1], [{ guest: sato3 }, "rev1", 1, 0], [m[3], "rev2", 2, 2], [m[4], "rev2", 1, 2]],
  [[3, 1, m[1], m[4]], [2, 2, m[0], m[3]]]
);

// MVP投票（1日目）
const votes = [
  [m[1], m[0], 3], [m[1], m[3], 2], [m[1], m[4], 1],
  [m[2], m[0], 3], [m[2], m[3], 2], [m[2], m[1], 1],
  [m[5], m[3], 3], [m[5], m[0], 2], [m[5], m[4], 1],
  [m[6], m[4], 3], [m[6], m[1], 2], [m[6], m[2], 1],
];
await must(db.from("mvp_votes").insert(votes.map(([voter, votee, points]) => ({ event_id: day1, voter_id: voter, votee_id: votee, points }))));

await must(db.from("app_settings").update({ stats_visible_to_members: true }).eq("id", true));

console.log(JSON.stringify({ season: season.id, day1, day2, day3 }));
