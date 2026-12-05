"use server";

import { refresh } from "next/cache";
import { getCurrentUserId } from "@/lib/current-user";
import { markAllNotificationsRead } from "@/lib/notifications";

// Called by the "Mark all as read" button on the notifications page.
export async function markAllReadAction(): Promise<void> {
  const userId = await getCurrentUserId();
  if (!userId) return;

  await markAllNotificationsRead(userId);

  // Re-render the page and the header so the list and the unread count update.
  refresh();
}
