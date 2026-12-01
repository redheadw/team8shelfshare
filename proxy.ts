import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Runs before matching requests reach a page. Visitors without a valid
// session are sent to /login. Pages still check auth themselves. This is a fast first check.
export const proxy = auth((request) => {
  if (!request.auth?.user?.id) {
    return NextResponse.redirect(new URL("/login", request.nextUrl));
  }
});

// Only run the proxy on member-only pages.
export const config = {
  matcher: ["/dashboard/:path*", "/profile/:path*"],
};
