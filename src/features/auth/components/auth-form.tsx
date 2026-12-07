"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { SiteFooter } from "@/shared/components/homepage/site-footer";
import { SiteHeader } from "@/shared/components/homepage/site-header";
import styles from "./auth-form.module.css";

type AuthMode = "sign-in" | "sign-up";

export function AuthForm({
  mode,
  passwordReset = false,
  googleAuthEnabled,
}: {
  mode: AuthMode;
  passwordReset?: boolean;
  googleAuthEnabled: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    passwordReset ? "Your password was updated. Sign in with the new password." : "",
  );
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isSignUp = mode === "sign-up";

  async function handleGoogleSignIn() {
    setError("");
    setMessage("");
    setIsGoogleSubmitting(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/account",
        errorCallbackURL: isSignUp ? "/sign-up" : "/sign-in",
      });

      if (result.error) {
        setError("We couldn't sign you in with Google. Please try again.");
        setIsGoogleSubmitting(false);
      }
    } catch {
      setError("We couldn't sign you in with Google. Please try again.");
      setIsGoogleSubmitting(false);
    }
  }

  async function resendVerificationEmail() {
    const email = submittedEmail;
    if (!email) {
      setError("Enter your email address first.");
      return;
    }

    setError("");
    setMessage("");
    setIsResending(true);
    try {
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: "/account",
      });
      if (result.error) {
        setError("We couldn't send another verification email. Please try again.");
        return;
      }
      setMessage("A fresh verification email has been sent. Check your inbox.");
    } catch {
      setError("We couldn't send another verification email. Please try again.");
    } finally {
      setIsResending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    setSubmittedEmail(email);
    const password = String(formData.get("password") ?? "");

    try {
      if (isSignUp) {
        const name = String(formData.get("name") ?? "").trim();
        const confirmPassword = String(formData.get("confirmPassword") ?? "");

        if (!name) {
          setError("Enter your name.");
          return;
        }

        if (password !== confirmPassword) {
          setError("Your passwords don't match.");
          return;
        }

        const result = await authClient.signUp.email({
          name,
          email,
          password,
          callbackURL: "/account",
        });

        if (result.error) {
          setError("We couldn't create your account. Check your details and try again.");
          return;
        }

        setMessage(
          "Account created. Check your inbox for a verification link.",
        );
        return;
      }

      const result = await authClient.signIn.email({
        email,
        password,
        callbackURL: "/account",
      });

      if (result.error) {
        setError(
          "We couldn't sign you in. Check your details and, if needed, verify your email first.",
        );
        return;
      }

      router.replace("/account");
      router.refresh();
    } catch {
      setError("Authentication is temporarily unavailable. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <SiteHeader />
      <main className={styles.main}>
        <section aria-labelledby="auth-heading" className={styles.card}>
          <span className={styles.eyebrow}>EVENTPASS ACCOUNT</span>
          <h1 id="auth-heading">{isSignUp ? "Join the good plans." : "Welcome back."}</h1>
          <p className={styles.intro}>
            {isSignUp
              ? "Create an account to keep your event plans together."
              : "Sign in to pick up where your next plan begins."}
          </p>

          <form className={styles.form} onSubmit={handleSubmit}>
            {isSignUp && (
              <label className={styles.field}>
                <span>Your name</span>
                <input
                  autoComplete="name"
                  maxLength={80}
                  name="name"
                  required
                  type="text"
                />
              </label>
            )}
            <label className={styles.field}>
              <span>Email address</span>
              <input
                autoCapitalize="none"
                autoComplete="email"
                maxLength={254}
                name="email"
                required
                spellCheck={false}
                type="email"
              />
            </label>
            <label className={styles.field}>
              <span>Password</span>
              <span className={styles.passwordInput}>
                <input
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  maxLength={128}
                  minLength={isSignUp ? 12 : undefined}
                  name="password"
                  required
                  type={showPassword ? "text" : "password"}
                />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
              {isSignUp && (
                <span className={styles.hint}>Use at least 12 characters.</span>
              )}
            </label>
            {isSignUp && (
              <label className={styles.field}>
                <span>Confirm password</span>
                <span className={styles.passwordInput}>
                  <input
                    autoComplete="new-password"
                    maxLength={128}
                    minLength={12}
                    name="confirmPassword"
                    required
                    type={showPassword ? "text" : "password"}
                  />
                </span>
              </label>
            )}

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className={styles.success} role="status">
                {message}
              </p>
            )}

            <button className={styles.submitButton} disabled={isSubmitting} type="submit">
              {isSubmitting
                ? "Please wait..."
                : isSignUp
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          {googleAuthEnabled && (
            <>
              <div aria-hidden="true" className={styles.divider}>
                <span>OR</span>
              </div>
              <button
                className={styles.googleButton}
                disabled={isGoogleSubmitting || isSubmitting}
                onClick={handleGoogleSignIn}
                type="button"
              >
                {isGoogleSubmitting ? "Connecting to Google..." : "Continue with Google"}
              </button>
            </>
          )}

          {submittedEmail && (
            <button
              className={styles.secondaryLink}
              disabled={isResending}
              onClick={resendVerificationEmail}
              type="button"
            >
              {isResending ? "Sending verification email..." : "Resend verification email"}
            </button>
          )}

          {!isSignUp && (
            <Link className={styles.secondaryLink} href="/forgot-password">
              Forgot your password?
            </Link>
          )}
          <p className={styles.switchMode}>
            {isSignUp ? "Already have an account?" : "New to EventPass?"}{" "}
            <Link href={isSignUp ? "/sign-in" : "/sign-up"}>
              {isSignUp ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <p className={styles.privacyNote}>
            Email verification is required. If a link expires, signing in again
            sends a fresh one. Your password and session token are never shown.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
