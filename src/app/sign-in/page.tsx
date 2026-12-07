import { AuthForm } from "@/features/auth/components/auth-form";

interface SignInPageProps {
  searchParams: Promise<{ "password-reset"?: string }>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { "password-reset": passwordReset } = await searchParams;

  const googleAuthEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <AuthForm
      googleAuthEnabled={googleAuthEnabled}
      mode="sign-in"
      passwordReset={passwordReset === "1"}
    />
  );
}
