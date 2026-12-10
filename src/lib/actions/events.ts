"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { dateTimeLocalToUtcIso } from "@/lib/dates";
import { normalizeGuestName } from "@/lib/guests";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EventType } from "@/lib/types";

function getString(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function getEventTimeRange(formData: FormData): { start: string; end: string } {
  const start = dateTimeLocalToUtcIso(getString(formData, "event_date"));
  const end = dateTimeLocalToUtcIso(getString(formData, "end_date"));

  if (new Date(end).getTime() <= new Date(start).getTime()) {
    throw new Error("終了日時は開始日時より後にしてください。");
  }

  return { start, end };
}

async function createPendingAttendances(eventId: string) {
  const admin = createAdminClient();
  const { data: members, error } = await admin
    .from("profiles")
    .select("id")
    .eq("is_active", true);

  if (error) throw new Error(error.message);

  const rows = (members ?? []).map((member) => ({
    event_id: eventId,
    user_id: member.id,
    status: "pending",
  }));

  if (rows.length > 0) {
    const { error: attendanceError } = await admin
      .from("attendances")
      .upsert(rows, { onConflict: "event_id,user_id" });
    if (attendanceError) throw new Error(attendanceError.message);
  }
}

export async function createEventAction(formData: FormData) {
  const currentUser = await requireAdmin();
  const admin = createAdminClient();
  const timeRange = getEventTimeRange(formData);

  const { data, error } = await admin
    .from("events")
    .insert({
      season_id: getString(formData, "season_id"),
      title: getString(formData, "title"),
      event_type: getString(formData, "event_type") as EventType,
      location: getString(formData, "location"),
      event_date: timeRange.start,
      end_date: timeRange.end,
      created_by: currentUser.id,
    })
    .select("id")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Failed to create event.");

  await createPendingAttendances(data.id);
  revalidatePath("/events");
  redirect(`/events/${data.id}`);
}

export async function updateEventAction(formData: FormData) {
  await requireAdmin();
  const eventId = getString(formData, "event_id");
  const admin = createAdminClient();
  const timeRange = getEventTimeRange(formData);

  const { error } = await admin
    .from("events")
    .update({
      season_id: getString(formData, "season_id"),
      title: getString(formData, "title"),
      event_type: getString(formData, "event_type") as EventType,
      location: getString(formData, "location"),
      event_date: timeRange.start,
      end_date: timeRange.end,
    })
    .eq("id", eventId);

  if (error) throw new Error(error.message);

  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
  redirect(`/events/${eventId}`);
}

export async function createEventGuestAction(formData: FormData) {
  const currentUser = await requireAdmin();
  const eventId = getString(formData, "event_id");
  // 過去のゲストから選んだときも、新しく入力したときも同じ書き方にそろえる
  const displayName = normalizeGuestName(getString(formData, "display_name"));

  if (!displayName) {
    redirect(`/events/${eventId}?error=${encodeURIComponent("ゲスト名を入力してください。")}`);
  }

  const admin = createAdminClient();
  const { error } = await admin.from("event_guests").insert({
    event_id: eventId,
    display_name: displayName,
    created_by: currentUser.id,
  });

  if (error) {
    redirect(`/events/${eventId}?error=${encodeURIComponent("ゲストを追加できませんでした。同じ名前が既に登録されている可能性があります。")}`);
  }

  revalidatePath(`/events/${eventId}`);
  revalidatePath(`/events/${eventId}/matches`);
}

export async function deleteEventAction(formData: FormData) {
  await requireAdmin();
  const eventId = getString(formData, "event_id");
  const admin = createAdminClient();

  const { error } = await admin.from("events").delete().eq("id", eventId);
  if (error) throw new Error(error.message);

  revalidatePath("/events");
  redirect("/events");
}
