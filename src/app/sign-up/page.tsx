import { connection } from "next/server";
import { AuthForm } from "@/features/auth/components/auth-form";

export default async function SignUpPage() {
  await connection();

  const googleAuthEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return <AuthForm googleAuthEnabled={googleAuthEnabled} mode="sign-up" />;
}
