"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleNotchIcon, SignInIcon } from "@phosphor-icons/react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInAdminAction } from "@/lib/actions/auth";

interface LoginErrors {
  email?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AdminLoginForm({ defaultEmail }: { defaultEmail: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedEmail = email.trim();
    const nextErrors: LoginErrors = {};

    if (!trimmedEmail) {
      nextErrors.email = "Email is required.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    } else if (password.length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError(null);
      return;
    }

    setErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      const result = await signInAdminAction({
        email: trimmedEmail,
        password,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          setErrors(result.fieldErrors);
        }
        setFormError(result.error);
        setIsSubmitting(false);
        return;
      }

      router.push(result.data.redirectTo);
      router.refresh();
    } catch {
      setFormError("Unable to sign in right now. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Input
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        required
        placeholder="admin@example.com"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
        }}
        error={errors.email}
        disabled={isSubmitting}
      />

      <Input
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
        placeholder="••••••••"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          if (errors.password) {
            setErrors((prev) => ({ ...prev, password: undefined }));
          }
        }}
        error={errors.password}
        disabled={isSubmitting}
      />

      {formError && <Alert variant="error">{formError}</Alert>}

      <Button
        type="submit"
        variant="primary"
        size="md"
        isLoading={isSubmitting}
        className="mt-2 w-full"
      >
        {isSubmitting ? (
          <>
            <CircleNotchIcon
              size={16}
              weight="bold"
              aria-hidden="true"
              className="animate-spin"
            />
            <span>Signing in...</span>
          </>
        ) : (
          <>
            <SignInIcon size={16} weight="bold" aria-hidden="true" />
            <span>Sign in</span>
          </>
        )}
      </Button>
    </form>
  );
}
