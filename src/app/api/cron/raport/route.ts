import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

// Tygodniowy raport PER UŻYTKOWNIK (Vercel Cron: poniedziałek 8:00 UTC).
// Każda osoba z allowlisty dostaje maila o SWOICH rekrutacjach i kandydatach.
// Używa SUPABASE_SERVICE_ROLE_KEY — tylko po stronie serwera, nigdy w kliencie!
// Bez RESEND_API_KEY zwraca raporty jako JSON (test ręczny).

export async function GET(request: Request) {
  const sekret = process.env.CRON_SECRET;
  if (sekret && request.headers.get("authorization") !== `Bearer ${sekret}`) {
    return NextResponse.json({ blad: "Brak autoryzacji" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return NextResponse.json({ blad: "Brak SUPABASE_SERVICE_ROLE_KEY w env" }, { status: 500 });
  }
  const admin = createAdminClient(url, serviceKey, { auth: { persistSession: false } });

  const tydzienTemu = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: dozwolone } = await admin.from("dozwolone").select("email").eq("aktywny", true);
  const { data: usersPage } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const emailDoId = new Map((usersPage?.users ?? []).map((u) => [u.email, u.id]));

  const raporty: { email: string; tresc: string }[] = [];

  for (const d of dozwolone ?? []) {
    const userId = emailDoId.get(d.email ?? "");
    if (!userId) continue;

    const { data: karty } = await admin
      .from("karty")
      .select("kandydat, stanowisko, decyzja, aktywny, created_at, karta")
      .eq("user_id", userId)
      .gte("created_at", tydzienTemu)
      .order("created_at", { ascending: false });

    const { data: kandydaci } = await admin
      .from("kandydaci")
      .select("imie, nazwisko, status, updated_at")
      .eq("user_id", userId);

    const aktywne = (karty ?? []).filter((k) => k.aktywny).length;
    const decyzje: Record<string, number> = {};
    for (const k of karty ?? []) decyzje[k.decyzja || "brak decyzji"] = (decyzje[k.decyzja || "brak decyzji"] ?? 0) + 1;
    const statusy: Record<string, number> = {};
    for (const k of kandydaci ?? []) statusy[k.status] = (statusy[k.status] ?? 0) + 1;

    const tresc = [
      `Cześć! Oto Twój tygodniowy raport rekrutacyjny (${new Date().toLocaleDateString("pl-PL")}):`,
      "",
      `• Nowe rozmowy w tym tygodniu: ${(karty ?? []).length} (aktywnych tematów: ${aktywne})`,
      `• Decyzje: ${Object.entries(decyzje).map(([d, n]) => `${d} — ${n}`).join(", ") || "brak"}`,
      `• Twoi kandydaci wg statusu: ${Object.entries(statusy).map(([s, n]) => `${s} — ${n}`).join(", ") || "brak"}`,
      "",
      "Ostatnie rozmowy:",
      ...(karty ?? []).slice(0, 10).map(
        (k) => `- ${new Date(k.created_at).toLocaleDateString("pl-PL")} ${k.kandydat || "?"} — ${k.stanowisko} (${k.decyzja || "brak decyzji"})`
      ),
      "",
      "Zaloguj się, aby zobaczyć szczegóły: " + (process.env.APP_URL ?? ""),
    ].join("\n");

    raporty.push({ email: d.email ?? "", tresc });
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ ok: true, uwaga: "Brak RESEND_API_KEY — raporty tylko tutaj", raporty });
  }

  const domena = (process.env.APP_URL ?? "localhost:3000").replace(/^https?:\/\//, "").split("/")[0];
  let wyslano = 0;
  const bledy: string[] = [];
  for (const r of raporty) {
    const odpowiedz = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `AI Notatki Rekrutacyjne <raport@${domena}>`,
        to: [r.email],
        subject: `Twój tygodniowy raport rekrutacyjny (${new Date().toLocaleDateString("pl-PL")})`,
        text: r.tresc,
      }),
    });
    if (odpowiedz.ok) wyslano++;
    else bledy.push(`${r.email}: ${(await odpowiedz.text()).slice(0, 120)}`);
  }

  return NextResponse.json({ ok: true, wyslano, bledy, raporty: process.env.RESEND_API_KEY ? undefined : raporty });
}