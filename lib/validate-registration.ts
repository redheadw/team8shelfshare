import type { NewRegistration, RegistrationErrors } from "./types";

// Shared by the register form (instant feedback in the browser) and the API
// route (the real check — anyone can skip the form and call the API directly).

export const MAX_NAME_LENGTH = 100; // users.name is VARCHAR(100)
export const MAX_EMAIL_LENGTH = 255; // users.email is VARCHAR(255)
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after 72 bytes

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type RegistrationResult =
  | { ok: true; data: NewRegistration }
  | { ok: false; errors: RegistrationErrors };

/**
 * Checks a registration and returns either the cleaned-up data (trimmed name,
 * lowercase email) or an error message per invalid field.
 */
export function validateRegistration(
  input: Partial<Record<keyof NewRegistration, unknown>>,
): RegistrationResult {
  const errors: RegistrationErrors = {};

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!name) {
    errors.name = "Enter your name.";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
  }

  if (!email) {
    errors.email = "Enter your email address.";
  } else if (email.length > MAX_EMAIL_LENGTH) {
    errors.email = `Email must be ${MAX_EMAIL_LENGTH} characters or fewer.`;
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address, like name@example.com.";
  }

  if (!password) {
    errors.password = "Enter a password.";
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    errors.password = "Password is too long. Please choose a shorter password.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, data: { name, email, password } };
}
