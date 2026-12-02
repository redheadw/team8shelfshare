import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Runs before matching requests reach a page. Visitors without a valid
// session are sent to /login, with the page they wanted saved in callbackUrl.
// Pages still check auth themselves; this is a fast first check.
export const proxy = auth((request) => {
  if (!request.auth?.user?.id) {
    // Remember the page they wanted, so login can send them back to it.
    const loginUrl = new URL("/login", request.nextUrl);
    loginUrl.searchParams.set(
      "callbackUrl",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(loginUrl);
  }
});

// Only run the proxy on member-only pages.
export const config = {
  matcher: ["/dashboard/:path*", "/profile/:path*"],
};
