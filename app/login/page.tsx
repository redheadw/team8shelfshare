import { Suspense } from "react";
import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to ShelfShare to borrow and lend items with your Lake Valley neighbors.",
};

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    callbackUrl?: string | string[];
  }>;
};

const DEFAULT_REDIRECT = "/profile";

// Where to go after signing in. Only paths on this site are allowed
// ("/dashboard/requests"), never another website ("https://evil.example",
// "//evil.example", or "/\evil.example"), so a crafted login link can't
// send someone to a fake page after they sign in.
function getSafeRedirect(callbackUrl: string | string[] | undefined): string {
  if (
    typeof callbackUrl === "string" &&
    callbackUrl.startsWith("/") &&
    !callbackUrl.startsWith("//") &&
    !callbackUrl.startsWith("/\\")
  ) {
    return callbackUrl;
  }

  return DEFAULT_REDIRECT;
}

// The login URL with an error code, keeping the destination for the next try.
function loginUrlWithError(error: string, redirectTo: string): string {
  const params = new URLSearchParams({ error, callbackUrl: redirectTo });
  return `/login?${params.toString()}`;
}

// Login form reads the URL parameters inside Suspense.
async function LoginForm({ searchParams }: LoginPageProps) {
  const { error, callbackUrl } = await searchParams;
  const redirectTo = getSafeRedirect(callbackUrl);

  async function login(formData: FormData) {
    "use server";

    // Required fields: stop before signIn if either one is missing or blank.
    const email = formData.get("email");
    const password = formData.get("password");

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      redirect(loginUrlWithError("missing", redirectTo));
    }

    try {
      await signIn("credentials", {
        email: email.trim(),
        password,
        redirectTo,
      });
    } catch (error) {
      if (error instanceof AuthError) {
        redirect(loginUrlWithError("invalid", redirectTo));
      }

      throw error;
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-md px-6 py-12"
    >
      <h1 className="text-3xl font-bold text-brand">Welcome to ShelfShare</h1>

      <p className="mt-3 text-muted">
        Sign in to share and borrow items in Lake Valley.
      </p>

      <form action={login} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="block font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="mt-2 w-full rounded-lg border border-stone-500 p-3"
          />
        </div>

        <div>
          <label htmlFor="password" className="block font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="mt-2 w-full rounded-lg border border-stone-500 p-3"
          />
        </div>

        {error && (
          <p role="alert" className="text-red-800">
            {error === "missing"
              ? "Enter your email and password."
              : "Invalid email or password."}
          </p>
        )}

        <button
          type="submit"
          className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark"
        >
          Sign In
        </button>
      </form>

      <p className="mt-6 text-center">
        New to ShelfShare?{" "}
        <a href="/register" className="font-semibold text-brand underline">
          Create an account
        </a>
      </p>
    </main>
  );
}

// Suspense allows Next.js to handle dynamic search parameters.
export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <Suspense fallback={<p className="p-8">Loading login...</p>}>
      <LoginForm searchParams={searchParams} />
    </Suspense>
  );
}
