import type { Metadata } from "next";
import type { ReactNode } from "react";

// The register page is a Client Component, which can't export metadata,
// so the title and description for /register live in this layout instead.
export const metadata: Metadata = {
  title: "Create an Account",
  description:
    "Join ShelfShare to borrow what you need and share what you have with your Lake Valley neighbors.",
};

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return children;
}
