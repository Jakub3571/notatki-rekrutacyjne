export type MocnaStrona = { opis: string; cytat: string };
export type SygnalOstrzegawczy = { opis: string; cytat: string };
export type OcenaKompetencji = { kompetencja: string; ocena: number; cytat: string };
export type Motywacja = { pensja: string; lokalizacja: string; uwagi: string };
export type Decyzja = "kolejny_etap" | "odrzucony" | "wstrzymany" | "";
export type KartaKandydata = {
  notatka_skrocona?: string;
  podsumowanie: string;
  doswiadczenie: string[];
  mocne_strony: MocnaStrona[];
  sygnaly_ostrzegawcze: SygnalOstrzegawczy[];
  motywacja: Motywacja;
  oceny: OcenaKompetencji[];
  pytania_followup: string[];
  decyzja: Decyzja;
};
export type WierszKarty = {
  id: string; created_at: string; user_id: string;
  stanowisko: string; kandydat: string; transkrypcja: string;
  karta: KartaKandydata; decyzja: string;
  klient: string; pan_ty: string; qm1: string; qm2: string; qm3: string;
  update: string; aktywny: boolean; kandydat_id: string | null;
};
export type Kandydat = {
  id: string; user_id: string; imie: string; nazwisko: string;
  telefon: string; email: string; tagi: string[]; cv: string;
  notatki: string; status: string; created_at: string; updated_at: string;
};