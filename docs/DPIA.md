# DPIA — Ocena skutków dla ochrony danych (art. 35 RODO)
## AI Notatki Rekrutacyjne (notatki-rekrutacyjne.vercel.app)

> Wersja: 1.0 (grudzień 2026) · Administrator: Jakub Ciszewski, jakub98.cisz@gmail.com
> Dokument do weryfikacji przez prawnika / IOD przed wdrożeniem produkcyjnym.

## 1. Opis przetwarzania
- **Co:** transkrypcje rozmów rekrutacyjnych + dane kandydatów (imię, nazwisko, telefon, e-mail, CV, notatki) przetwarzane przez AI (Claude/Anthropic, Deepgram) w celu wygenerowania szkicu karty kandydata.
- **Kto:** rekruterzy (użytkownicy z allowlisty), jako administratorzy danych kandydatów w swoich procesach.
- **Gdzie:** baza Supabase (region UE — Irlandia), hosting Vercel (UE), przetwarzanie AI u Anthropic/Deepgram (USA, SCC + DPA).
- **Jak długo:** karty automatycznie usuwane po 30 dniach (pg_cron), kandydaci do ręcznego usunięcia / zmiany statusu.

## 2. Konieczność i proporcjonalność
- Cel: wsparcie rekrutera w dokumentowaniu rozmów (prawnie uzasadniony interes, art. 6 ust. 1 lit. f RODO).
- AI używane tylko do strukturyzacji notatki; **decyzja zawsze należy do człowieka** (art. 22 RODO).
- Zakres danych ograniczony do tego, co kandydat powiedział w rozmowie (art. 22¹ k.p.).

## 3. Zidentyfikowane ryzyka i środki zaradcze

| Ryzyko | Środek zaradczy w aplikacji |
|---|---|
| Dyskryminacja przez AI | Prompt: zakaz kryteriów dyskryminujących; karta = tylko fakty z rozmowy |
| Decyzja wyłącznie automatyczna | „Szkic AI — do zatwierdzenia"; decyzja wymaga kliknięcia człowieka; edycja przed zapisem |
| Wyciek danych | RLS, allowlista (fail-closed), rate-limit IP, CSP, sekrety tylko server-side |
| Przekazanie poza EOG (Anthropic, Deepgram) | DPA + SCC, sekcja w polityce; API nie trenuje modeli na danych klientów |
| Nadmierna retencja | Auto-kasowanie kart >30 dni (pg_cron), ręczne usuwanie |
| Brak świadomości kandydata | Checkbox zgody (art. 267 k.k.) + informacja o AI + polityka prywatności |
| Nadużycie przez osobę trzecią | Google OAuth test mode + allowlista |

## 4. Zgodność z AI Act (2024/1689)
System = high-risk (zał. III pkt 4). Jako deployer: nadzór człowieka (Art. 14/26), logi (`limity`), informowanie kandydatów (Art. 26/50), retencja, DPIA. Pełne obowiązki high-risk: od **2.12.2027**.

## 5. Wnioski
Przetwarzanie konieczne i proporcjonalne; ryzyka mają środki zaradcze. Rekomendacja: wdrożenie + coroczny przegląd DPIA.

---
*Podpis administratora: ____________________  Data: ____________*