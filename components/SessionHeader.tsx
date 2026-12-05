import { connection } from "next/server";
import { auth } from "@/auth";
import Header from "@/components/Header";
import type { HeaderUser } from "@/components/AuthLinks";
import { signOutAction } from "@/lib/auth-actions";
import { addDueReminders, getUnreadCount } from "@/lib/notifications";

// Reads the signed-in user on each request and passes them to the Header.
// The layout must render this inside <Suspense>, because reading the
// session uses request data, which Cache Components cannot prerender.
export default async function SessionHeader() {
  // Wait for a real request before auth(): Auth.js re-encrypts the session
  // cookie with a random value, which isn't allowed during prerendering.
  await connection();

  const session = await auth();

  const user: HeaderUser | null = session?.user?.id
    ? { name: session.user.name, email: session.user.email }
    : null;

  const userId = session?.user?.id;
  const unreadCount = userId ? await countUnread(userId) : 0;

  return (
    <Header
      user={user}
      signOutAction={signOutAction}
      unreadCount={unreadCount}
    />
  );
}

// Adds any due-date reminders first, so they're included in the count.
// A failure shouldn't break the header on every page, so fall back to 0.
async function countUnread(userId: string): Promise<number> {
  try {
    await addDueReminders(userId);
    return await getUnreadCount(userId);
  } catch (error) {
    console.error("Unread notification count failed:", error);
    return 0;
  }
}
