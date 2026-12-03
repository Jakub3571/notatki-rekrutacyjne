import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { czyEmailDozwolony } from "@/lib/dostep";

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return `"${s.replace(/"/g, '""').replace(/\n/g, " ")}"`;
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ blad: "Nie jesteś zalogowany" }, { status: 401 });
  if (!(await czyEmailDozwolony(supabase, user.email))) {
    return NextResponse.json({ blad: "Brak dostępu" }, { status: 403 });
  }

  const typ = new URL(request.url).searchParams.get("typ") ?? "karty";

  if (typ === "kandydaci") {
    const { data, error } = await supabase
      .from("kandydaci")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) return NextResponse.json({ blad: error.message }, { status: 500 });
    const wiersze = (data ?? []).map((k) => [
      k.id, k.imie, k.nazwisko, k.telefon, k.email, (k.tagi ?? []).join(", "),
      k.status, k.cv, k.notatki, k.created_at, k.updated_at,
    ]);
    const csv =
      "﻿" +
      ["ID", "Imię", "Nazwisko", "Telefon", "E-mail", "Tagi", "Status", "CV", "Notatki", "Utworzono", "Aktualizacja"]
        .map(csvEscape).join(";") + "\n" +
      wiersze.map((w) => w.map(csvEscape).join(";")).join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kandydaci-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  // domyślnie: karty (proces rekrutacji) z metadanymi
  const { data: karty, error } = await supabase
    .from("karty")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ blad: error.message }, { status: 500 });

  const { data: kandydaci } = await supabase.from("kandydaci").select("id, telefon, email, tagi, status");
  const mapaKandydatow = new Map((kandydaci ?? []).map((k) => [k.id, k]));

  const wiersze = (karty ?? []).map((k, i) => {
    const kd = k.kandydat_id ? mapaKandydatow.get(k.kandydat_id) : undefined;
    return [
      i + 1,
      k.created_at,
      k.aktywny ? "aktywny" : "nieaktywny",
      k.klient ?? "",
      k.stanowisko,
      k.kandydat,
      kd?.telefon ?? "",
      kd?.email ?? "",
      kd?.tagi?.join(", ") ?? "",
      k.pan_ty ?? "",
      k.qm1 ?? "",
      k.qm2 ?? "",
      k.qm3 ?? "",
      k.update ?? "",
      k.decyzja ?? "",
      k.karta?.notatka_skrocona ?? k.karta?.podsumowanie ?? "",
      k.id,
    ];
  });

  const csv =
    "﻿" +
    ["Nr", "Data", "Status tematu", "Klient", "Temat (stanowisko)", "Kandydat", "Telefon", "E-mail", "Tagi", "Pan/Ty", "QM1", "QM2", "QM3", "Update", "Feedback (decyzja)", "tl;dr rozmowy", "ID karty"]
      .map(csvEscape).join(";") + "\n" +
    wiersze.map((w) => w.map(csvEscape).join(";")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="proces-rekrutacji-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}