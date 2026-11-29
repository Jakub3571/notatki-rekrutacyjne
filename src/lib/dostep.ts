import type { SupabaseClient } from "@supabase/supabase-js";

export async function czyEmailDozwolony(
  supabase: SupabaseClient,
  email: string | undefined | null
): Promise<boolean> {
  if (!email) return false;
  try {
    const { data, error } = await supabase
      .from("dozwolone")
      .select("email")
      .eq("email", email)
      .eq("aktywny", true)
      .maybeSingle();
    if (error) return false;
    return !!data;
  } catch {
    return false;
  }
}