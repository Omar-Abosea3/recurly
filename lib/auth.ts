export type ClerkLikeError = {
  errors?: Array<{
    code?: string;
    message?: string;
    longMessage?: string;
    meta?: { paramName?: string };
  }>;
  message?: string;
  status?: number;
};

type AnyErrors =
  | {
      fields?: unknown;
      global?: unknown;
    }
  | null
  | undefined;

const fieldNameMap: Record<string, string> = {
  email_address: "emailAddress",
  emailAddress: "emailAddress",
  identifier: "identifier",
  password: "password",
  code: "code",
  first_name: "firstName",
  last_name: "lastName",
};

export function getFieldError(errors: AnyErrors, field: string): string | undefined {
  const fields = (errors as any)?.fields as
    | Record<string, { message?: string; code?: string; longMessage?: string } | null | undefined>
    | null
    | undefined;
  if (!fields) return undefined;

  const messageFor = (value?: { message?: string; code?: string; longMessage?: string } | null) =>
    (value?.code ? friendlyCodeMessage(value.code) : undefined) ||
    value?.longMessage ||
    value?.message;

  const direct = messageFor(fields[field]);
  if (direct) return direct;

  // common aliases
  if (field === "emailAddress") {
    return messageFor(fields.emailAddress) || messageFor(fields.identifier) || messageFor(fields.email_address);
  }
  if (field === "identifier") {
    return messageFor(fields.identifier) || messageFor(fields.emailAddress) || messageFor(fields.email_address);
  }

  const snake = Object.keys(fieldNameMap).find((k) => fieldNameMap[k] === field);
  return snake ? messageFor(fields[snake]) : undefined;
}

export function getGlobalError(errors: AnyErrors): string | undefined {
  const global = (errors as any)?.global as
    | Array<{ message?: string; longMessage?: string; code?: string } | null>
    | null
    | undefined;
  if (global && global.length > 0) {
    const first = global[0];
    if (!first) return undefined;
    return first.longMessage || first.message || friendlyCodeMessage(first.code);
  }
  return undefined;
}

export function friendlyCodeMessage(code?: string): string | undefined {
  switch (code) {
    case "form_password_incorrect":
      return "That password doesn't match this account. Please try again.";
    case "form_identifier_not_found":
      return "We couldn't find an account with that email address.";
    case "form_password_pwned":
      return "This password has appeared in a data breach. Please choose a different one.";
    case "form_password_length_too_short":
      return "Your password is too short. Please use at least 8 characters.";
    case "form_code_incorrect":
      return "That code isn't correct. Please check and try again.";
    case "verification_expired":
      return "This code has expired. Request a new one to continue.";
    case "form_identifier_exists":
      return "An account with this email already exists. Try signing in instead.";
    case "too_many_requests":
    case "rate_limit_exceeded":
      return "Too many attempts right now. Please wait a moment and try again.";
    default:
      return undefined;
  }
}

export function extractErrorMessage(err: unknown): string {
  const e = err as ClerkLikeError | null | undefined;
  if (e?.errors && e.errors.length > 0) {
    const first = e.errors[0];
    return (
      friendlyCodeMessage(first.code) ||
      first.longMessage ||
      first.message ||
      "Something went wrong. Please try again."
    );
  }
  if (typeof e?.message === "string" && e.message) return e.message;
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validatePassword(password: string): string | undefined {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  return undefined;
}

export function validateEmail(email: string): string | undefined {
  if (!email.trim()) return "Email address is required.";
  if (!isValidEmail(email)) return "Enter a valid email address.";
  return undefined;
}

export function validateCode(code: string): string | undefined {
  const trimmed = code.trim();
  if (!trimmed) return "Verification code is required.";
  if (!/^\d{6}$/.test(trimmed)) return "Enter the 6-digit code from your email.";
  return undefined;
}
