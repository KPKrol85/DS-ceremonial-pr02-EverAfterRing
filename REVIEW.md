# EverAfter Ring — DOC-REVIEW-01

**Zadanie:** Final Documentation Consistency Review
**Projekt:** DS-ceremonial-pr02-EverAfterRing
**Data przeglądu:** 2026-12-26
**Zbadany commit:** `4067d14`
**Status:** AKTYWNY — oczekuje na decyzje właściciela

Przegląd porównuje dokumenty prawne, noty licencyjne i dokumentację techniczną z aktualnym kodem. Nie ocenia zgodności prawnej ani praw do zasobów. Podczas przeglądu nie wprowadzono żadnych poprawek w opisanych plikach.

**Wynik:** 1 bloker wydania i 6 rozbieżności w dokumentach.

## 1. Środowisko i baseline

| Element | Stan |
| --- | --- |
| Repozytorium | `KPKrol85/DS-ceremonial-pr02-EverAfterRing` |
| Checkout | klon w środowisku chmurowym, gałąź `main` |
| Commit | `4067d14`, zgodny z `origin/main` |
| Początkowy status Git | czysty |
| Ostatnie zmiany | standaryzacja treści i Golden Heart Trail są obecne |

## 2. Ocena dokumentów

- **PASS** — zgodność ze zweryfikowanymi dowodami.
- **UPDATE REQUIRED** — potwierdzona rozbieżność w dokumencie.
- **OWNER CONFIRMATION** — informacja, której nie można potwierdzić na podstawie repozytorium.
- **RELEASE BLOCKER** — potwierdzony problem uniemożliwiający zatwierdzenie wydania.

| Dokument | Ocena |
| --- | --- |
| [privacy-policy.html](privacy-policy.html) | UPDATE REQUIRED (F-03, F-04), OWNER CONFIRMATION |
| [cookies.html](cookies.html) | PASS |
| [terms.html](terms.html) | UPDATE REQUIRED (F-06, F-07), OWNER CONFIRMATION |
| [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) | UPDATE REQUIRED (F-02, F-05), OWNER CONFIRMATION |
| [LICENSE.md](LICENSE.md) | PASS |
| [README.md](README.md) (PL i EN) | PASS |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | PASS |
| [docs/PRE-RELEASE-CHECK.md](docs/PRE-RELEASE-CHECK.md) | RELEASE BLOCKER (F-01) |

## 3. Ustalenia

Numery linii dotyczą commita `4067d14`.

### F-01 — Checklista potwierdza wdrożenie i kontrolę wcześniejszej rewizji

- **Poziom:** RELEASE BLOCKER
- **Miejsce:** `docs/PRE-RELEASE-CHECK.md:97–104`
- **Obecny zapis:** Zaznaczone są punkty dotyczące właściwego commita, CI, wdrożenia i kontroli produkcji.
- **Dowód:** Produkcja odpowiada commitowi `0a04a2c` z 24.12, 9 commitów za `main`, i nie zawiera Golden Heart Trail. Punkty zaznaczono 22–23.12, a po ostatnim z nich doszło 11 commitów. CI dla `4067d14` zakończyło się statusem SUCCESS, więc otwarte pozostają wdrożenie i kontrole produkcyjne.
- **Poprawka:** Wdrożyć wybrany commit, powtórzyć kontrole i zaktualizować datę weryfikacji w linii 6 (nadal `2026-12-12`).
- **Założenie:** Commitem wydania jest aktualny `main`. Pole commita wydania w checkliście nie jest jeszcze uzupełnione.

### F-02 — Brak strzałek galerii w notach licencyjnych

- **Poziom:** średni
- **Miejsce:** `THIRD-PARTY-NOTICES.md:27, 29–41, 67`
- **Obecny zapis:** Z ikon lightboxa opisane są tylko zamknięcie i pełny ekran.
- **Dowód:** Ikony poprzedniego i następnego zdjęcia (`portfolio.html:450, 456`) dodano w `2a21651` 23.12, dzień po ostatniej aktualizacji not. Punkt o kompletnych atrybucjach (`docs/PRE-RELEASE-CHECK.md:82`) zaznaczono przed tą zmianą.
- **Poprawka:** Dodać wiersz dla obu strzałek i uwzględnić je w sekcji „Unverified Provenance”.

### F-03 — Niepełny opis filtrowania spamu

- **Poziom:** średni
- **Miejsce:** `privacy-policy.html:216`, powiązane linie 160–165
- **Obecny zapis:** Jedynym wymienionym mechanizmem antyspamowym jest honeypot Netlify.
- **Dowód:** Formularz korzysta z Netlify Forms (`contact.html:119`). Dokumentacja Netlify podaje, że wszystkie zgłoszenia są filtrowane przez Akismet. [Netlify: Spam filters](https://docs.netlify.com/manage/forms/spam-filters/)
- **Poprawka:** Dodać jedno zdanie o filtrowaniu treści zgłoszeń przez Akismet w ramach Netlify Forms. Wskazanie Akismet wśród odbiorców danych wymaga oceny prawnej.

### F-04 — Pominięty kontakt telefoniczny

- **Poziom:** niski
- **Miejsce:** `privacy-policy.html:121, 182`
- **Obecny zapis:** Źródła danych i okres przechowywania obejmują formularz i e-mail.
- **Dowód:** Strona kontaktowa (`contact.html:208–211`) i stopka udostępniają także numer telefonu.
- **Poprawka:** Uwzględnić kontakt telefoniczny zgodnie z rzeczywistą praktyką.

### F-05 — Brak dystrybuowanego logo WebP w notach

- **Poziom:** niski
- **Miejsce:** `THIRD-PARTY-NOTICES.md:9, 53`
- **Obecny zapis:** Noty wymieniają wektorowy oryginał logo. Jako pliki pozostające w repozytorium wskazują tylko źródła fotografii.
- **Dowód:** Nagłówek i stopka używają `assets/logo/logo.webp`. Oryginał `assets/img-src/logo/logo.svg` nie trafia do pakietu produkcyjnego.
- **Poprawka:** Opisać `logo.webp` jako dystrybuowaną pochodną oryginału i wskazać, że oryginał pozostaje w repozytorium.

### F-06 — Niepełna lista treści przykładowych

- **Poziom:** niski
- **Miejsce:** `terms.html:139`
- **Obecny zapis:** Lista treści przykładowych nie obejmuje zespołu ani opinii par.
- **Dowód:** Strony oznaczają je jako fikcyjne (`about.html:141`, `index.html:256`).
- **Poprawka:** Dodać zespół i opinie do listy.

### F-07 — Definicja funkcjonalności bez instalacji PWA

- **Poziom:** niski
- **Miejsce:** `terms.html:114–115`
- **Obecny zapis:** Definicja „Funkcjonalności” nie wymienia instalacji aplikacji.
- **Dowód:** Ten sam dokument opisuje instalację PWA w linii 165.
- **Poprawka:** Dodać instalację aplikacji do definicji.

### Golden Heart Trail

Dekoracja nie wymaga zmian w dokumentach prawnych. Współrzędne kursora są przetwarzane wyłącznie w pamięci strony. W teście ruch myszy nie wywołał żądań sieciowych ani zapisów w pamięci przeglądarki. Opis w README jest zgodny z implementacją.

## 4. Do potwierdzenia przez właściciela

### Nowe kwestie

- [ ] **Wersja i tag.** Zdalne repozytorium zawiera już tag `v1.0.0`. Wskazuje on `a3375d3` z 2026-10-03, 143 commity za `4067d14`. Rekomendacja: nadać wydaniu nowy numer zamiast przenosić istniejący tag.
- [ ] **Retencja.** Czy dane są usuwane po 12 miesiącach z Netlify i ze skrzynki pocztowej (`privacy-policy.html:182`)? Netlify zaleca regularny eksport i usuwanie zgłoszeń z danymi osobowymi. [Netlify: Form submissions](https://docs.netlify.com/manage/forms/submissions/)
- [ ] **Dostawcy i transfery.** Czy role Netlify i LH.pl oraz podstawy transferu poza EOG mają potwierdzenie w obowiązujących umowach (`privacy-policy.html:162–163, 174`)?
- [ ] **Reklamacje.** Czy termin 14 dni odpowiada rzeczywistej praktyce (`terms.html:241`)?
- [ ] **Pochodzenie grafik.** Jakie jest źródło strzałek lightboxa i kształtu serca (`js/modules/heart-trail.js:19–20`)?

### Znane ograniczenia, opisane już w THIRD-PARTY-NOTICES.md

- źródła i licencje części ikon oraz zgoda na użycie znaków serwisów społecznościowych;
- warunki generowania i prawa do materiałów wejściowych fotografii oraz grafiki Open Graph;
- źródło motywu kwiatowego, piktogramów skrótów i ewentualnych elementów z Canvy.

## 5. Weryfikacja

| Sprawdzenie | Wynik |
| --- | --- |
| `npm run check` | Zaliczone: 11 stron, 464 referencje lokalne, 78 odwołań do ID |
| CI dla `4067d14` | SUCCESS: kontrola źródeł, build i smoke testy Chromium ([przebieg](https://github.com/KPKrol85/DS-ceremonial-pr02-EverAfterRing/actions/runs/51926799658)) |
| Wizyta na 11 stronach bez interakcji | 0 cookies, 0 wpisów w pamięci przeglądarki, 0 żądań zewnętrznych |
| Baner instalacji | Wpis sprzed 6 dni pozostaje, wpis sprzed 8 dni jest usuwany |
| Niedostępny `localStorage` | Motyw i komunikat działają w obrębie strony, bez błędów |
| Formularz | Wymagane są imię i nazwisko, e-mail oraz wiadomość; wysyłkę sprawdzono wyłącznie lokalnie |
| Produkcja (`0a04a2c`) | 29 z 29 sprawdzonych zasobów (fonty, licencje, logo, ikony, grafika Open Graph) identycznych z repozytorium; CSP i nagłówki bezpieczeństwa aktywne |
| `package-lock.json` | Vite 8.2.6, Rolldown 1.2.18, Sharp 0.35.5 i Playwright Test 1.62.1 zgodne z notami |

Zachowanie w przeglądarce sprawdzono na plikach źródłowych z rozwiązanym wspólnym shellem.

**Ograniczenia**

- Podczas przeglądu nie wykonano lokalnego builda ani testów Playwright, ponieważ zależności nie były zainstalowane. Zawartości artefaktu produkcyjnego dla `4067d14` nie sprawdzono.
- Status CI uzupełniono po zakończeniu przeglądu, po uzyskaniu dostępu do API GitHuba.
- Nie wysyłano formularza na produkcji i nie sprawdzano ustawień konta Netlify.

## 6. Ocena końcowa

`cookies.html`, `LICENSE.md`, README i changelog odpowiadają stanowi projektu w zweryfikowanym zakresie. Polityka prywatności, regulamin i noty licencyjne wymagają niewielkich uzupełnień. Zatwierdzenie wydania blokuje wyłącznie F-01.

**Zalecana kolejność**

1. Wprowadzić poprawki F-02–F-07.
2. Ustalić numer wersji i tag.
3. Potwierdzić CI i wdrożyć commit wydania.
4. Powtórzyć kontrole z F-01 i zatwierdzić wydanie.

## 7. Końcowy status Git

Po zakończeniu przeglądu drzewo robocze było czyste, a HEAD pozostał na `4067d14`. Ten raport dodano później, osobną zmianą na prośbę właściciela.
