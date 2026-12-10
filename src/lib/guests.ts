import type { EventGuest } from "@/lib/types";

/**
 * ゲストは活動ごとに登録する（event_guests）。別の活動の同じ人は、名前で同一人物とみなす。
 * 全角/半角や前後・連続の空白の違いは同じ名前として扱う。
 */
export function normalizeGuestName(name: string): string {
  return name.normalize("NFKC").replace(/\s+/g, " ").trim();
}

/** 過去に登録したゲスト名（新しく来た順、重複なし）。excludeNames に含まれる名前は除く */
export function pastGuestNames(
  guests: Array<Pick<EventGuest, "display_name" | "created_at">>,
  excludeNames: string[] = []
): string[] {
  const excluded = new Set(excludeNames.map(normalizeGuestName));
  const seen = new Set<string>();
  const names: string[] = [];
  for (const guest of [...guests].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const name = normalizeGuestName(guest.display_name);
    if (!name || seen.has(name) || excluded.has(name)) continue;
    seen.add(name);
    names.push(name);
  }
  return names;
}

export type GuestAttendance = { name: string; days: number };

/** ゲストの出席日数（ゲストとして登録された活動の数）。多い順、同数は名前順 */
export function countGuestAttendance(guests: Array<Pick<EventGuest, "display_name" | "event_id">>): GuestAttendance[] {
  const eventsByName = new Map<string, Set<string>>();
  for (const guest of guests) {
    const name = normalizeGuestName(guest.display_name);
    if (!name) continue;
    const events = eventsByName.get(name) ?? new Set<string>();
    events.add(guest.event_id);
    eventsByName.set(name, events);
  }
  return [...eventsByName.entries()]
    .map(([name, events]) => ({ name, days: events.size }))
    .sort((a, b) => b.days - a.days || a.name.localeCompare(b.name, "ja"));
}

/** 同じ値は同じ順位（1, 1, 3, ...） */
export function withRanks<T>(rows: T[], getValue: (row: T) => number): Array<T & { rank: number }> {
  let previous: number | null = null;
  let previousRank = 0;
  return rows.map((row, index) => {
    const value = getValue(row);
    const rank = previous === value ? previousRank : index + 1;
    previous = value;
    previousRank = rank;
    return { ...row, rank };
  });
}
