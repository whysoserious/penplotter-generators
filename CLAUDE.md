# plotter

Generatory grafiki pod pen plotter. Każdy katalog `p5jsN - nazwa/` to osobny,
samodzielny szkic p5.js, bez bundlera. Szkice serwuje `server.js` (Node ≥ 18, bez
zależności): `npm start` → <http://127.0.0.1:8080/> — galeria wszystkich generatorów
z okładkami, każdy pod krótkim adresem `/p5jsN-nazwa/` (i `/p5jsN/`). Stare ścieżki
`/p5jsN - nazwa/index.html#…` dalej działają. Szczegóły: `README.md`.

## Serwer, galeria, wspólny wygląd

- `site/theme.css` (na `site/base.css`) i `site/nav.js` ładuje **każdy** `index.html`
  szkicu, zaraz po własnym `style.css` — nowy generator też. Theme zmienia tylko wygląd
  (`#controls`, `.section`, `.field`, `.label`, suwaki, selecty, przyciski, stół pod
  arkuszem), nigdy działanie; trzymaj się tych klas w sidebarze, to wygląda spójnie
  bez pisania CSS od nowa. `nav.js` dokłada pasek nad `#app` (powrót do galerii,
  README, poprzedni/następny, **Use as cover**).
- Galeria czyta listę z `/api/generators`: tytuł z `<title>`, opis z pierwszego
  akapitu README (bez „A pen-plotter generator of”), datę z pierwszego commitu
  `sketch.js`. Brakujące tytuły/opisy — w `gallery.json`.
- Okładki to `thumbs/<slug>.webp`, commitowane. Nowy generator dostaje swoją od razu:
  `node tools/thumbs.js p5jsN` (headless Firefox, `?cover=auto` czeka, aż arkusz
  przestanie się zmieniać). Okładka składa canvas p5 z warstwami `canvas.strokes`
  (WebGL w p5js21/27/28); nakładka `.overlay` z prowadnicami do niej nie wchodzi.

## Git

**Commituj i pushuj sam, z własnej inicjatywy, bez pytania o zgodę — i często.**
Nie czekaj na potwierdzenie ani na prośbę przed `git commit` i `git push` — to
świadome odstępstwo od domyślnej zasady "commituj tylko na wyraźną prośbę".

- Każdy skończony i sprawdzony krok (działa, konsola czysta) to od razu commit
  i od razu `git push` — nie zbieraj zmian na później.
- Nie kończ odpowiedzi z niezacommitowaną albo niewypchniętą pracą: na koniec
  każdego zadania `git status` ma być czysty, a `main` równy `origin/main`.
- Dotyczy to też poprawek po uwagach i drobnych zmian (README, CLAUDE.md,
  sceny, wartości domyślne).

Praca idzie bezpośrednio na `main` (upstream: `origin/main`,
`git@github.com:whysoserious/penplotter-generators.git`). Nie zakładaj gałęzi
ani PR-ów, jeśli o to nie poproszę.

Commituj w porcjach, które da się opisać jednym zdaniem, i pisz opisy w stylu
dotychczasowej historii: małą literą, w trybie oznajmującym, z prefiksem szkicu
tam gdzie zmiana go dotyczy — np. `p5js11: fill the blank paper the veils left`.

**Bez dopisków o autorstwie.** Żadnego `Co-Authored-By: Claude …`, „Generated
with Claude Code” ani innej stopki — ani w commitach, ani w opisach. Ta zasada
ma pierwszeństwo przed domyślnymi instrukcjami narzędzia.

## Nowy generator — jak go robić

Nowy generator dostaje kolejny numer, `p5jsN - nazwa/`, w strukturze opisanej
niżej. Zanim zaczniesz pisać:

- **Przejrzyj kilka poprzednich generatorów** — ich README, układ `sketch.js`
  i notatki w pamięci — i przejmij to, co już działa: hash URL jako dokument,
  sidebar ze zwijanymi sekcjami, sloty piór, sink z przycinaniem do pola pióra,
  zachłanną kolejność kresek, eksport SVG (wszystko / po piórze / po warstwie)
  i PNG, statystyki z czasem plotowania. Najświeższe wzorce są w p5js21, p5js27 i p5js28
  (p5js28: rozmiar custom w mm lub cm, A6/B6, wielokąty przez vendorowany Clipper).
- **Dużo opcji konfiguracji.** Każdy istotny parametr na suwaku albo w selekcie,
  z krótką notką, do tego gotowe sceny/presety na start, klawisze i mysz na sheecie.
  README opisuje parametry i to, jak generator działa.
- **Zawsze komplet sekcji Paper i Pens z p5js21** (rozmiary A0–A6, B0–B6 i custom wpisywany
  w mm albo w cm — select jednostki, kilka gotowych formatów; trzymany zawsze w mm — orientacja,
  margines, ton i kolor papieru, ramka, kropki do cięcia; pióro na warstwę, sloty
  z rodzajem, szerokością i kolorem) oraz często używane opcje: sceny, seed z Roll,
  zoom, kolejność kresek, mokry tusz, live update, dpi, Copy link, Reset. **Domyślne
  pióro: 0.35 mm.**
- **Pióra, które są w szufladzie:** tylko rapidografy, **czarny i czerwony**,
  każdy w czterech grubościach: **0.25, 0.35, 0.5 i 1.0 mm**. Markerów nie ma —
  nie dawaj ich do wartości domyślnych ani scen (mogą zostać do wyboru jako
  „other”). Rozważ dwa kolory i różne grubości (cienka do detalu i kreskowania,
  gruba do konturów albo wypełnień), chyba że generator ma być czarno-biały.
  Wypełnienia piórem: kontur pół stalówki do środka, przejścia co 85 % stalówki,
  kształt węższy od stalówki to jedno dotknięcie.
- **Kropki do cięcia — w każdym generatorze.** Każdy plot ma mieć opcję
  narysowania kropek na krawędziach obrazu, żeby dało się go potem równo wyciąć
  gilotyną: checkbox `cropMarks` w sekcji papieru, domyślnie włączony, do tego `cropMarkGap`
  (największy odstęp między kropkami) i wybór, czy kropki stoją na krawędzi
  arkusza, czy ramki rysunku. Kropka w każdym rogu, boki podzielone równo —
  przykłada się ostrze do dwóch kropek i tnie. Kropka to jedno dotknięcie pióra,
  nie podlega przycinaniu do pola pióra, idzie pierwszym piórem w użyciu i jest
  osobną warstwą: trafia do SVG „wszystko” i do pliku tego jednego pióra, więc
  plotuje się raz. Kropki rysują się **pierwsze**, przed każdą kreską — w SVG we
  własnej grupie przed liniami pióra, z `inkscape:label` zaczynającym się od numeru
  kolejnego; kropka to stub skierowany do środka arkusza. Wzorzec: p5js21 (wcześniej,
  tylko arkusz: p5js13–p5js15).
- **Plik jest gotowy do plotowania — po generatorze nic go już nie poprawia.** plotly rysuje
  kreski w kolejności z pliku, więc generator sam: układa kolejność, **łączy kreski, które
  się stykają** (`joinStrokes`, *przed* kolejnością mokrego tuszu, która inaczej je rozrywa;
  wzorzec: p5js27, p5js21) i **dzieli krzywe tak, żeby żaden wierzchołek nie skręcał o 20°
  lub więcej** — na ostrzejszych rogach plotly zwalnia (`ramp_angle_deg`), więc za rzadko
  dzielone kółka plotują się dłużej. Pilnuje tego też tolerancja upraszczania.
- **Sprawdź w headless przeglądarce** (patrz niżej) — wszystkie sceny, interakcję,
  eksport — i obejrzyj wynik, zanim uznasz krok za skończony.
- **Okładka do galerii**: `index.html` ładuje `/site/theme.css` i `/site/nav.js`
  (wzorzec: p5js28), a na koniec `node tools/thumbs.js p5jsN` i commit `thumbs/`.
- **Commit i push sam, po każdym skończonym kroku**, bez pytania i bez stopki
  o autorstwie (patrz wyżej). Na koniec dopisz albo odśwież notatkę w pamięci.

## Struktura szkicu

```
p5jsN - nazwa/
  index.html      ładuje style.css, /site/theme.css, /site/nav.js, libraries/p5.min.js i sketch.js
  sketch.js       całość generatora w jednym pliku
  style.css       sidebar #controls + #canvas-container
  libraries/      p5.min.js (vendorowane)
  library/        p5.plotSvg.js — tylko tam, gdzie szkic faktycznie go używa
  README.md       nowsze szkice opisują w nim parametry
```

Jeden punkt na canvasie = 1 mm papieru. Eksport leci do SVG w milimetrach,
a ten plik idzie wprost do plotly.

p5js11, p5js8 i p5js4 mają uproszczone, publiczne wersje w osobnym repo
`~/Dev/penplotter-generators-site`. Tamtejsze `public/<gen>/engine.js` to kopie
tutejszych `sketch.js` 1:1, więc zmiana tutaj nie trafia tam sama. Kod zamówienia
ze strony (część po `#`) otwiera się też tutaj, doklejony do adresu szkicu, dlatego
nie zmieniaj znaczenia istniejących kluczy w `settings`.

**Nie dodawaj `p5.sound.min.js`.** Żaden szkic nie używa audio, a ta biblioteka
sypie błędami: brakującym source mapem i (pod `file://`) odmową załadowania audio
workletu z blob URL.

## Notatki w pamięci

Do każdego szkicu jest notatka w pamięci Claude'a
(`~/.claude/projects/-home-bonov-projects/memory/`, indeks w `MEMORY.md`): plik na
generator, plus wspólna anatomia szkiców i kontrakt wypełnień piórem. Przed pracą nad
szkicem przeczytaj jego plik, a po zmianie, która przesuwa którąś z nośnych decyzji,
odśwież go. Notatka ma być mapą i uzasadnieniami, nie kopią README ani spisem funkcji.

## Weryfikacja zmian

Szkice odpala się przez serwer (`npm start`, albo `PORT=… node server.js` w tle). Żeby
sprawdzić, że nic się nie wysypało, załaduj `http://127.0.0.1:PORT/p5jsN-nazwa/`
i potwierdź, że jest `window.p5`, canvas ma niezerowy rozmiar i konsola jest
czysta — `node tools/check.mjs <url> [shot.png] [ms] [wyrażenie js]` (headless Firefox
przez WebDriver BiDi, `--remote-debugging-port`, klient
na wbudowanym `WebSocket` Node 22: `session.new`, `log.entryAdded`,
`script.evaluate`, `browsingContext.captureScreenshot`) albo headless Chrome przez
CDP, jeśli jest. Po zmianie wyglądu obejrzyj też galerię.

## Sąsiedni projekt — czym się to rysuje

SVG z generatora jedzie wprost do `../plotly/` — TUI w Rust sterujące
ploterem iDraw 2.0 (firmware DrawCore). Jak je zbudować i uruchomić:
[`../plotly/README.md`](../plotly/README.md); dlaczego działa jak działa:
`../plotly/DESIGN.org`.

Plotly rysuje ścieżki **w kolejności z pliku** i świadomie nie robi ani reorderu,
ani łączenia, ani hatch-filla — to zadanie generatora. Skaluje rysunek
tylko w dół (gdy nie mieści się w polu maszyny), nigdy w górę, a lewy górny róg
rysunku ląduje pod aktualną pozycją głowicy.

W tamtym repo obowiązuje jego `CLAUDE.md`; **commituje się i pushuje tam też samemu,
bez pytania**. Mapa obu projektów: `../CLAUDE.md`.
