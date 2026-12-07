"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import type { RegistrationErrors } from "@/lib/types";
import {
  MAX_EMAIL_LENGTH,
  MAX_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  validateRegistration,
} from "@/lib/validate-registration";
import { signIn } from "next-auth/react";

const inputClasses =
  "mt-2 w-full rounded-lg border border-stone-500 p-3 aria-invalid:border-red-700";

export default function RegisterPage() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<RegistrationErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    // 1. Check in the browser first for instant feedback.
    const formData = new FormData(event.currentTarget);
    const result = validateRegistration({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!result.ok) {
      setFieldErrors(result.errors);
      setFormError("Please fix the highlighted fields.");
      return;
    }

    // 2. Send the cleaned-up data to the API, which checks again and saves it.
    setFieldErrors({});
    setLoading(true);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      const data: { error?: string; fieldErrors?: RegistrationErrors } =
        await response.json();

      if (!response.ok) {
        setFieldErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "Registration failed.");
        return;
      }

      // 3. Account created: sign the new member in, then open their profile.
      const signInResult = await signIn("credentials", {
        email: result.data.email,
        password: result.data.password,
        redirect: false,
      });

      if (signInResult.error) {
        // The account exists, but automatic sign-in failed: sign in by hand.
        router.push("/login");
        return;
      }

      // Go to the profile, then re-render the layout so the header shows the new session.
      router.push("/profile");
      router.refresh();
    } catch {
      setFormError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto max-w-md px-6 py-12"
    >
      <h1 className="text-3xl font-bold text-brand">Join ShelfShare</h1>

      <p className="mt-3 text-muted">
        Create an account to share and borrow items in Lake Valley.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <div>
          <label htmlFor="name" className="block font-medium">
            Full Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            maxLength={MAX_NAME_LENGTH}
            required
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "name-error" : undefined}
            className={inputClasses}
          />
          <FieldError id="name-error" message={fieldErrors.name} />
        </div>

        <div>
          <label htmlFor="email" className="block font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={MAX_EMAIL_LENGTH}
            required
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={inputClasses}
          />
          <FieldError id="email-error" message={fieldErrors.email} />
        </div>

        <div>
          <label htmlFor="password" className="block font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={
              fieldErrors.password
                ? "password-hint password-error"
                : "password-hint"
            }
            className={inputClasses}
          />
          <p id="password-hint" className="mt-1 text-sm text-muted">
            At least {MIN_PASSWORD_LENGTH} characters.
          </p>
          <FieldError id="password-error" message={fieldErrors.password} />
        </div>

        {/* Screen readers announce changes inside an aria-live region. */}
        <div aria-live="polite" role="status">
          {formError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-red-800">
              {formError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </form>

      <p className="mt-6 text-center">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand underline">
          Sign In
        </Link>
      </p>
    </main>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-800">
      {message}
    </p>
  );
}
