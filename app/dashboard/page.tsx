import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import StatusBadge from "@/components/StatusBadge";
import {
  getRequestsByBorrower,
  getRequestsForOwner,
} from "@/lib/borrow-requests";
import { getCurrentUserId } from "@/lib/current-user";
import { describeNotification, formatDate, timeAgo } from "@/lib/format";
import { getCategories, getItemsByOwner } from "@/lib/items";
import {
  addDueReminders,
  getNotifications,
  getUnreadCount,
} from "@/lib/notifications";
import type { RequestStatus } from "@/lib/types";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "An overview of your listings, borrow requests, and notifications.",
};

// How many rows each section previews; the full lists live on their own pages.
const PREVIEW_LIMIT = 3;

export default function DashboardPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex-1 bg-stone-50 text-stone-900"
    >
      <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 md:py-12">
        <header>
          <h1 className="text-3xl font-extrabold md:text-4xl">Dashboard</h1>
          <p className="mt-2 text-stone-600">
            Your items, borrowing activity, and notifications at a glance.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <DashboardSection
            id="my-items"
            title="My Items"
            linkHref="/dashboard/lending"
            linkLabel="Manage my items"
          >
            <Suspense
              fallback={<SectionSkeleton label="Loading your items…" />}
            >
              <MyItems />
            </Suspense>
          </DashboardSection>

          <DashboardSection
            id="sent-requests"
            title="Requests I've Sent"
            linkHref="/dashboard/requests"
            linkLabel="View all sent requests"
          >
            <Suspense
              fallback={<SectionSkeleton label="Loading your sent requests…" />}
            >
              <SentRequests />
            </Suspense>
          </DashboardSection>

          <DashboardSection
            id="received-requests"
            title="Requests I've Received"
            linkHref="/dashboard/requests"
            linkLabel="Manage received requests"
          >
            <Suspense
              fallback={
                <SectionSkeleton label="Loading requests for your items…" />
              }
            >
              <ReceivedRequests />
            </Suspense>
          </DashboardSection>

          <DashboardSection
            id="notifications"
            title="Notifications"
            linkHref="/dashboard/notifications"
            linkLabel="View all notifications"
          >
            <Suspense
              fallback={<SectionSkeleton label="Loading your notifications…" />}
            >
              <NotificationsPreview />
            </Suspense>
          </DashboardSection>
        </div>
      </div>
    </main>
  );
}

interface DashboardSectionProps {
  id: string;
  title: string;
  linkHref: string;
  linkLabel: string;
  children: ReactNode;
}

// One dashboard card: a heading, its content, and a link to the page where
// that activity is managed. The dashboard itself only displays data.
function DashboardSection({
  id,
  title,
  linkHref,
  linkLabel,
  children,
}: DashboardSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
    >
      <h2 id={headingId} className="text-2xl font-bold">
        {title}
      </h2>
      <div className="mt-4 flex-1">{children}</div>
      <Link
        href={linkHref}
        className="mt-4 inline-flex min-h-11 items-center self-start rounded-lg font-semibold text-emerald-800 underline-offset-4 hover:text-emerald-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        {linkLabel}
      </Link>
    </section>
  );
}

// The signed-in user's id. proxy.ts already sends signed-out visitors to
// /login; this is a second check in case the page is reached another way.
async function requireUserId(): Promise<string> {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");
  return userId;
}

async function MyItems() {
  const userId = await requireUserId();

  // Load the listings and the category names together, the same way
  // /dashboard/lending does. Items only store a category id.
  const [items, categories] = await Promise.all([
    getItemsByOwner(userId),
    getCategories(),
  ]);

  if (items.length === 0) {
    return (
      <EmptyState>
        You haven&apos;t listed anything to lend yet.{" "}
        <Link
          href="/dashboard/lending/new"
          className="font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-900"
        >
          List your first item
        </Link>{" "}
        to start sharing with your neighbors.
      </EmptyState>
    );
  }

  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  // Already sorted newest first by the query, so the first few are the latest.
  const recent = items.slice(0, PREVIEW_LIMIT);

  return (
    <>
      <ul className="divide-y divide-stone-200">
        {recent.map((item) => (
          <li key={item.id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{item.title}</h3>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  item.isAvailable
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-stone-100 text-stone-600"
                }`}
              >
                {item.isAvailable ? "Available" : "Unavailable"}
              </span>
            </div>
            <p className="mt-1 text-sm text-stone-600">
              Category: {categoryNames.get(item.categoryId) ?? "Unknown"}
            </p>
          </li>
        ))}
      </ul>
      {items.length > recent.length && (
        <p className="mt-3 text-sm text-stone-600">
          Showing {recent.length} of {items.length} items.
        </p>
      )}
    </>
  );
}

async function SentRequests() {
  const userId = await requireUserId();
  const requests = await getRequestsByBorrower(userId);

  if (requests.length === 0) {
    return (
      <EmptyState>
        You haven&apos;t asked to borrow anything yet. When you do, you can
        follow its status here.
      </EmptyState>
    );
  }

  // Already sorted newest first by the query, so the first few are the latest.
  return (
    <RequestPreviewList
      total={requests.length}
      requests={requests.slice(0, PREVIEW_LIMIT).map((request) => ({
        ...request,
        person: `Lent by ${request.ownerName}`,
      }))}
    />
  );
}

async function ReceivedRequests() {
  const userId = await requireUserId();
  const requests = await getRequestsForOwner(userId);

  if (requests.length === 0) {
    return (
      <EmptyState>
        Nobody has asked to borrow your items yet. New requests will show up
        here.
      </EmptyState>
    );
  }

  // The query lists pending requests first (they need an answer), then newest.
  const pendingCount = requests.filter(
    (request) => request.status === "pending",
  ).length;

  return (
    <>
      {pendingCount > 0 && (
        <p className="mb-3 text-sm font-semibold text-amber-900">
          {pendingCount === 1
            ? "1 request is waiting for your answer."
            : `${pendingCount} requests are waiting for your answer.`}
        </p>
      )}
      <RequestPreviewList
        total={requests.length}
        requests={requests.slice(0, PREVIEW_LIMIT).map((request) => ({
          ...request,
          person: `Requested by ${request.borrowerName}`,
        }))}
      />
    </>
  );
}

// What a request row shows. Sent and received requests both have these fields,
// plus a sentence naming the other person ("Lent by …" or "Requested by …").
interface RequestPreview {
  id: string;
  itemTitle: string;
  status: RequestStatus;
  startDate: string;
  dueDate: string;
  person: string;
}

// A short, read-only list of requests: item, person, dates, and status.
function RequestPreviewList({
  requests,
  total,
}: {
  requests: RequestPreview[];
  total: number;
}) {
  return (
    <>
      <ul className="divide-y divide-stone-200">
        {requests.map((request) => (
          <li key={request.id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{request.itemTitle}</h3>
              <StatusBadge status={request.status} />
            </div>
            <p className="mt-1 text-sm text-stone-600">{request.person}</p>
            <p className="mt-1 text-sm">
              <time dateTime={request.startDate}>
                {formatDate(request.startDate)}
              </time>
              {" – "}
              <time dateTime={request.dueDate}>
                {formatDate(request.dueDate)}
              </time>
            </p>
          </li>
        ))}
      </ul>
      {total > requests.length && (
        <p className="mt-3 text-sm text-stone-600">
          Showing {requests.length} of {total} requests.
        </p>
      )}
    </>
  );
}

async function NotificationsPreview() {
  const userId = await requireUserId();

  // Add any due-date reminders first, so they're listed and counted here just
  // like in the header and the notification center. addDueReminders is wrapped
  // in React's cache(), so it runs only once per request even though the
  // header calls it too.
  await addDueReminders(userId);

  // The two queries don't depend on each other, so run them at the same time.
  const [notifications, unreadCount] = await Promise.all([
    getNotifications(userId),
    getUnreadCount(userId),
  ]);

  if (notifications.length === 0) {
    return (
      <EmptyState>
        You don&apos;t have any notifications yet. Requests, approvals, and
        due-date reminders will show up here.
      </EmptyState>
    );
  }

  const recent = notifications.slice(0, PREVIEW_LIMIT);
  const now = new Date();

  return (
    <>
      <p className="mb-3 text-sm font-semibold">
        {unreadCount === 0
          ? "No unread notifications."
          : unreadCount === 1
            ? "1 unread notification."
            : `${unreadCount} unread notifications.`}
      </p>
      <ul className="divide-y divide-stone-200">
        {recent.map((notification) => (
          <li key={notification.id} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className={notification.isRead ? "" : "font-semibold"}>
                {describeNotification(notification)}
              </p>
              {!notification.isRead && (
                <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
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
    </>
  );
}

// Shown when a section has nothing to display.
function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-stone-600">
      {children}
    </p>
  );
}

// Placeholder rows while a section's data loads. role="status" makes screen
// readers announce the label; motion-safe skips the pulse for users who
// turned off animations.
function SectionSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="h-14 rounded-lg bg-stone-100 motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}
