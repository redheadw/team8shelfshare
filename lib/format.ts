// Turns data into text for display. Pure functions with no database access,
// so they're safe to use in Server and Client Components.
import type { UserNotification } from "./types";

// "2026-11-21" = "Nov 21, 2026" (parsed as UTC so the day never shifts)
export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

// "just now", "5 minutes ago", "3 hours ago", "yesterday", "4 days ago"
export function timeAgo(date: Date, now: Date): string {
  const minutes = Math.round((date.getTime() - now.getTime()) / 60_000);
  if (minutes > -1) return "just now";
  if (minutes > -60) return relativeTime.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relativeTime.format(hours, "hour");
  return relativeTime.format(Math.round(hours / 24), "day");
}

// One sentence per notification type. TypeScript checks that every type in
// NotificationType has a case, so adding a type without text is an error.
export function describeNotification(n: UserNotification): string {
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
