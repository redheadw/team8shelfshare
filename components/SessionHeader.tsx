import { connection } from "next/server";
import { auth } from "@/auth";
import Header from "@/components/Header";
import type { HeaderUser } from "@/components/AuthLinks";
import { signOutAction } from "@/lib/auth-actions";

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

  return <Header user={user} signOutAction={signOutAction} />;
}
