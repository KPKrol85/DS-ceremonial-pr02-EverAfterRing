# EverAfter Ring

## PL

### Przegląd projektu

EverAfter Ring to statyczny, wielostronicowy serwis w języku polskim, zbudowany w HTML, CSS i Vanilla JavaScript. Repozytorium zawiera jedenaście stron w katalogu głównym: stronę główną, ofertę, usługi, realizacje, stronę o zespole, formularz kontaktowy, potwierdzenie wysłania formularza, trzy dokumenty prawne oraz własną stronę błędu 404.

Projekt referencyjny KP_Code Digital Studio przedstawia witrynę fikcyjnej marki ślubnej. Stała informacja o charakterze demonstracyjnym znajduje się w stopce. Modal „Informacja o projekcie” i strony prawne uzupełniają tę informację. Wygenerowane fotografie w portfolio ilustrują fikcyjne koncepcje ślubne. Dane kontaktowe, lokalizacja i profile społecznościowe dotyczą autora projektu.

Wspólny nagłówek i stopka są utrzymywane jako partiale i wstawiane do HTML przez tę samą transformację Vite w trybie deweloperskim i podczas builda produkcyjnego. Vite jest narzędziem developmentu, builda i podglądu — nie jest frameworkiem runtime — a wersja produkcyjna jest generowana do katalogu `dist/`.

### Wersja online

[https://ds-ceremonial-pr02-everafterring.netlify.app/](https://ds-ceremonial-pr02-everafterring.netlify.app/)

To adres kanoniczny strony głównej zadeklarowany w jej HTML. `robots.txt` wskazuje sitemapę, której adresy używają tego samego originu. Podczas przygotowania tego dokumentu adres zwracał stronę główną EverAfter Ring.

### Kluczowe funkcje

- Wielostronicowa struktura oparta na plikach HTML w katalogu głównym, bez routingu klienckiego.
- Wspólny `header` i `footer` z `partials/`, z automatycznym oznaczaniem aktywnej strony przez `aria-current="page"` na podstawie nazwy dokumentu HTML w obu trybach Vite.
- Nawigacja działa w trybie mobilnym poniżej 1024 px, a od 1024 px w trybie desktopowym. Przekroczenie progu przełącza tryb. Przycisk panelu używa `aria-expanded` i `aria-controls`. Otwarty panel zatrzymuje fokus i zamyka się po użyciu przycisku, naciśnięciu `Escape` lub kliknięciu linku.
- Przełącznik motywu jasnego i ciemnego zapisywany w `localStorage` pod kluczem `everafterring-theme`, z synchronizacją między kartami przez zdarzenie `storage` i aktualizacją `meta[name="theme-color"]`.
- Osobny skrypt `js/theme-bootstrap.js` ładowany synchronicznie w `<head>` przed arkuszem stylów, ustawiający `data-theme` na `<html>`; przy braku zapisanego wyboru bierze pod uwagę `prefers-color-scheme`. W buildzie produkcyjnym jest minifikowany i wstawiany w to samo miejsce jako skrypt inline, żeby pozostał synchroniczny i wykonał się przed pierwszym malowaniem.
- Formularz kieruje wiadomości do KP_Code Digital Studio. Pola ślubne, w tym wybór pakietu, pokazują przykładowy przebieg zapytania. Formularz używa walidacji po stronie klienta (`novalidate`, komunikaty przy polach, fokus na pierwszym niepoprawnym polu) i statusu `aria-live="polite"`. Netlify Forms obsługuje wysyłkę z honeypotem i przekierowaniem na `thank-you.html`.
- Podczas oczekiwania na odpowiedź przycisk wysyłania jest zablokowany, a ponowne zatwierdzenie formularza nie wysyła kolejnego żądania. „Przerwij oczekiwanie” zatrzymuje ładowanie w przeglądarce, odblokowuje wysyłkę bez utraty wpisanych danych i ostrzega, że ponowienie może spowodować duplikat; nie anuluje przetwarzania po stronie serwera. Po powrocie przez historię przeglądarki stan wysyłania jest resetowany, a parametr `package` z adresu nie nadpisuje przywróconego przez przeglądarkę wyboru pakietu.
- Modal informacji o projekcie (`role="dialog"`, `aria-modal="true"`) z zapisem akceptacji w `localStorage` pod kluczem `everafterringProjectNoticeAccepted` i przywróceniem wcześniejszego fokusa.
- Lightbox portfolio na `portfolio.html` otwiera dziewięć zdjęć w jednym natywnym oknie `dialog` po dwukliku myszą, pojedynczym dotknięciu albo naciśnięciu `Enter` lub `Spacji`. Dwuklik lub podwójne dotknięcie otwartego zdjęcia oraz przycisk pełnego ekranu przełączają tryb widoku. Przyciski, klawisze `ArrowLeft` i `ArrowRight` oraz poziome przesunięcie palcem zmieniają zdjęcie w pętli bez zamykania okna i bez wychodzenia z pełnego ekranu, a wskaźnik podaje pozycję w kolekcji. Kolejność i liczba zdjęć wynikają z kart na stronie. Natywny pełny ekran obejmuje panel zdjęcia. Gdy API jest niedostępne lub odrzuci żądanie, CSS rozciąga panel do obszaru widoku. Lightbox klonuje element `picture` z karty, zachowuje warianty AVIF, WebP i JPG do 1448 px i dopasowuje `sizes` do trybu widoku.
- Zmiana stanu nagłówka przy przewijaniu z histerezą (klasa dodawana powyżej 96 px, usuwana poniżej 48 px), aktualizowana w `requestAnimationFrame`.
- Ruch obrazu hero sterowany kursorem, uruchamiany i zatrzymywany zgodnie z aktualnym stanem `prefers-reduced-motion`.
- Panel z adresem autora renderowany lokalnie na stronie kontaktowej, z odnośnikiem otwierającym lokalizację w Google Maps w nowej karcie.
- Dekoracyjne serca na elemencie `canvas` w wolnym miejscu pod panelem lokalizacji na stronie kontaktowej. Pojawiają się tylko podczas ruchu myszy w tym obszarze, najwyżej 24 jednocześnie, i zanikają w ciągu 1,3 s.

### Stack technologiczny

**Runtime**

- HTML5
- CSS z własnymi właściwościami i warstwowymi importami
- Vanilla JavaScript jako ES modules
- kod aplikacji działa w przeglądarce bez frameworka i bez zależności npm deklarowanych w `dependencies`

**Build tooling**

- Node.js i npm
- `vite` `^8.2.6` — serwer deweloperski, build produkcyjny i podgląd builda
- `sharp` `^0.35.5` — generowanie wariantów obrazów
- `@playwright/test` `^1.62.1` — smoke testy w przeglądarce Chromium
- `vite.config.js` — konfiguracja MPA oraz wtyczki developmentu i builda specyficzne dla projektu
- `playwright.config.js` — konfiguracja testów uruchamianych na podglądzie produkcyjnym
- własne skrypty `scripts/html-shell.mjs`, `scripts/security-headers.mjs` i `scripts/optimize-images.mjs`

`vite`, `sharp` i `@playwright/test` to jedyne bezpośrednie zależności projektu. Wszystkie są zależnościami deweloperskimi. Pakiet produkcyjny zawiera kod zewnętrzny dołączany podczas builda, w tym polyfill `modulepreload` emitowany przez Vite. [Atrybucje kodu dołączanego podczas builda](THIRD-PARTY-NOTICES.md#development-dependencies)

**Development i podgląd lokalny**

- serwer deweloperski Vite na porcie 8181 (`npm run dev`, uruchamiany też przez `start-local-preview.bat`)
- podgląd zbudowanego katalogu `dist/` na porcie 8182 (`npm run preview`)

**Assety i metadane**

- JPG, WebP, AVIF, SVG
- lokalne fonty WOFF2 (Cormorant Garamond, Inter)
- `robots.txt`, `sitemap.xml`, `_redirects`
- dane strukturalne JSON-LD
- `assets/favicon/site.webmanifest`

**Usługi i odnośniki zewnętrzne**

- Netlify Forms (atrybuty formularza kontaktowego)
- Google Maps (odnośnik zewnętrzny na `contact.html`)

### Architektura

- **Strony** — każda strona to samodzielny plik HTML w katalogu głównym z pełnym zestawem metadanych i własną treścią; `main` jest celem linku pomijającego `#main`. Wyjątkiem jest `404.html`, które celowo ma ograniczony zestaw metadanych — opisuje to sekcja SEO.
- **Partiale** — źródłowe elementy `header` i `footer` są hostami z atrybutami `data-partial` i `data-partial-src`. Wtyczka Vite wywołuje `resolveSharedShell()` z `scripts/html-shell.mjs` w trybie deweloperskim i podczas builda: zastępuje hosty gotowym markupem i ustawia `aria-current="page"` na podstawie nazwy dokumentu. Przeglądarka otrzymuje rozwiązany shell już w odpowiedzi HTML, bez pobierania partiali przez JavaScript.
- **CSS** — `css/main.css` jest jedynym punktem wejścia i importuje kolejno tokeny, fonty, bazę, layout, komponenty i sekcje. Wartości motywu są zdefiniowane jako właściwości custom w `css/tokens.css`, a wariant ciemny jako `:root[data-theme="dark"]`.
- **JavaScript** — po synchronicznym bootstrapie motywu `js/app.js` uruchamia przez `onReady()` kolejno moduły motywu, stanu nagłówka przy przewijaniu, nawigacji, formularza, hero, dekoracji karty kontaktowej, modala projektu, lightboxa portfolio i banera instalacji PWA. Modal pomija `terms.html`, `privacy-policy.html` i `cookies.html`, które mają `data-project-notice-skip` na `<body>`. Inicjalizacja nie wymaga oczekiwania na partiale. Każdy moduł sam sprawdza, czy jego markup istnieje, więc lightbox inicjalizuje się wyłącznie na `portfolio.html`, a dekoracja serc (`js/modules/heart-trail.js`) na `contact.html`. Pomocnicze funkcje DOM i pułapka fokusa są w `js/utils.js`, a logika interakcji w `js/modules/`. Każdy moduł deklaruje lokalnie selektory, z których korzysta.
- **Dwa punkty wejścia JS** — `js/app.js` jest modułem ES bundlowanym przez Vite, a `js/theme-bootstrap.js` pozostaje osobnym plikiem poza bundlem: w trybie deweloperskim jest ładowany jako klasyczny skrypt, a w buildzie minifikowany i wstawiany inline w to samo miejsce, ponieważ musi wykonać się synchronicznie przed renderowaniem stylów.
- **Obrazy** — źródła fotografii znajdują się w `assets/img-src/`, a warianty generowane przez `scripts/optimize-images.mjs` w `assets/img/`. Fotografie używają elementu `picture` z kolejnością AVIF, WebP i JPG.
- **Build** — `vite.config.js` deklaruje jedenaście wejść HTML (`appType: "mpa"`), wtyczkę wspólnego shellu opartą o `scripts/html-shell.mjs` oraz kopiowanie plików statycznych z pominięciem `assets/img-src/`. Build generuje katalog `dist/`, który jest wykluczony z repozytorium przez `.gitignore` i nie powinien być edytowany ręcznie.
- **Nazwy plików wynikowych** — bundlowany CSS i JavaScript trafiają do `dist/css/` i `dist/js/` z hashem treści w nazwie. Build kopiuje zasoby z `assets/` pod ich oryginalnymi ścieżkami z pominięciem `assets/img-src/`. Te ścieżki są używane w manifeście, metadanych i atrybutach `srcset`. Ustawienie `assetsInlineLimit: 0` wyłącza automatyczne osadzanie zasobów inline. Podczas builda wtyczka wspólnego shellu jawnie wstawia bootstrap motywu inline w HTML.

### Struktura projektu

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml          # workflow weryfikacji GitHub Actions
├── assets/
│   ├── favicon/            # zasoby ikon i instalacji PWA, w tym site.webmanifest
│   ├── fonts/              # lokalne subsety WOFF2 i ich licencje
│   ├── img/                # wygenerowane warianty obrazów (JPG, WebP, AVIF)
│   ├── img-src/            # źródłowe fotografie i oryginał logo
│   ├── licenses/           # licencje ikon i kodu zewnętrznego w buildzie
│   ├── logo/               # logo WebP wspólnego shellu
│   └── og-img/             # obrazy do metadanych Open Graph i Twitter Card
├── css/
│   ├── components/         # style współdzielonych komponentów interfejsu
│   ├── sections/           # style sekcji stron
│   ├── base.css
│   ├── fonts.css
│   ├── layout.css
│   ├── main.css            # jedyny punkt wejścia CSS
│   └── tokens.css
├── docs/
│   ├── archive/
│   │   ├── audits/         # zarchiwizowane audyty projektu
│   │   ├── improvements/   # zarchiwizowane raporty usprawnień
│   │   └── plans/          # zarchiwizowane ukończone plany projektu
│   └── CHANGELOG.md
├── js/
│   ├── modules/            # inicjalizacja interakcji i pomocnicze funkcje DOM
│   ├── app.js              # punkt wejścia ESM
│   ├── theme-bootstrap.js  # osobny skrypt (IIFE) wstawiany inline w buildzie
│   └── utils.js
├── partials/
│   ├── footer.html         # stopka, baner instalacji i modal informacji o projekcie
│   └── header.html         # nagłówek, nawigacja, przełącznik motywu
├── scripts/
│   ├── check.mjs           # kontrola spójności źródeł bez builda (npm run check)
│   ├── html-shell.mjs      # wspólny shell, walidacja nawigacji, inline theme bootstrap
│   ├── optimize-images.mjs # generowanie wariantów obrazów
│   └── security-headers.mjs # generowanie dist/_headers (CSP i nagłówki bezpieczeństwa)
├── tests/
│   ├── support/            # wspólne klucze localStorage, przygotowanie stanu testów i podgląd z nagłówkami z dist/_headers
│   └── *.spec.js           # smoke testy Playwright (Chromium)
├── *.html                 # samodzielne strony serwisu, w tym poniższa strona błędu
├── 404.html                # własna strona błędu, wykluczona z sitemap.xml
├── _redirects              # przekierowania 301 z wcześniejszych adresów (Netlify)
├── robots.txt
├── sitemap.xml
├── start-local-preview.bat
├── package.json
├── playwright.config.js
├── vite.config.js
├── LICENSE.md
└── THIRD-PARTY-NOTICES.md
```

Źródłem prawdy dla wejść HTML jest `htmlPages` w [`scripts/html-shell.mjs`](scripts/html-shell.mjs), a dla importów CSS — [`css/main.css`](css/main.css).

### Instalacja

Użyj wersji Node.js zgodnej z zakresem `^20.19.0 || >=22.12.0` zadeklarowanym w `package.json`. Workflow GitHub Actions używa Node.js `22.x`.

Zależności są potrzebne do uruchomienia serwera deweloperskiego, builda produkcyjnego, podglądu builda, testów oraz optymalizacji obrazów.

```bash
npm install
```

### Development lokalny

```bat
start-local-preview.bat
```

Skrypt uruchamia w katalogu projektu:

```bash
npm run dev
```

Podgląd jest dostępny pod adresem `http://localhost:8181/`. Serwer Vite jest wymagany do transformacji źródłowych dokumentów HTML i obsługi modułów ES.

W trybie deweloperskim Vite wstawia aktualną treść partiali przed wysłaniem HTML i przeładowuje strony po zmianie `partials/header.html` lub `partials/footer.html`. `js/theme-bootstrap.js` pozostaje osobnym klasycznym skryptem ładowanym synchronicznie przed arkuszem stylów; build produkcyjny minifikuje go i wstawia inline w to samo miejsce.

### Dostępne skrypty

| Skrypt | Działanie |
| --- | --- |
| `npm run dev` | Uruchamia serwer deweloperski Vite na porcie 8181. |
| `npm run build` | Buduje wersję produkcyjną do `dist/`. Nie generuje obrazów. |
| `npm run preview` | Serwuje zbudowany katalog `dist/` na porcie 8182. |
| `npm run check` | Sprawdza kontrakty wspólnego shellu, lokalne referencje, integralność ID, politykę indeksowania, rejestrację stron w sitemapie, adresy kanoniczne i origin produkcyjny. Działa bez budowania i zapisu plików. |
| `npm run test:smoke` | Buduje `dist/` i uruchamia smoke testy Playwright (Chromium) na podglądzie produkcyjnym. |
| `npm run optimize:images` | Generuje warianty fotografii z `assets/img-src/` do `assets/img/`. |

### Build produkcyjny

```bash
npm run build
```

Przebieg pełnego builda:

1. Wyczyszczenie katalogu `dist/`.
2. Transformacja jedenastu stron HTML: wstawienie partiali, statyczne ustawienie `aria-current="page"` na aktywnym linku nawigacji głównej oraz zastąpienie tagu `js/theme-bootstrap.js` zminifikowanym skryptem inline.
3. Bundlowanie i minifikacja CSS oraz JavaScriptu do `dist/css/` i `dist/js/`, z hashem treści w nazwach plików.
4. Skopiowanie katalogu `assets/` bez `assets/img-src/` oraz plików `robots.txt`, `sitemap.xml` i `_redirects` do `dist/`.

Po zapisaniu HTML build generuje `dist/_headers`. Skrypt [security-headers.mjs](scripts/security-headers.mjs) oblicza hashe SHA-256 z treści wykonywalnych skryptów inline w plikach wynikowych. CSP zezwala na wykonanie synchronicznego bootstrapu motywu oraz skryptu odnośnika pomijającego na stronie 404.

Transformacja HTML zawiera własne kontrole spójności i przerywa build błędem, gdy transformowany plik nie należy do listy `htmlPages`, gdy w pliku źródłowym brakuje hosta partiala lub tagu synchronicznego theme bootstrapu, albo gdy na stronie należącej do nawigacji głównej nie ma dokładnie jednego linku `nav__link` z `aria-current="page"`.

Generowanie obrazów nie jest częścią builda. `npm run build` nie modyfikuje wersjonowanych plików w `assets/img/` — warianty obrazów powstają wyłącznie po jawnym uruchomieniu `npm run optimize:images`.

Zbudowany katalog można sprawdzić lokalnie:

```bash
npm run preview
```

Podgląd serwuje `dist/` pod adresem `http://localhost:8182/`.

### Kontrola spójności źródeł

```bash
npm run check
```

Komenda sprawdza utrzymywane źródła bez budowania czegokolwiek. Nie tworzy ani nie modyfikuje katalogu `dist/`, nie zapisuje żadnego pliku, nie uruchamia serwera ani przeglądarki i korzysta wyłącznie z modułów wbudowanych Node.js — nie wymaga żadnej dodatkowej zależności.

Zakres kontroli (`scripts/check.mjs`):

- kontrakty wspólnego shellu dla wszystkich jedenastu stron, wykonywane w pamięci na tych samych funkcjach z `scripts/html-shell.mjs`, których używa build: obecność hostów partiali `header` i `footer`, dokładnie jeden link `nav__link` z `aria-current="page"` na stronie należącej do nawigacji głównej oraz obecność tagu synchronicznego theme bootstrapu,
- rozwiązywanie lokalnych referencji: `src`, `href`, `srcset` (każdy kandydat osobno), `data-partial-src` i `action` formularza w stronach oraz partialach, `url()` i `@import` w plikach CSS, a także wpisy `src` ikon, skrótów i zrzutów ekranu w `assets/favicon/site.webmanifest`,
- integralność ID w obrębie dokumentu dla każdej z jedenastu stron po rozwiązaniu w pamięci wspólnego nagłówka i stopki przez `resolveSharedShell()`: unikalność wartości `id` (także między stroną a wstawionym partialem) oraz istnienie celu każdego ID wskazanego w `aria-labelledby`, `aria-describedby` i `aria-controls` (każde ID z listy osobno), w `for` elementu `<label>` oraz w linkach zawierających wyłącznie fragment, np. `href="#main"`. Ten sam ID na dwóch różnych stronach jest poprawny. Kontrola ID pomija komentarze HTML i treść skryptów,
- kompletność i unikalność wpisów `sitemap.xml` względem `htmlPages` oraz zgodność adresów kanonicznych z adresami publicznymi stron. Odnośniki do strony głównej używają kanonicznego adresu `/`, który checker rozwiązuje do `index.html`. `thank-you.html` ma adres kanoniczny. Sitemapa pomija `thank-you.html` i `404.html`. Dla `404.html` checker wymaga braku deklaracji kanonicznej,
- politykę indeksowania w 11 dokumentach po rozwiązaniu wspólnego shellu. Checker wymaga pojedynczej deklaracji `noindex, follow` w `<head>` obu stron pomocniczych i wykrywa `noindex` oraz `none` na dziewięciu stronach publicznych w metadanych ogólnych i sprawdzanych metadanych poszczególnych robotów,
- zgodność originu deklaracji `Sitemap` w `robots.txt`, wpisów sitemapy oraz własnych adresów w metadanych HTML (canonical, Open Graph, Twitter i JSON-LD) i definicji serwisu w regulaminie z polem `homepage` w `package.json`.

Referencje są rozwiązywane względem pliku, który je deklaruje: strony i partiale względem katalogu głównego projektu — partiale są wstawiane do stron leżących w katalogu głównym — pliki CSS względem własnej lokalizacji, a ścieżki zaczynające się od `/` względem katalogu głównego. Ciągi zapytań i fragmenty nie wpływają na wyszukiwanie pliku. Adresy zewnętrzne (`http:`, `https:`, `mailto:`, `tel:`, `data:`), linki zawierające wyłącznie fragment oraz deklaracja `<base href="/">` nie są traktowane jako referencje do plików. Linki zawierające wyłącznie fragment są natomiast sprawdzane jako referencje do ID w tym samym dokumencie.

Powodzenie kończy się kodem wyjścia `0` i podsumowaniem liczby sprawdzonych stron, referencji lokalnych i referencji do ID. Niespełniony kontrakt kończy się kodem różnym od zera, a każdy problem jest wypisywany z nazwą pliku źródłowego i opisem — dla referencji lokalnej także z jej treścią i oczekiwaną ścieżką, dla referencji do ID z atrybutem i brakującym ID, a dla zduplikowanego ID z jego wartością.

Komenda nie zastępuje pozostałych: `npm run build` wymusza te same kontrakty shellu przy generowaniu `dist/`, a `npm run test:smoke` sprawdza zachowanie w przeglądarce Chromium na zbudowanym podglądzie. `npm run check` sprawdza wyłącznie źródła i jest jedyną z nich, która niczego nie zapisuje.

### Testy

```bash
npm run test:smoke
```

Komenda buduje `dist/`, uruchamia podgląd produkcyjny i wykonuje na nim testy Playwright w przeglądarce Chromium. Testy działają na zbudowanych stronach, więc sprawdzają ten sam rozwiązany shell i wstawiony inline theme bootstrap, które trafiają na hosting. Host i port podglądu są ustalone na stałe, a testy nigdy nie podłączają się do serwera pozostawionego po wcześniejszym buildzie.

Podgląd testowy odczytuje `dist/_headers` i wysyła te nagłówki w odpowiedziach HTTP. Testy porównują hashe CSP ze skryptami we wszystkich stronach i sprawdzają odnośnik pomijający w lokalnej odpowiedzi 404. Samo `npm run preview` nie odczytuje reguł Netlify.

**Dobór weryfikacji do zmiany**

| Rodzaj zmiany | Zalecana weryfikacja | Dodatkowo, zależnie od ryzyka |
| --- | --- | --- |
| Tylko dokumentacja | Przegląd treści, linków i `git diff --check`. | Bez builda i testów przeglądarkowych, ponieważ działanie strony się nie zmienia. |
| HTML / treść strony | `npm run check`. | Sprawdź zmienioną stronę w podglądzie; przy zmianach struktury lub transformacji HTML wykonaj `npm run build`, a przy zmianach zachowania uruchom odpowiedni spec. |
| CSS | `npm run check` oraz oględziny zmienionego widoku przez `npm run dev`. | Sprawdź dotknięte szerokości, motywy i stany fokusa; uruchom odpowiedni spec, jeśli zmiana wpływa na interakcje, lub `npm run build`, jeśli dotyczy przetwarzania CSS. |
| Moduł JavaScript | `npm run check` oraz odpowiedni spec przez polecenie poniżej. | Sprawdź ręcznie zachowanie nieobjęte testami; rozszerz zestaw speców przy współdzielonym stanie lub zależnościach między modułami. |
| Wspólne partiale / kontrakty shellu | `npm run check` oraz odpowiednie specy, np. `tests/page-load.spec.js` i `tests/navigation.spec.js`, przez polecenie poniżej. | Sprawdź pozostałe dotknięte strony i zachowania; przy szerokim wpływie uruchom pełne `npm run test:smoke`. |
| Konfiguracja builda | `npm run check` oraz `npm run test:smoke` (build i pełny zestaw smoke). | Sprawdź dotknięte pliki w `dist/` i wynik przez `npm run preview`; testy smoke nie pokrywają całego artefaktu. |

Dla izolowanej zmiany wystarczą kontrole obejmujące zmieniony kontrakt i jego bezpośrednie zależności. Rozszerz weryfikację, gdy wpływ obejmuje więcej obszarów; pełny zestaw smoke nie jest wymagany dla każdej drobnej zmiany. Oględziny uzupełniają testy, które nie sprawdzają layoutu ani wyglądu.

Wybrany istniejący spec uruchom na świeżym buildzie produkcyjnym:

```bash
npm run test:smoke -- tests/<spec>.spec.js
```

Zastąp `<spec>` nazwą pliku z `tests/`, np. `form-validation`; można też podać kilka ścieżek speców. `test:smoke` najpierw buduje `dist/`, a następnie przekazuje wybór speców do Playwrighta, więc osobny `npm run build` przed tą komendą jest zbędny. Bezpośrednie `playwright test` uruchamia podgląd istniejącego `dist/`, więc może sprawdzać nieaktualne pliki lub nie zadziałać, gdy katalogu brakuje.

Specyfikacje w [`tests/`](tests/) są źródłem prawdy dla aktualnych scenariuszy. Obejmują:

- ładowanie reprezentatywnych stron i wspólnego shellu oraz nawigację główną i mobilną, w tym wybrane stany ARIA i zachowania fokusa,
- inicjalizację, przełączanie, utrwalanie i synchronizację motywu,
- modal informacji o projekcie: obsługę fokusa, zamykanie, utrwalanie akceptacji i dostęp do dokumentów prawnych bez akceptacji,
- formularz kontaktowy: walidację i stany błędów w obu motywach, wstępny wybór pakietu z oferty, żądanie wysyłki i stan oczekiwania (blokadę ponownej wysyłki, przerwanie oczekiwania i powrót przez historię przeglądarki) oraz informację o adresacie,
- otwarcie lightboxa myszą, klawiaturą i emulowanym dotykiem, nawigację między zdjęciami, natywny pełny ekran, tryb CSS, zamykanie i powrót fokusa,
- baner instalacji: opóźnienie pojawienia się, reakcję na natywny monit, siedmiodniowe ukrycie, strony i tryby wykluczone oraz ukrywanie przy otwartej nawigacji mobilnej, lightboxie i fokusie w formularzu,
- niezasłanianie fokusowanych elementów przez przyklejony nagłówek i dopasowanie odstępu przewijania do jego wysokości,
- dekorację serc na stronie kontaktowej: limit cząstek, wygaszenie animacji, redukcję ruchu, ukrycie dokumentu, brak reakcji na dotyk i niezakłócone działanie linków i formularza,
- działanie motywu, modalu informacji o projekcie i nawigacji mobilnej przy niedostępnym `localStorage`.

Zestaw smoke testów działa wyłącznie w Chromium. Wysyłka formularza jest przechwytywana lokalnie przez `page.route()`, więc test sprawdza żądanie wysłane przez przeglądarkę bez dostarczania zgłoszenia przez Netlify Forms. Testy lightboxa wykonują natywne przejścia pełnoekranowe w Chromium i symulują niedostępność, odrzucenie oraz opóźnione zakończenie żądania Fullscreen API. Ponowne otwarcie sprawdzają także na drugiej karcie portfolio. Test niedostępnego `localStorage` symuluje `SecurityError`. W tym scenariuszu wybory nie są utrwalane. Pokrycie układu responsywnego, regresji wizualnej i dostępności jest ograniczone.

Playwright wymaga jednorazowego pobrania przeglądarki — `npm install` nie robi tego automatycznie:

```bash
npx playwright install chromium
```

### Ciągła integracja (CI)

Workflow `CI` w GitHub Actions uruchamia się po pushu na `main`, dla pull requestów kierowanych do `main` oraz ręcznie z zakładki Actions. Używa Ubuntu 24.04, Node.js 22.x i pamięci podręcznej npm opartej na `package-lock.json`.

CI instaluje zależności przez `npm ci`, sprawdza źródła przez `npm run check` i instaluje Chromium z zależnościami systemowymi przez `npx playwright install --with-deps chromium`. Następnie `npm run test:smoke` buduje wersję produkcyjną do `dist/` i uruchamia smoke testy w Chromium. Wdrożenie odbywa się osobno, ręcznie przez Netlify CLI.

### Wdrożenie

- Artefaktem przeznaczonym do hostingu jest katalog `dist/`, generowany komendą `npm run build`. Katalog jest wykluczony z repozytorium, więc wdrożenie wymaga wykonania builda.
- Repozytorium nie zawiera pliku `netlify.toml` — ustawienia builda i publikacji są utrzymywane poza repozytorium. Build kopiuje `_redirects` i generuje `_headers` w katalogu głównym `dist/`. Netlify odczytuje oba pliki z publikowanego katalogu.
- Reguła `/*` w `_headers` ustawia CSP i dodatkowe nagłówki bezpieczeństwa dla zasobów statycznych. HSTS pozostaje zarządzane przez Netlify. Po wdrożeniu sprawdź nagłówki CDN dla strony głównej, formularza i nieistniejącej ścieżki.
- `_redirects` przekierowuje kodem 301 osiem wcześniejszych polskich adresów stron bezpośrednio na obecne adresy kanoniczne, np. `/oferta.html` i `/oferta` na `/offer.html`. Obejmuje formy z rozszerzeniem i bez niego, ponieważ Netlify publikował obie, a parametry zapytania, np. `package`, są przekazywane do adresu docelowego. Reguły działają wyłącznie na Netlify — `npm run dev` i `npm run preview` ich nie stosują.
- Formularz kontaktowy jest przygotowany pod Netlify Forms: `data-netlify="true"`, `netlify-honeypot="bot-field"`, ukryte pole `form-name` oraz `action="/thank-you.html"`. Poza środowiskiem obsługującym Netlify Forms wysyłka nie zostanie przetworzona.
- Adresy kanoniczne, `og:url`, `robots.txt` i `sitemap.xml` wskazują na origin `https://ds-ceremonial-pr02-everafterring.netlify.app`.

### Dostępność

- Każda strona zawiera link pomijający prowadzący do `#main`, z widocznym stanem `:focus-visible`.
- Layout korzysta z semantycznych elementów `header`, `nav`, `main` i `footer`. W stopce nawigacje z profilami autora i linkami prawnymi mają własne etykiety `aria-label`, natomiast kolumny „Nawigacja” i „Kontakt” mają nad listami widoczne nagłówki, bez etykiet ARIA. Grupa linków w modalu projektu (`role="group"`) ma własną etykietę.
- Przycisk nawigacji używa `aria-expanded` i `aria-controls`, a aktywna pozycja menu jest oznaczana `aria-current="page"`.
- Zamknięty panel nawigacji mobilnej jest pomijany przy ustawianiu fokusa, obsłudze wskaźnika i tworzeniu drzewa dostępności. Otwarcie ustawia fokus na pierwszym linku, a `Tab` i `Shift+Tab` przechodzą w pętli przez linki, CTA i przycisk zamykania. Atrybut `inert` izoluje tło do zamknięcia menu lub przejścia na układ desktopowy. Zamknięcie przywraca fokus na przycisk menu. Od 1024 px fokus z ukrywanego przycisku trafia na pierwszy link, a fokus w panelu pozostaje na bieżącym elemencie. Po powrocie do trybu mobilnego fokus z zamykanego panelu trafia na przycisk.
- Modal informacji o projekcie ma `role="dialog"`, `aria-modal="true"` oraz powiązany tytuł i opis (`aria-labelledby`, `aria-describedby`).
- Otwarty modal przenosi fokus na kontener dialogu (`tabindex="-1"`) i utrzymuje go w pułapce fokusa (`js/utils.js`); zamknięcie klawiszem `Escape`, przyciskiem akceptacji lub kliknięciem tła zwalnia pułapkę i przywraca fokus na wcześniej aktywny element, jeśli nadal istnieje poza modalem.
- Każde zdjęcie portfolio na `portfolio.html` jest opakowane w zwykły przycisk z etykietą `aria-label` nazywającą akcję i realizację (na przykład „Powiększ zdjęcie: Royal Classic”), z zachowanym tekstem alternatywnym obrazu, widocznym stanem `:focus-visible` i kursorem `zoom-in`.
- Lightbox używa natywnego `dialog` otwieranego przez `showModal()`. Początkowy fokus trafia na przycisk zamknięcia. `Tab` i `Shift+Tab` przechodzą w pętli przez przyciski poprzedniego i następnego zdjęcia, pełnego ekranu i zamknięcia w widoku standardowym, natywnym pełnym ekranie i pełnym ekranie realizowanym przez CSS. Przycisk pełnego ekranu podaje nazwę bieżącej akcji. Zmianę zdjęcia ogłasza element `role="status"` z pozycją i tytułem. Przy powiększeniu strony gestem poziomy ruch palca przesuwa widok zamiast zmieniać zdjęcie. Tytuł i opis zdjęcia pozostają powiązane z dialogiem przez `aria-labelledby` i `aria-describedby`. `Escape` wraca z pełnego ekranu do widoku standardowego, w którym kolejne naciśnięcie zamyka dialog. Przycisk zamknięcia działa w każdym trybie, a kliknięcie tła zamyka widok standardowy. Po zamknięciu fokus wraca na przycisk otwierający, jeśli nadal należy on do dokumentu.
- `css/base.css` definiuje wspólny styl `:focus-visible` dla linków, przycisków i pól formularza.
- Redukcja ruchu jest obsługiwana zarówno w CSS (`css/base.css`, `css/components/nav.css`, `css/components/project-notice.css`, `css/components/lightbox.css`, `css/components/install-banner.css`, `css/sections/hero.css`), jak i w modułach hero i dekoracji serc, które nasłuchują zmian `prefers-reduced-motion`.
- Dekoracja serc ma `aria-hidden="true"`, a jej element `canvas` nie przyjmuje fokusa ani zdarzeń wskaźnika. Działa tylko dla myszy przy `(hover: hover) and (pointer: fine)`, a włączenie redukcji ruchu lub ukrycie dokumentu natychmiast ją czyści.
- Formularz kontaktowy używa powiązanych etykiet, `aria-describedby` dla komunikatów błędów i regionu statusu `aria-live="polite"`.
- Pole walidowane, które nie przeszło walidacji, dostaje `aria-invalid="true"`; atrybut jest usuwany, gdy pole staje się poprawne — razem z komunikatem błędu.
- Region statusu formularza (`aria-live="polite"`) jest dostępny również wtedy, gdy jest pusty. Nieudana próba wysłania aktualizuje komunikat zbiorczy, który znika po poprawieniu wszystkich walidowanych pól.
- Przełącznik motywu ma stałą nazwę dostępną „Tryb ciemny”. Atrybut `aria-pressed` ma wartość `true`, gdy aktywny jest ciemny motyw.

Zakres nie obejmuje formalnego audytu zgodności — powyższe punkty opisują zaimplementowane mechanizmy.

### SEO

- Dziesięć stron deklaruje w HTML własny `title`, `meta name="description"` i `link rel="canonical"`.
- Każda z tych stron zawiera pełny zestaw metadanych Open Graph (wraz z wymiarami i typem obrazu) oraz Twitter Card `summary_large_image`.
- Każda z tych stron zawiera dwa bloki JSON-LD: `WebPage` z adresem kanonicznym strony, powiązany przez `isPartOf` ze wspólnym blokiem `WebSite`, którego opis wskazuje demonstracyjny charakter projektu. Dane strukturalne nie deklarują działającego podmiotu gospodarczego ani danych kontaktowych.
- Strona błędu `404.html` ma własny `title` i `meta name="description"`. Jej HTML pomija deklarację kanoniczną, metadane Open Graph i Twitter Card oraz dane strukturalne.
- `robots.txt` zezwala robotom na dostęp do całego serwisu (`Allow: /`) i wskazuje `sitemap.xml`.
- `sitemap.xml` zawiera dziewięć stron projektu i dokumentów prawnych dopuszczonych do indeksowania. `thank-you.html` zachowuje własny adres kanoniczny i pozostaje poza mapą wraz z `404.html`.
- `thank-you.html` i `404.html` deklarują `meta name="robots"` z wartością `noindex, follow`. Obie strony pozostają dostępne dla użytkowników i robotów, które mogą odczytać dyrektywę i śledzić odnośniki. O faktycznym indeksowaniu adresów decydują wyszukiwarki.

### PWA i obsługa offline

- Baner instalacji pojawia się tylko po zdarzeniu `beforeinstallprompt` i po 15 sekundach widoczności strony poza początkowym komunikatem o projekcie. Przycisk otwiera okno przeglądarki. Dostępność zależy od przeglądarki. Baner pomija tryb samodzielny oraz strony prawne i techniczne. Testy symulują zdarzenie, bez instalowania aplikacji.

- `assets/favicon/site.webmanifest` definiuje `name`, `short_name`, `description`, kanoniczny adres startowy `/` (`start_url`), `scope` `/`, `display` `standalone`, kolory oraz ikony 96, 180, 192 i 512 px. Jawne `id` `/index.html` zachowuje dotychczasową tożsamość aplikacji po zmianie adresu startowego.
- Manifest zawiera trzy skróty (Oferta, Realizacje, Kontakt) z własnymi ikonami oraz dwa zrzuty ekranu (wide 1440×900 i mobile 390×844).
- Strony deklarują `meta name="theme-color"` aktualizowany razem ze zmianą motywu.
- Repozytorium nie zawiera service workera ani rejestracji service workera, dlatego serwis nie udostępnia cache'owania offline.

### Wydajność

- Build produkcyjny (Vite) bundluje i minifikuje CSS oraz JavaScript, a pliki wynikowe otrzymują w nazwie hash treści. `js/theme-bootstrap.js` jest minifikowany i wstawiany inline, więc nie wymaga osobnego żądania przed pierwszym malowaniem.
- Fotografie są osadzane w responsywnych elementach `picture` z wariantami AVIF i WebP oraz zapasowym JPEG. HTML podaje `srcset` i `sizes` dla każdego formatu.
- Elementy `img` fotografii mają jawne `width`, `height` i `decoding="async"`. Zdjęcia w kartach strony głównej i portfolio mają `loading="lazy"`. Nagłówek i stopka współdzielą bezstratne, przezroczyste logo WebP 320 × 320 px wyświetlane w rozmiarach 40, 48 i 80 px CSS.
- `scripts/optimize-images.mjs` zapisuje JPG z `quality: 82` i `mozjpeg`, WebP z `quality: 80` oraz AVIF z `quality: 50`, bez powiększania obrazów źródłowych.
- Warianty mają szerokości 400, 800 i 1200 px — z pominięciem większych od źródła — oraz natywną szerokość źródła po zastosowaniu orientacji EXIF. Skrypt sprawdza wymiary każdego zapisanego pliku, wykonuje jednocześnie najwyżej dwie operacje Sharp i raportuje liczbę oraz rozmiar wariantów w każdym formacie.
- Fonty są hostowane lokalnie jako subsety WOFF2 z `font-display: swap` i podziałem `unicode-range` na `latin` oraz `latin-ext`.
- Dekoracja serc używa jednej pętli `requestAnimationFrame`, która działa tylko do zaniknięcia ostatniego serca.

Repozytorium nie zawiera wyników pomiarów wydajności, dlatego powyższe punkty opisują wyłącznie zaimplementowane mechanizmy.

### Dane i trwałość stanu

- Treść stron jest statyczna i zapisana bezpośrednio w plikach HTML. Projekt nie zawiera backendu, bazy danych, kont użytkowników ani komunikacji z API.
- Wpisy `localStorage` opisane w `cookies.html` obejmują motyw (`everafterring-theme`), akceptację komunikatu (`everafterringProjectNoticeAccepted`) i czas zamknięcia banera lub odmowy instalacji (`everafterringInstallDismissedAt`). Ostatni wpis ukrywa baner na siedem dni. Usunięcie go znosi blokadę przy kolejnej wizycie. Bez pamięci wybór działa tylko na bieżącej stronie.
- Zapis motywu jest odporny na brak dostępu do `localStorage` — przełącznik działa wtedy w obrębie bieżącej strony.
- Dane z formularza kontaktowego nie są przechowywane w przeglądarce; ich przetwarzanie zależy od Netlify Forms po stronie hostingu.

### Utrzymanie projektu

- Treść stron edytuje się w plikach HTML w katalogu głównym.
- Zmiany w nagłówku, nawigacji, stopce, banerze instalacji lub modalu projektu należy wprowadzać w `partials/header.html` i `partials/footer.html`, nigdy w poszczególnych stronach.
- Baner instalacji nie jest inicjalizowany na stronach z `data-project-notice-skip` lub `data-install-skip` na `<body>`. `data-install-skip` mają `thank-you.html` i `404.html`; nowa strona, która nie powinna proponować instalacji i nie ma `data-project-notice-skip`, wymaga tego atrybutu.
- Nowa strona wymaga dodania wpisu w tablicy `htmlPages` w `scripts/html-shell.mjs` — ta sama lista definiuje wejścia MPA w `vite.config.js` — a strona należąca do nawigacji głównej dodatkowo w `primaryNavPages` oraz w `partials/header.html`; adresy publiczne dodaje się do `sitemap.xml`. Nazwy plików HTML są angielskie, pisane małymi literami w kebab-case; zmiana nazwy opublikowanej strony wymaga reguły w `_redirects`.
- Nowy plik CSS wymaga zarejestrowania importu w `css/main.css`, a nowy moduł JS — wywołania w `js/app.js`.
- Selektory DOM definiuje lokalnie moduł, który z nich korzysta; projekt nie ma wspólnego rejestru selektorów.
- Nowe fotografie dodaje się do `assets/img-src/`, a warianty generuje komendą `npm run optimize:images` do wersjonowanego katalogu `assets/img/`. Przed generowaniem skrypt wykrywa kolizje nazw bazowych w obrębie katalogu, niezależnie od rozszerzenia i wielkości liter. Sprawdza też czytelność metadanych oraz poprawność wymiarów zapisanych w pliku i skorygowanych o orientację EXIF. Błędy dekodowania, kodowania lub zapisu mogą wystąpić po utworzeniu wcześniejszych wariantów. Skrypt raportuje nieaktualne warianty i pozostawia je na dysku.
- Źródło logo znajduje się w `assets/img-src/logo/logo.svg`, poza buildem produkcyjnym. Wersjonowany `assets/logo/logo.webp` eksportuje się osobno w Sharp z `density: 144`, `resize(320, 320)` i bezstratnym WebP (`lossless: true`, `effort: 6`). Skrypt wariantów fotografii pomija SVG.
- Katalog `dist/` jest generowany i wykluczony z repozytorium — nie należy edytować go ręcznie.
- Klucz `everafterring-theme` jest współdzielony przez `js/theme-bootstrap.js` i `js/modules/theme.js`. Klucz `everafterringProjectNoticeAccepted` należy do `js/modules/project-notice.js`, a `everafterringInstallDismissedAt` do `js/modules/install-banner.js`. Zmiana klucza wymaga aktualizacji jego deklaracji, opisu w `cookies.html` i odpowiadającej stałej testowej: dla motywu i modalu projektu w `tests/support/app.js`, a dla banera w `tests/install-banner.spec.js`.

### Licencja

Projekt jest objęty własnościową licencją KP_Code (wersja 1.0) opisaną w [LICENSE.md](LICENSE.md). Nie jest to licencja open source ani przekazanie do domeny publicznej; `package.json` deklaruje `SEE LICENSE IN LICENSE.md`.

Licencja jest dwujęzyczna, a w razie rozbieżności rozstrzygająca jest wersja polska. Właścicielem praw jest Kamil Król — KP_Code.

Materiały podmiotów trzecich podlegają własnym warunkom. Repozytorium zawiera licencje OFL 1.1 dla fontów oraz licencje i noty dla ikon i kodu zewnętrznego. [Cormorant Garamond OFL](assets/fonts/Cormorant-Garamond-OFL.txt) · [Inter OFL](assets/fonts/Inter-OFL.txt) · [Nota Intera](assets/fonts/Inter-NOTICE.txt) · [Licencje i noty ikon oraz kodu](assets/licenses/)

### Atrybucje

Build kopiuje licencje i noty z katalogów `assets/fonts/` i `assets/licenses/` pod odpowiadające im ścieżki w `dist/assets/`. Opis źródeł i ograniczeń weryfikacji pozostaje w repozytorium. [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)

## EN

### Project Overview

EverAfter Ring is a static, multi-page website in Polish, built with HTML, CSS, and Vanilla JavaScript. The repository contains eleven top-level pages: home, offer, services, portfolio, about, contact form, form confirmation, three legal documents, and a custom 404 error page.

This KP_Code Digital Studio portfolio project demonstrates a website for a fictional wedding brand. The shared footer provides a persistent disclosure, which the project notice and legal pages supplement. Generated portfolio photographs illustrate fictional wedding concepts. The contact details, location, and social profiles belong to the project author.

The shared header and footer are maintained as partials and inserted into HTML by the same Vite transformation in development and during the production build. Vite is the development, build, and preview tool — not a runtime framework — and the production version is generated into `dist/`.

### Live Version

[https://ds-ceremonial-pr02-everafterring.netlify.app/](https://ds-ceremonial-pr02-everafterring.netlify.app/)

The home page declares this address as its canonical URL in HTML. `robots.txt` points to the sitemap, whose entries use the same origin. While this document was prepared, the address returned the EverAfter Ring home page.

### Key Features

- Multi-page structure based on top-level HTML files, without client-side routing.
- Shared `header` and `footer` from `partials/`, with the active page marked by `aria-current="page"` based on the HTML document name in both Vite modes.
- Navigation uses mobile mode below 1024 px and desktop mode from 1024 px. Crossing the breakpoint switches modes. The panel toggle uses `aria-expanded` and `aria-controls`. The open panel traps focus and closes via the toggle, `Escape`, or a link click.
- Light/dark theme toggle persisted in `localStorage` under the `everafterring-theme` key, synchronized across tabs through the `storage` event and reflected in `meta[name="theme-color"]`.
- A separate `js/theme-bootstrap.js` script loaded synchronously in `<head>` before the stylesheet, setting `data-theme` on `<html>`; with no stored choice it falls back to `prefers-color-scheme`. The production build minifies it and inlines it in the same position, so it stays synchronous and runs before the first paint.
- The contact form routes messages to KP_Code Digital Studio. Wedding fields, including package selection, demonstrate the inquiry flow. The form uses client-side validation (`novalidate`, per-field messages, focus on the first invalid field) and an `aria-live="polite"` status region. Netlify Forms handles submission with a honeypot and a redirect to `thank-you.html`.
- While a submission is pending, the submit button is disabled and submitting the form again sends no further request. “Przerwij oczekiwanie” (Stop waiting) stops loading in the browser, re-enables submission without losing the entered values, and warns that resending may create a duplicate; it does not cancel server-side processing. Returning through browser history resets the pending state, and the `package` URL parameter does not override the package selection the browser restores.
- Project notice modal (`role="dialog"`, `aria-modal="true"`) with acceptance stored in `localStorage` under the `everafterringProjectNoticeAccepted` key and previous focus restored.
- The portfolio lightbox on `portfolio.html` opens nine photos in a shared native `dialog` from a mouse double-click, a single tap, or `Enter` or `Space`. A double-click or double tap on the open photo and the fullscreen button switch viewing modes. The previous and next buttons, `ArrowLeft` and `ArrowRight`, and horizontal swipes cycle through the photos without closing the dialog or leaving fullscreen, and an indicator shows the position in the collection. The order and number of photos come from the cards on the page. Native fullscreen uses the photo panel. If the API is unavailable or rejects the request, CSS fits the panel to the viewport. The lightbox clones the card’s `picture`, keeps the AVIF, WebP, and JPG variants up to 1448 px, and adjusts `sizes` for the active mode.
- Header scroll state with hysteresis (class added above 96 px, removed below 48 px), updated inside `requestAnimationFrame`.
- Pointer-driven hero image motion, started and stopped according to the current `prefers-reduced-motion` state.
- Locally rendered panel with the author’s address and a link that opens the location in Google Maps in a new tab.
- Decorative hearts on a `canvas` in the free space below the location panel on the contact page. They appear only while the mouse moves inside that area, at most 24 at a time, and fade out within 1.3 s.

### Tech Stack

**Runtime**

- HTML5
- CSS with custom properties and layered imports
- Vanilla JavaScript as ES modules
- application code runs in the browser without a framework or npm packages declared in `dependencies`

**Build tooling**

- Node.js and npm
- `vite` `^8.2.6` — development server, production build, and build preview
- `sharp` `^0.35.5` — image variant generation
- `@playwright/test` `^1.62.1` — Chromium smoke tests
- `vite.config.js` — MPA configuration and the project-specific development and build plugins
- `playwright.config.js` — configuration for the tests run against the production preview
- custom scripts in `scripts/html-shell.mjs`, `scripts/security-headers.mjs`, and `scripts/optimize-images.mjs`

`vite`, `sharp`, and `@playwright/test` are the project's only direct dependencies. All three are development dependencies. The production package includes third-party code added during the build, including the `modulepreload` polyfill emitted by Vite. [Bundled code attributions](THIRD-PARTY-NOTICES.md#development-dependencies)

**Local development and preview**

- Vite development server on port 8181 (`npm run dev`, also started through `start-local-preview.bat`)
- preview of the built `dist/` directory on port 8182 (`npm run preview`)

**Assets and metadata**

- JPG, WebP, AVIF, SVG
- local WOFF2 fonts (Cormorant Garamond, Inter)
- `robots.txt`, `sitemap.xml`, `_redirects`
- JSON-LD structured data
- `assets/favicon/site.webmanifest`

**External services and links**

- Netlify Forms (contact form attributes)
- Google Maps (external link on `contact.html`)

### Architecture

- **Pages** — each page is a standalone HTML file at the repository root with a full metadata set and its own content; `main` is the target of the `#main` skip link. `404.html` is the exception, carrying a deliberately reduced metadata set — see the SEO section.
- **Partials** — the source `header` and `footer` elements are hosts carrying `data-partial` and `data-partial-src`. The Vite plugin calls `resolveSharedShell()` from `scripts/html-shell.mjs` in development and during the build: it replaces the hosts with resolved markup and sets `aria-current="page"` based on the document name. The browser receives the resolved shell in the initial HTML response, without fetching partials through JavaScript.
- **CSS** — `css/main.css` is the single entry point and imports tokens, fonts, base, layout, components, and sections in order. Theme values are defined as custom properties in `css/tokens.css`, with the dark variant under `:root[data-theme="dark"]`.
- **JavaScript** — after the synchronous theme bootstrap, `js/app.js` uses `onReady()` to initialize the theme, header scroll state, navigation, form, hero, contact card decoration, project notice, portfolio lightbox, and PWA install banner in that order. The notice skips `terms.html`, `privacy-policy.html`, and `cookies.html`, which carry `data-project-notice-skip` on `<body>`. Initialization does not wait for partials. Every module checks for its own markup first, so the lightbox initializes on `portfolio.html` only and the heart decoration (`js/modules/heart-trail.js`) on `contact.html` only. DOM helpers and the focus trap live in `js/utils.js` and interaction logic in `js/modules/`. Each module declares the selectors it uses locally.
- **Two JS entry points** — `js/app.js` is an ES module bundled by Vite, while `js/theme-bootstrap.js` stays a separate file outside the bundle: development loads it as a classic script, and the build minifies it and inlines it in the same position, because it must run synchronously before styles render.
- **Images** — photography masters live in `assets/img-src/`, and `scripts/optimize-images.mjs` generates variants in `assets/img/`. Photographs use the `picture` element with AVIF, WebP, and JPG in that order.
- **Build** — `vite.config.js` declares the eleven HTML entries (`appType: "mpa"`), the shared-shell plugin backed by `scripts/html-shell.mjs`, and the static asset copy that excludes `assets/img-src/`. The build generates the `dist/` directory, which is excluded from the repository by `.gitignore` and should not be edited manually.
- **Output file names** — bundled CSS and JavaScript land in `dist/css/` and `dist/js/` with a content hash in the file name. The build copies assets at their authored paths, excluding `assets/img-src/`. The manifest, metadata, and `srcset` attributes use these paths. `assetsInlineLimit: 0` disables automatic asset inlining. The shared-shell plugin explicitly inlines the theme bootstrap in the production HTML.

### Project Structure

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml          # GitHub Actions verification workflow
├── assets/
│   ├── favicon/            # icon and PWA installation assets, including site.webmanifest
│   ├── fonts/              # local WOFF2 subsets and their licenses
│   ├── img/                # generated image variants (JPG, WebP, AVIF)
│   ├── img-src/            # photography masters and original logo
│   ├── licenses/           # licenses for distributed icons and third-party code
│   ├── logo/               # shared-shell WebP logo
│   └── og-img/             # images for Open Graph and Twitter Card metadata
├── css/
│   ├── components/         # shared UI component styles
│   ├── sections/           # page section styles
│   ├── base.css
│   ├── fonts.css
│   ├── layout.css
│   ├── main.css            # single CSS entry point
│   └── tokens.css
├── docs/
│   ├── archive/
│   │   ├── audits/         # archived project audits
│   │   ├── improvements/   # archived improvement reports
│   │   └── plans/          # archived completed project plans
│   └── CHANGELOG.md
├── js/
│   ├── modules/            # interaction initialization and DOM helpers
│   ├── app.js              # ESM entry point
│   ├── theme-bootstrap.js  # separate script (IIFE) inlined by the build
│   └── utils.js
├── partials/
│   ├── footer.html         # footer, install banner, and project notice modal
│   └── header.html         # header, navigation, theme toggle
├── scripts/
│   ├── check.mjs           # source consistency check without a build (npm run check)
│   ├── html-shell.mjs      # shared shell, navigation validation, theme bootstrap inlining
│   ├── optimize-images.mjs # image variant generation
│   └── security-headers.mjs # dist/_headers generation (CSP and security headers)
├── tests/
│   ├── support/            # shared localStorage keys, test state setup, and preview applying dist/_headers
│   └── *.spec.js           # Playwright smoke tests (Chromium)
├── *.html                 # standalone site pages, including the error page below
├── 404.html                # custom error page, excluded from sitemap.xml
├── _redirects              # 301 redirects from the previous addresses (Netlify)
├── robots.txt
├── sitemap.xml
├── start-local-preview.bat
├── package.json
├── playwright.config.js
├── vite.config.js
├── LICENSE.md
└── THIRD-PARTY-NOTICES.md
```

The source of truth for HTML entries is `htmlPages` in [`scripts/html-shell.mjs`](scripts/html-shell.mjs), and for CSS imports — [`css/main.css`](css/main.css).

### Installation

Use a Node.js version within the `^20.19.0 || >=22.12.0` range declared in `package.json`. The GitHub Actions workflow specifies Node.js `22.x`.

Dependencies are required to run the development server, the production build, the build preview, the tests, and image optimization.

```bash
npm install
```

### Local Development

```bat
start-local-preview.bat
```

The script runs, in the project directory:

```bash
npm run dev
```

The preview is available at `http://localhost:8181/`. The Vite server is required to transform the source HTML documents and serve ES modules.

In development, Vite inserts the current partial content before sending HTML and reloads pages when `partials/header.html` or `partials/footer.html` changes. `js/theme-bootstrap.js` remains a separate classic script loaded synchronously before the stylesheet; the production build minifies it and inlines it in the same position.

### Available Scripts

| Script | Behavior |
| --- | --- |
| `npm run dev` | Starts the Vite development server on port 8181. |
| `npm run build` | Builds the production version into `dist/`. Does not generate images. |
| `npm run preview` | Serves the built `dist/` directory on port 8182. |
| `npm run check` | Checks shared-shell contracts, local references, ID integrity, indexing policy, sitemap registration, canonical URLs, and the production origin. Runs without building or writing files. |
| `npm run test:smoke` | Builds `dist/` and runs the Playwright smoke tests (Chromium) against the production preview. |
| `npm run optimize:images` | Generates photography variants from `assets/img-src/` into `assets/img/`. |

### Production Build

```bash
npm run build
```

Full build sequence:

1. Emptying the `dist/` directory.
2. Transforming the eleven HTML pages: inlining the partials, setting `aria-current="page"` statically on the active primary-navigation link, and replacing the `js/theme-bootstrap.js` tag with a minified inline script.
3. Bundling and minifying CSS and JavaScript into `dist/css/` and `dist/js/`, with a content hash in the file names.
4. Copying the `assets/` directory without `assets/img-src/`, plus `robots.txt`, `sitemap.xml`, and `_redirects`, into `dist/`.

After writing the HTML, the build generates `dist/_headers`. The [security-headers.mjs](scripts/security-headers.mjs) script computes SHA-256 hashes from the executable inline scripts in the output files. The CSP allows the synchronous theme bootstrap and the 404 skip-link script to run.

The HTML transformation includes its own consistency checks and fails the build when a transformed file is not part of the `htmlPages` list, when a partial host or the synchronous theme bootstrap tag is missing from a source file, or when a page belonging to the primary navigation does not contain exactly one `nav__link` with `aria-current="page"`.

Image generation is not part of the build. `npm run build` does not modify version-controlled files in `assets/img/` — image variants are produced only by explicitly running `npm run optimize:images`.

The built directory can be checked locally:

```bash
npm run preview
```

The preview serves `dist/` at `http://localhost:8182/`.

### Source Consistency Check

```bash
npm run check
```

The command validates the maintained source without building anything. It neither creates nor modifies the `dist/` directory, writes no file, starts no server or browser, and uses Node built-in modules only — it requires no additional dependency.

Check scope (`scripts/check.mjs`):

- the shared-shell contracts for all eleven pages, run in memory through the same functions from `scripts/html-shell.mjs` that the build uses: the presence of the `header` and `footer` partial hosts, exactly one `nav__link` carrying `aria-current="page"` on a page belonging to the primary navigation, and the presence of the synchronous theme bootstrap tag,
- local reference resolution: `src`, `href`, `srcset` (each candidate separately), `data-partial-src`, and the form `action` in the pages and the partials, `url()` and `@import` in the CSS files, plus the icon, shortcut-icon, and screenshot `src` entries in `assets/favicon/site.webmanifest`,
- in-document ID integrity for each of the eleven pages after the shared header and footer are resolved in memory through `resolveSharedShell()`: unique `id` values (including between a page and an inserted partial) and an existing target for every ID referenced by `aria-labelledby`, `aria-describedby`, and `aria-controls` (each ID in the list separately), by `for` on a `<label>` element, and by fragment-only links such as `href="#main"`. The same ID on two different pages is valid. The ID check skips HTML comments and script contents,
- completeness and uniqueness of `sitemap.xml` entries against `htmlPages`, and matching canonical URLs to public page addresses. Homepage links use the canonical path `/`, which the checker resolves to `index.html`. `thank-you.html` has a canonical URL. The sitemap excludes `thank-you.html` and `404.html`. The check requires zero canonical declarations on `404.html`,
- indexing policy across the eleven documents after the shared shell is resolved. The checker requires a single `noindex, follow` declaration in the `<head>` of each utility page and detects `noindex` and `none` on the nine public pages in general and supported crawler-specific metadata,
- production-origin consistency with `homepage` in `package.json` for the `Sitemap` directive in `robots.txt`, sitemap entries, and site-owned URLs in HTML metadata (canonical, Open Graph, Twitter, and JSON-LD) and the site definition in the terms.

References are resolved relative to the file that declares them: pages and partials against the project root — the partials are injected into pages that live in the root — CSS files against their own location, and paths starting with `/` against the project root. Query strings and fragments do not affect the filesystem lookup. External addresses (`http:`, `https:`, `mailto:`, `tel:`, `data:`), fragment-only links, and the `<base href="/">` declaration are not treated as file references. Fragment-only links are instead checked as same-document ID references.

A passing run exits with code `0` and prints a summary of the pages, local references, and ID references checked. A failed contract exits with a non-zero code, and every problem is printed with its source file and description — for a local reference, also with the reference itself and the expected path; for an ID reference, with the attribute and the missing ID; and for a duplicate ID, with its value.

The command does not replace the others: `npm run build` enforces the same shell contracts while producing `dist/`, and `npm run test:smoke` verifies behavior in Chromium against the built preview. `npm run check` covers the source only, and it is the only one of the three that writes nothing.

### Testing

```bash
npm run test:smoke
```

The command builds `dist/`, starts the production preview, and runs Playwright tests against it in Chromium. The tests run on the built pages, so they exercise the same resolved shell and inlined theme bootstrap that ship to hosting. The preview host and port are pinned, and the tests never attach to a server left running from an earlier build.

The test preview reads `dist/_headers` and sends those headers in HTTP responses. The tests compare the CSP hashes with the scripts on every page and check the skip link on a local 404 response. Plain `npm run preview` does not read Netlify rules.

**Choosing verification for a change**

| Change type | Recommended verification | Additional checks based on risk |
| --- | --- | --- |
| Documentation only | Review content and links, and run `git diff --check`. | No build or browser tests, because site behavior is unchanged. |
| HTML / page content | `npm run check`. | Inspect the changed page in preview; run `npm run build` for HTML structure or transformation changes, and the relevant spec for behavior changes. |
| CSS | `npm run check` and inspect the affected view with `npm run dev`. | Check affected widths, themes, and focus states; run the relevant spec if interactions are affected, or `npm run build` if CSS processing is affected. |
| JavaScript module | `npm run check` and the relevant spec using the command below. | Manually check behavior not covered by tests; expand the spec selection for shared state or dependencies between modules. |
| Shared partials / shell contracts | `npm run check` and relevant specs, e.g. `tests/page-load.spec.js` and `tests/navigation.spec.js`, using the command below. | Check other affected pages and behaviors; run the full `npm run test:smoke` for broad impact. |
| Build configuration | `npm run check` and `npm run test:smoke` (build and full smoke suite). | Inspect affected files in `dist/` and the output with `npm run preview`; smoke tests do not cover the entire artifact. |

For an isolated change, checks covering the changed contract and its direct dependencies are sufficient. Expand verification when more areas are affected; the full smoke suite is not required for every small change. Visual inspection supplements tests, which do not check layout or appearance.

Run a selected existing spec against a fresh production build:

```bash
npm run test:smoke -- tests/<spec>.spec.js
```

Replace `<spec>` with a file name from `tests/`, e.g. `form-validation`; multiple spec paths can also be supplied. `test:smoke` builds `dist/` first, then passes the spec selection to Playwright, so a separate `npm run build` beforehand is redundant. Direct `playwright test` starts a preview of the existing `dist/`, so it may test stale files or fail if the directory is missing.

The specifications in [`tests/`](tests/) are the source of truth for current scenarios. They cover:

- representative page and shared-shell loading, plus primary and mobile navigation, including selected ARIA states and focus behavior,
- theme initialization, switching, persistence, and synchronization,
- the project notice modal: focus handling, dismissal, acceptance persistence, and access to legal documents without acceptance,
- the contact form: validation and error states in both themes, package preselection from the offer, the submission request and its pending state (duplicate blocking, stopping the wait, and return through browser history), and the recipient disclosure,
- opening the portfolio lightbox by mouse, keyboard, and emulated touch, navigation between photos, native fullscreen, the CSS fallback, dismissal, and focus restoration,
- the install banner: the appearance delay, native prompt outcomes, seven-day dismissal, excluded pages and modes, and hiding during open mobile navigation, the lightbox, or form focus,
- keeping focused controls clear of the sticky header, with the scroll offset following the header height,
- the heart decoration on the contact page: the particle limit, idle cleanup, reduced motion, a hidden document, no response to touch, and unaffected links and form input,
- theme, project notice modal, and mobile navigation operation when `localStorage` is unavailable.

The smoke suite runs only in Chromium. Form submission is intercepted locally with `page.route()`, so the test checks the request sent by the browser without delivering a submission through Netlify Forms. The lightbox tests exercise native fullscreen transitions in Chromium and simulate unavailable, rejected, and delayed Fullscreen API requests. They also check reopening on a second portfolio card. The unavailable-storage test simulates a `SecurityError`. Choices are not persisted in that scenario. Coverage of responsive layout, visual regression and accessibility is limited.

Playwright requires a one-time browser download — `npm install` does not perform it:

```bash
npx playwright install chromium
```

### Continuous Integration (CI)

The `CI` workflow in GitHub Actions runs on pushes to `main`, on pull requests targeting `main`, and when dispatched manually from the Actions tab. It uses Ubuntu 24.04, Node.js 22.x, and an npm cache keyed by `package-lock.json`.

CI runs `npm ci` to install dependencies, `npm run check` to verify the source, and `npx playwright install --with-deps chromium` to install Chromium and its system dependencies. `npm run test:smoke` then builds the production site into `dist/` and runs the Chromium smoke tests. Deployment is a separate manual operation through the Netlify CLI.

### Deployment

- The artifact intended for hosting is the `dist/` directory, generated by `npm run build`. The directory is excluded from the repository, so deployment requires running the build.
- The repository contains no `netlify.toml` — build and publish settings are maintained outside the repository. The build copies `_redirects` and generates `_headers` at the root of `dist/`. Netlify reads both files from the published directory.
- The `/*` rule in `_headers` applies CSP and complementary security headers to static assets. Netlify continues to manage HSTS. After deployment, check the CDN response headers for the homepage, the contact form and a missing path.
- `_redirects` sends the eight previous Polish page addresses directly to the current canonical addresses with a 301, for example `/oferta.html` and `/oferta` to `/offer.html`. It covers the forms with and without the extension, because Netlify published both, and query parameters such as `package` are passed on to the destination. The rules apply on Netlify only — `npm run dev` and `npm run preview` do not use them.
- The contact form is prepared for Netlify Forms: `data-netlify="true"`, `netlify-honeypot="bot-field"`, a hidden `form-name` field, and `action="/thank-you.html"`. Outside an environment that supports Netlify Forms, submissions will not be processed.
- Canonical URLs, `og:url`, `robots.txt`, and `sitemap.xml` all point to the `https://ds-ceremonial-pr02-everafterring.netlify.app` origin.

### Accessibility

- Every page includes a skip link targeting `#main`, with a visible `:focus-visible` state.
- The layout uses semantic `header`, `nav`, `main`, and `footer` elements. In the footer, the author-profile and legal-link navigations carry their own `aria-label`, while the “Nawigacja” (Navigation) and “Kontakt” (Contact) columns have visible headings above their lists, without ARIA labels. The link group in the project notice modal (`role="group"`) is also labelled.
- The navigation button uses `aria-expanded` and `aria-controls`, and the active menu item is marked with `aria-current="page"`.
- The closed mobile navigation panel is excluded from keyboard focus, pointer interaction, and the accessibility tree. Opening focuses the first link, and `Tab` and `Shift+Tab` cycle through the links, CTA, and close toggle. The `inert` attribute isolates the background until the menu closes or switches to desktop. Closing restores focus to the toggle. At 1024 px and above, focus on the hidden toggle moves to the first link, while focus inside the panel stays on the current control. On return to mobile, focus inside the closing panel moves to the toggle.
- The project notice modal uses `role="dialog"`, `aria-modal="true"`, and an associated title and description (`aria-labelledby`, `aria-describedby`).
- The open modal moves focus to the dialog container (`tabindex="-1"`) and keeps it in a focus trap (`js/utils.js`); closing via `Escape`, the accept button, or a backdrop click releases the trap and restores focus to the previously focused element when it still exists outside the modal.
- Every portfolio image on `portfolio.html` is wrapped in a plain button whose `aria-label` names the action and the portfolio item (for example "Powiększ zdjęcie: Royal Classic"), with the image's alternative text preserved, a visible `:focus-visible` state, and a `zoom-in` cursor.
- The lightbox uses a native `dialog` opened with `showModal()`. Initial focus lands on the close button. `Tab` and `Shift+Tab` cycle through the previous, next, fullscreen, and close buttons in standard view, native fullscreen, and the CSS fullscreen fallback. The fullscreen button is labelled with its current action. A `role="status"` element announces the position and title when the photo changes. On a pinch-zoomed page, horizontal drags pan the view instead of changing the photo. The photo title and description stay associated with the dialog through `aria-labelledby` and `aria-describedby`. `Escape` returns from fullscreen to standard view, where a second press closes the dialog. The close button works in every mode, and a backdrop click closes the standard view. Closing restores focus to the opening button if it is still connected to the document.
- `css/base.css` defines a shared `:focus-visible` style for links, buttons, and form fields.
- Reduced motion is handled both in CSS (`css/base.css`, `css/components/nav.css`, `css/components/project-notice.css`, `css/components/lightbox.css`, `css/components/install-banner.css`, `css/sections/hero.css`) and in the hero and heart decoration modules, which listen for `prefers-reduced-motion` changes.
- The heart decoration is `aria-hidden="true"`, and its `canvas` takes neither focus nor pointer events. It runs only for a mouse under `(hover: hover) and (pointer: fine)`, and enabling reduced motion or hiding the document clears it immediately.
- The contact form uses associated labels, `aria-describedby` for error messages, and an `aria-live="polite"` status region.
- A validated field that fails validation carries `aria-invalid="true"`; the attribute is removed once the field becomes valid, together with its error message.
- The form status region (`aria-live="polite"`) stays accessible while empty. An invalid submission updates the summary, which clears once all validated fields are valid.
- The theme toggle has the stable accessible name “Tryb ciemny” (Dark mode). Its `aria-pressed` state is `true` when the dark theme is active.

A formal conformance audit is out of scope — the points above describe implemented mechanisms.

### SEO

- Ten pages declare their own `title`, `meta name="description"`, and `link rel="canonical"` in HTML.
- Each of those pages includes a complete Open Graph metadata set (including image type and dimensions) and a Twitter Card of type `summary_large_image`.
- Each of those pages includes two JSON-LD blocks: a `WebPage` carrying the page's canonical URL, linked through `isPartOf` to the shared `WebSite` block whose description states the project's demonstration character. The structured data declares no operating business and no contact details.
- The `404.html` error page has its own `title` and `meta name="description"`. Its HTML omits the canonical declaration, Open Graph and Twitter Card metadata, and structured data.
- `robots.txt` allows crawlers to access the whole site (`Allow: /`) and points to `sitemap.xml`.
- `sitemap.xml` lists the nine project and legal pages eligible for indexing. `thank-you.html` retains its own canonical URL and stays out of the sitemap along with `404.html`.
- `thank-you.html` and `404.html` declare `meta name="robots"` with `noindex, follow`. Both pages remain accessible to users and crawlers, which can read the directive and follow links. Search engines decide which URLs to index.

### PWA and Offline Support

- The install banner requires a browser-provided `beforeinstallprompt` event and 15 seconds of visible page time outside the initial project notice. The button opens the native prompt. Browser support varies. Standalone mode, legal and utility pages are excluded. Tests simulate the event without installing the app.

- `assets/favicon/site.webmanifest` defines `name`, `short_name`, `description`, the canonical launch URL `/` (`start_url`), `scope` `/`, `display` `standalone`, colors, and icons at 96, 180, 192, and 512 px. The explicit `id` `/index.html` preserves the existing application identity after the launch URL change.
- The manifest includes three shortcuts (Oferta, Realizacje, Kontakt) with dedicated icons, and two screenshots (wide 1440×900 and mobile 390×844).
- Pages declare `meta name="theme-color"`, updated together with the theme change.
- The repository contains no service worker and no service worker registration, so the site provides no offline caching.

### Performance

- The production build (Vite) bundles and minifies CSS and JavaScript, and the emitted files carry a content hash in their names. `js/theme-bootstrap.js` is minified and inlined, so it costs no separate request before the first paint.
- Photographs use responsive `picture` elements with AVIF and WebP variants and a JPEG fallback. The HTML sets `srcset` and `sizes` for each format.
- Photo `img` elements have explicit `width`, `height`, and `decoding="async"` attributes. Card photographs on the home and portfolio pages use `loading="lazy"`. The header and footer share a lossless, transparent 320 × 320 px WebP logo displayed at 40, 48, and 80 CSS px.
- `scripts/optimize-images.mjs` writes JPG at `quality: 82` with `mozjpeg`, WebP at `quality: 80`, and AVIF at `quality: 50`, without enlarging source images.
- Variants are generated at 400, 800, and 1200 px — skipping widths above the source — plus the source's native width after EXIF orientation. The script verifies the dimensions of every written file, runs at most two Sharp operations at a time, and reports variant counts and sizes per format.
- Fonts are hosted locally as WOFF2 subsets with `font-display: swap` and `unicode-range` splitting into `latin` and `latin-ext`.
- The heart decoration uses a single `requestAnimationFrame` loop that runs only until the last heart has faded.

The repository contains no performance measurements, so the points above describe implemented mechanisms only.

### Data and State Persistence

- Page content is static and written directly into the HTML files. The project contains no backend, database, user accounts, or API communication.
- The `localStorage` entries documented in `cookies.html` cover theme (`everafterring-theme`), notice acceptance (`everafterringProjectNoticeAccepted`) and the timestamp of banner dismissal or native prompt refusal (`everafterringInstallDismissedAt`). The latter suppresses the banner for seven days. Deleting it resets eligibility on the next visit. Without storage, dismissal lasts only for the current page.
- Theme persistence tolerates unavailable `localStorage` — the toggle then works for the current page only.
- Contact form data is not stored in the browser; its processing depends on Netlify Forms on the hosting side.

### Project Maintenance

- Page content is edited in the HTML files at the repository root.
- Changes to the header, navigation, footer, install banner, or project notice modal belong in `partials/header.html` and `partials/footer.html`, never in individual pages.
- The install banner is not initialized on pages with `data-project-notice-skip` or `data-install-skip` on `<body>`. `thank-you.html` and `404.html` carry `data-install-skip`; a new page that should not offer installation and lacks `data-project-notice-skip` needs this attribute.
- A new page requires an entry in the `htmlPages` array in `scripts/html-shell.mjs` — the same list defines the MPA entries in `vite.config.js`; a page belonging to the primary navigation additionally requires entries in `primaryNavPages` and in `partials/header.html`, and public URLs are added to `sitemap.xml`. HTML filenames are English, lowercase, and kebab-case; renaming a published page requires a rule in `_redirects`.
- A new CSS file requires an import registered in `css/main.css`, and a new JS module requires a call in `js/app.js`.
- DOM selectors are defined locally in the module that uses them; the project has no shared selector registry.
- Add new photographs to `assets/img-src/` and run `npm run optimize:images` to generate variants in the version-controlled `assets/img/` directory. Before generation, the script checks for basename collisions within each directory regardless of extension and case. It also checks metadata readability and validates the stored and EXIF-adjusted dimensions. Decoding, encoding, or writing can fail after earlier variants have been written. The script reports stale variants and leaves them on disk.
- The logo master lives at `assets/img-src/logo/logo.svg` and is excluded from production builds. Export the version-controlled `assets/logo/logo.webp` separately with Sharp using `density: 144`, `resize(320, 320)`, and lossless WebP (`lossless: true`, `effort: 6`). The photography script skips SVG.
- The `dist/` directory is generated and excluded from the repository — it must not be edited manually.
- `js/theme-bootstrap.js` and `js/modules/theme.js` share the `everafterring-theme` key. `js/modules/project-notice.js` owns `everafterringProjectNoticeAccepted`, and `js/modules/install-banner.js` owns `everafterringInstallDismissedAt`. When changing a key, update its declarations, its description in `cookies.html`, and the matching test constant: in `tests/support/app.js` for the theme and project notice keys, and in `tests/install-banner.spec.js` for the banner key.

### License

The project is covered by the KP_Code proprietary project license (version 1.0) described in [LICENSE.md](LICENSE.md). It is not open-source software and not a dedication to the public domain; `package.json` declares `SEE LICENSE IN LICENSE.md`.

The license is bilingual, and the Polish version prevails in case of divergence. The rights owner is Kamil Król — KP_Code.

Third-party materials are subject to their own terms. The repository includes OFL 1.1 licenses for fonts and license notices for icons and third-party code. [Cormorant Garamond OFL](assets/fonts/Cormorant-Garamond-OFL.txt) · [Inter OFL](assets/fonts/Inter-OFL.txt) · [Inter notice](assets/fonts/Inter-NOTICE.txt) · [Icon and code notices](assets/licenses/)

### Attributions

The build copies licenses and notices from `assets/fonts/` and `assets/licenses/` to their corresponding paths under `dist/assets/`. The asset sources and verification limits are documented in the repository. [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)
