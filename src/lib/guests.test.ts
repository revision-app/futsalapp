import { describe, expect, it } from "vitest";
import { countGuestAttendance, normalizeGuestName, pastGuestNames, withRanks } from "@/lib/guests";

describe("normalizeGuestName", () => {
  it("treats full-width / extra spaces as the same name", () => {
    expect(normalizeGuestName("　田中　 太郎 ")).toBe("田中 太郎");
    expect(normalizeGuestName("ＴＡＮＡＫＡ")).toBe("TANAKA");
  });
});

describe("pastGuestNames", () => {
  const guests = [
    { display_name: "佐藤", created_at: "2026-10-01T00:00:00Z" },
    { display_name: "田中", created_at: "2026-11-01T00:00:00Z" },
    { display_name: "佐藤 ", created_at: "2026-11-15T00:00:00Z" },
    { display_name: "鈴木", created_at: "2026-09-01T00:00:00Z" },
  ];

  it("lists each name once, most recent first", () => {
    expect(pastGuestNames(guests)).toEqual(["佐藤", "田中", "鈴木"]);
  });

  it("leaves out guests already added to this event", () => {
    expect(pastGuestNames(guests, ["田中"])).toEqual(["佐藤", "鈴木"]);
  });
});

describe("countGuestAttendance", () => {
  it("counts distinct events per guest name, most first", () => {
    const rows = countGuestAttendance([
      { display_name: "佐藤", event_id: "e1" },
      { display_name: "佐藤", event_id: "e2" },
      { display_name: "佐藤 ", event_id: "e3" },
      { display_name: "田中", event_id: "e1" },
      { display_name: "鈴木", event_id: "e2" },
      { display_name: "鈴木", event_id: "e3" },
    ]);
    expect(rows.map((row) => [row.name, row.days])).toEqual([
      ["佐藤", 3],
      ["鈴木", 2],
      ["田中", 1],
    ]);
  });
});

describe("withRanks", () => {
  it("gives tied values the same rank", () => {
    expect(withRanks([{ v: 5 }, { v: 5 }, { v: 3 }, { v: 1 }], (row) => row.v).map((row) => row.rank)).toEqual([1, 1, 3, 4]);
  });
});
