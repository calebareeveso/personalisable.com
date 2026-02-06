"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

// ── Add a new site ──────────────────────────────────────────────
export async function addSite(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const rawUrl = (formData.get("url") as string)?.trim();
  if (!rawUrl) return { error: "URL is required." };

  // Normalize
  let url = rawUrl;
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;

  // Validate
  try {
    new URL(url);
  } catch {
    return { error: "Invalid URL format." };
  }

  const { data, error } = await supabase
    .from("sites")
    .insert({ user_id: user.id, url })
    .select()
    .single();

  if (error) return { error: error.message };

  // redirect throws — never returns
  redirect(`/site/${data.id}`);
}

// ── Verify SDK installation ─────────────────────────────────────
export async function verifySite(siteId: string, siteUrl: string) {
  const supabase = await createClient();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(siteUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "personalisable-verifier/1.0" },
    });
    clearTimeout(timeout);

    const html = await res.text();
    const found = html.includes("sdk.js");

    if (found) {
      await supabase
        .from("sites")
        .update({ verified: true })
        .eq("id", siteId);

      revalidatePath(`/site/${siteId}`);
      return { success: true };
    }

    return {
      error:
        "The SDK script tag was not detected on this page. Make sure you've added the snippet and deployed.",
    };
  } catch {
    return {
      error:
        "Could not reach the website. Check the URL is publicly accessible.",
    };
  }
}

// ── Force-verify (for local dev / testing) ──────────────────────
export async function forceVerifySite(siteId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("sites")
    .update({ verified: true })
    .eq("id", siteId);

  if (error) return { error: error.message };

  revalidatePath(`/site/${siteId}`);
  return { success: true };
}
