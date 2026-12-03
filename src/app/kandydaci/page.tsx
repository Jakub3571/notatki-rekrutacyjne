"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import type { Kandydat } from "@/lib/types";

const STATUSY = ["nie wiadomo", "dostępny", "w pracy", "niedostępny", "zatrudniony u nas", "zatrudniony gdzie indziej"];

const PUSTY = { imie: "", nazwisko: "", telefon: "", email: "", tagi: "", cv: "", notatki: "", status: "nie wiadomo" };

export default function KandydaciPage() {
  const [kandydaci, setKandydaci] = useState<Kandydat[]>([]);
  const [laduje, setLaduje] = useState(true);
  const [blad, setBlad] = useState("");
  const [edytowany, setEdytowany] = useState<Kandydat | null>(null);
  const [form, setForm] = useState(PUSTY);
  const [szukaj, setSzukaj] = useState("");
  const [pokazFormularz, setPokazFormularz] = useState(false);

  async function pobierz() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("kandydaci")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) setBlad(error.message);
    else setKandydaci(data as Kandydat[]);
    setLaduje(false);
  }

  useEffect(() => {
    pobierz();
  }, []);

  function zacznijDodawanie() {
    setEdytowany(null);
    setForm(PUSTY);
    setPokazFormularz(true);
  }

  function zacznijEdycje(k: Kandydat) {
    setEdytowany(k);
    setForm({
      imie: k.imie,
      nazwisko: k.nazwisko,
      telefon: k.telefon,
      email: k.email,
      tagi: k.tagi.join(", "),
      cv: k.cv,
      notatki: k.notatki,
      status: k.status,
    });
    setPokazFormularz(true);
  }

  async function zapisz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBlad("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBlad("Sesja wygasła — zaloguj się ponownie");
      return;
    }
    const rekord = {
      user_id: user.id,
      imie: form.imie.trim(),
      nazwisko: form.nazwisko.trim(),
      telefon: form.telefon.trim(),
      email: form.email.trim(),
      tagi: form.tagi.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
      cv: form.cv,
      notatki: form.notatki,
      status: form.status,
      updated_at: new Date().toISOString(),
    };
    const { error } = edytowany
      ? await supabase.from("kandydaci").update(rekord).eq("id", edytowany.id)
      : await supabase.from("kandydaci").insert(rekord);
    if (error) {
      setBlad(error.message);
      return;
    }
    setEdytowany(null);
    setForm(PUSTY);
    setPokazFormularz(false);
    pobierz();
  }

  async function usun(k: Kandydat) {
    if (!window.confirm(`Usunąć kandydata ${k.imie} ${k.nazwisko}?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("kandydaci").delete().eq("id", k.id);
    if (error) setBlad(error.message);
    else pobierz();
  }

  const przefiltrowani = kandydaci.filter((k) => {
    const f = szukaj.trim().toLowerCase();
    if (!f) return true;
    return (
      `${k.imie} ${k.nazwisko}`.toLowerCase().includes(f) ||
      k.email.toLowerCase().includes(f) ||
      k.telefon.includes(f) ||
      k.tagi.join(" ").includes(f)
    );
  });

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Baza kandydatów</h1>
        <div className="flex gap-2">
          <a href="/api/export?typ=kandydaci">
            <Button variant="outline" size="sm">Eksport do Excela</Button>
          </a>
          <Button size="sm" onClick={zacznijDodawanie}>+ Dodaj kandydata</Button>
        </div>
      </header>

      <Input
        placeholder="Szukaj: nazwisko, e-mail, telefon, tag (np. b2b, warszawa)…"
        value={szukaj}
        onChange={(e) => setSzukaj(e.target.value)}
      />

      {blad && <p className="text-sm text-destructive">{blad}</p>}
      {laduje && <p className="text-muted-foreground">Ładowanie…</p>}

      {pokazFormularz && (
        <Card>
          <CardHeader>
            <CardTitle>{edytowany ? "Edytuj kandydata" : "Nowy kandydat"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={zapisz} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="imie">Imię</Label>
                  <Input id="imie" required value={form.imie} onChange={(e) => setForm({ ...form, imie: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="nazwisko">Nazwisko</Label>
                  <Input id="nazwisko" required value={form.nazwisko} onChange={(e) => setForm({ ...form, nazwisko: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="telefon">Telefon</Label>
                  <Input id="telefon" value={form.telefon} onChange={(e) => setForm({ ...form, telefon: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">E-mail</Label>
                  <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="tagi">Tagi (przecinkami, np. warszawa, b2b, zdalnie, hybryda, angielski, niemiecki, podróże)</Label>
                <Input id="tagi" value={form.tagi} onChange={(e) => setForm({ ...form, tagi: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cv">CV / link do CV</Label>
                <Textarea id="cv" rows={4} value={form.cv} onChange={(e) => setForm({ ...form, cv: e.target.value })} placeholder="Wklej treść CV lub link…" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="notatki">Notatki (np. z rozmów)</Label>
                <Textarea id="notatki" rows={4} value={form.notatki} onChange={(e) => setForm({ ...form, notatki: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="status">Status na rynku</Label>
                <select
                  id="status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                  {STATUSY.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <Button type="submit">{edytowany ? "Zapisz zmiany" : "Dodaj kandydata"}</Button>
                <Button type="button" variant="outline" onClick={() => setPokazFormularz(false)}>Anuluj</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <ul className="space-y-2">
        {przefiltrowani.map((k) => (
          <li key={k.id} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-medium">{k.imie} {k.nazwisko}</span>
                <span className="text-muted-foreground text-sm"> · ID: {k.id.slice(0, 8)}</span>
                {k.telefon && <span className="text-muted-foreground text-sm"> · tel. {k.telefon}</span>}
                {k.email && <span className="text-muted-foreground text-sm"> · {k.email}</span>}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{k.status}</Badge>
                <Button size="sm" variant="outline" onClick={() => zacznijEdycje(k)}>Edytuj</Button>
                <Button size="sm" variant="destructive" onClick={() => usun(k)}>Usuń</Button>
              </div>
            </div>
            {k.tagi.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {k.tagi.map((t) => (
                  <Badge key={t} variant="secondary">{t}</Badge>
                ))}
              </div>
            )}
            {k.notatki && <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{k.notatki}</p>}
          </li>
        ))}
      </ul>
      {!laduje && przefiltrowani.length === 0 && (
        <p className="text-muted-foreground">Brak kandydatów — kliknij „+ Dodaj kandydata”.</p>
      )}
    </main>
  );
}