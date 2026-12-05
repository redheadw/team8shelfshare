import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUserId } from "@/lib/current-user";
import { addDueReminders, getNotifications } from "@/lib/notifications";
import type { UserNotification } from "@/lib/types";
import { markAllReadAction } from "./actions";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Borrowing activity that needs your attention.",
};

// The heading is sent right away; the list streams in when the query finishes.
export default function NotificationsPage() {
  return (
    <main id="main-content" className="flex-1 bg-stone-50 text-stone-900">
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6 md:py-12">
        <header>
          <h1 className="text-3xl font-extrabold md:text-4xl">Notifications</h1>
          <p className="mt-2 text-stone-600">
            Borrowing activity that needs your attention.
          </p>
        </header>

        <Suspense
          fallback={<p className="text-stone-600">Loading notifications…</p>}
        >
          <NotificationList />
        </Suspense>
      </div>
    </main>
  );
}

async function NotificationList() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  await addDueReminders(userId);
  const notifications = await getNotifications(userId);

  if (notifications.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-stone-600">
        You&apos;re all caught up. New borrowing activity will show up here.
      </p>
    );
  }

  const hasUnread = notifications.some((n) => !n.isRead);
  const now = new Date();

  return (
    <div className="space-y-4">
      {hasUnread && (
        <form action={markAllReadAction}>
          <button
            type="submit"
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Mark all as read
          </button>
        </form>
      )}

      <ul className="space-y-3">
        {notifications.map((notification) => (
          <li
            key={notification.id}
            className={`rounded-2xl border p-5 shadow-sm ${
              notification.isRead
                ? "border-stone-200 bg-white"
                : "border-emerald-700 bg-emerald-50"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p>{describeNotification(notification)}</p>
              {!notification.isRead && (
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  New
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-stone-600">
              <time dateTime={notification.createdAt.toISOString()}>
                {timeAgo(notification.createdAt, now)}
              </time>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// One sentence per notification type. TypeScript checks that every type in
// NotificationType has a case, so adding a type without text is an error.
function describeNotification(n: UserNotification): string {
  switch (n.type) {
    case "request_received":
      return `${n.borrowerName} asked to borrow your ${n.itemTitle} (${formatDate(n.startDate)} - ${formatDate(n.dueDate)}).`;
    case "request_approved":
      return `${n.ownerName} approved your request to borrow the ${n.itemTitle}. Pick-up is ${formatDate(n.startDate)}.`;
    case "request_declined":
      return `${n.ownerName} declined your request to borrow the ${n.itemTitle}.`;
    case "due_soon":
      return `Reminder: the ${n.itemTitle} is due back to ${n.ownerName} on ${formatDate(n.dueDate)}.`;
    case "due_today":
      return `The ${n.itemTitle} is due back to ${n.ownerName} today.`;
    case "overdue":
      return `The ${n.itemTitle} was due back to ${n.ownerName} on ${formatDate(n.dueDate)}. Please return it soon.`;
  }
}

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

// "just now", "5 minutes ago", "3 hours ago", "yesterday", "4 days ago"
function timeAgo(date: Date, now: Date): string {
  const minutes = Math.round((date.getTime() - now.getTime()) / 60_000);
  if (minutes > -1) return "just now";
  if (minutes > -60) return relativeTime.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relativeTime.format(hours, "hour");
  return relativeTime.format(Math.round(hours / 24), "day");
}

// "2026-11-21" = "Nov 21, 2026" (parsed as UTC so the day never shifts)
function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
