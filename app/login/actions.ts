"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function sendMagicLink(formData: FormData) {
  const email = (formData.get("email") as string | null)?.trim();
  if (!email) redirect("/login?error=Please enter your email address.");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/callback` },
  });

  if (error) {
    // A rate-limited resend still means a still-valid code was sent moments
    // ago — send the user to the code entry screen instead of a dead end.
    const isRateLimit = error.code === "over_email_send_rate_limit" || /security purposes/i.test(error.message);
    const query = isRateLimit
      ? `sent=${encodeURIComponent(email)}&error=${encodeURIComponent(error.message)}`
      : `error=${encodeURIComponent(error.message)}`;
    redirect(`/login?${query}`);
  }
  redirect(`/login?sent=${encodeURIComponent(email)}`);
}

export async function verifyCode(formData: FormData) {
  const email = (formData.get("email") as string | null)?.trim();
  const token = (formData.get("token") as string | null)?.trim();
  if (!email || !token) redirect("/login?error=Please enter the code from your email.");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });

  if (error) redirect(`/login?sent=${encodeURIComponent(email)}&error=${encodeURIComponent(error.message)}`);
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}
