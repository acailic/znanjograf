# Pristupačnost

Znanjograf teži tome da dijagnostiku dete može da radi samo uz tastaturu ili čitač ekrana, a nastavnik da čita bez miša.
Ovde piše šta je provereno, kako, i šta nije. Ne tvrdimo usaglašenost s nivoom WCAG-a: za to bi trebao pregled sa stvarnim čitačem ekrana i sa korisnicima, a njega nije bilo.

## Šta je provereno

Pregled je rađen 30. novembra 2026, na objavljenom sajtu i na gradnji s popravkama istog dana. Automatska provera rađena je u Chromiumu, a zatim ponovljena u Firefoxu i u WebKitu (motor Safarija). Provere uskih širina i veličina meta rađene su ručno u Chromiumu, a zatim ponovljene skriptom u Firefoxu i u WebKitu; provera tastature ponovljena je u Firefoxu, a u WebKitu samo na kontrolama na kojima se Tab zaustavio, jer do veza ni dugmadi nije stigao (razlog stoji dole, pod „Šta nije provereno ili je ograničeno“). Razmak u tekstu i zamka fokusa provereni su skriptom: razmak u sva tri pregledača, zamka fokusa u Chromiumu i u Firefoxu, a u WebKitu na dva ekrana.

- **Automatski, alatom axe-core 4.10.2** (pravila nivoa A i AA, te preporuke samog alata): početna, mapa (bez izabrane teme i s njom), dijagnostika (početak, pitanje, pauza, rezultat), o projektu i list za pregled (izbor razreda, dok se učitava, učitan) — jedanaest ekrana.
  U oba pisma su provereni: početna, mapa bez teme, početak dijagnostike, o projektu i list za pregled; pitanje, rezultat, pauza i mapa s izabranom temom samo u latinici.
  U Firefoxu i u WebKitu prošlo je jedanaest ekrana gradnje s popravkama: osam u latinici i tri u ćirilici (početna, pitanje, učitan list).
  Posle popravaka alat na tim ekranima nije prijavio nijedan nedostatak.
- **Tastatura:** redosled fokusa ide od veze „Preskoči na sadržaj“, preko zaglavlja, do sadržaja; svaka kontrola na koju tasterom dođe fokus dobija vidljivu ivicu (3 piksela; čvorovi crteža deblju konturu).
  U Firefoxu je provera skriptom, pritiskom tastera Tab, prošla kroz jedanaest ekrana (osam u latinici i tri u ćirilici; do 40 zaustavljanja po ekranu) i na svakom zaustavljanju je fokusirani element promenio izgled; u WebKitu se Tab na šest ekrana nije zaustavio ni na jednoj kontroli, a na ostalih pet je izgled promenilo svako zaustavljanje na koje je stigao (polje, sažetak, padajuća lista).
  Fokus se sam premešta tamo gde je sadržaj promenjen: na naslov pitanja, na povratnu poruku, na naslov rezultata i na detalj teme na mapi.
  U Firefoxu i u WebKitu, kroz celu dijagnostiku 2. razreda na 320 piksela (102 odnosno 108 pitanja), fokus je svaki put prešao na pitanje i na povratnu poruku.
  Čvorovi crteža okoline teme mogu tasterom da dobiju fokus i imaju ime.
- **Imena kontrola:** svaka kontrola ima pristupačno ime (na stranici rezultata 55 kontrola, sve imenovane); polja za pretragu i izbor imaju natpise.
- **Jezik:** latinične stranice su označene `sr-Latn`, ćirilične `sr-Cyrl`.
- **Uske širine:** na 320 i 640 piksela nema horizontalnog klizanja ni na jednoj stranici, ni kroz 25 pitanja (16 sa slikom) na 320 piksela; slike se smanjuju da stanu u širinu ekrana. U Firefoxu i u WebKitu nema klizanja ni na jedanaest ekrana na 320 i 640 piksela (osam u latinici i tri u ćirilici) ni kroz celu dijagnostiku 2. razreda na 320 piksela (102 odnosno 108 pitanja, 23 odnosno 22 sa slikom), s ekranima pauze i rezultata.
- **Veličina meta:** nijedan cilj nije manji od 24 × 24 piksela, na stranicama na 320 i 640 piksela i u pitanjima na 320 piksela; u Firefoxu i u WebKitu i kroz celu dijagnostiku 2. razreda. Kod radio-dugmadi cilj je ceo red s natpisom (na širini od 1280 piksela 628 × 74 piksela), a sam krug ima 18 × 18 piksela.
- **Razmak u tekstu:** uz povećane razmake (prored 1,5; razmak slova 0,12 em; razmak reči 0,16 em; razmak pasusa 2 em) na 1280 i 320 piksela stranica ne klizi u stranu, nijedno dugme nije uže od svog natpisa i nijedan vidljiv element ne seče svoj tekst; jedanaest ekrana (osam u latinici i tri u ćirilici; bez ekrana pauze, rezultata i liste dok se učitava), u Chromiumu, Firefoxu i WebKitu, skriptom.
- **Zamka fokusa:** fokus ide napred i nazad: od treće kontrole nadalje, s do tri polazne kontrole po ekranu, do pet koraka tasterom Tab napred pa Shift+Tab nazad vraća na polaznu kontrolu, jedan Shift+Tab je napušta i jedan Tab vraća fokus na nju; čisto na svim ekranima na kojima je Tab stigao do treće kontrole (Firefox na jedanaest, Chromium na devet, WebKit na dva).
- **Ostalo:** poštovanje podešavanja za smanjeno kretanje, pravila za štampu i izvorni dijalog za brisanje istorije.

## Šta je popravljeno tog dana

- Traka napretka u dijagnostici nije imala svoje pristupačno ime; ime je imala samo grupa oko nje.
- U detalju teme na mapi bile su dve ugnježđene orijentacione tačke istog imena („Okolina u grafu“).
- List za pregled je preskakao nivoe naslova (33 mesta) i, dok se učitavao, nije imao naslov prvog nivoa.

Test `tests/node/a11y.test.js` drži te tri popravke na mestu.

## Šta nije provereno ili je ograničeno

- **Čitač ekrana nije proban na živo.** Sve je provereno alatom i tasterima; kako VoiceOver, NVDA ili TalkBack zaista čitaju stranicu nije mereno.
- **U WebKitu redosled fokusa nije proveren, a zamka fokusa je proverena samo na dva ekrana.** U gradnji WebKita u kojoj je provera rađena taster Tab zaustavlja samo neke kontrole (polja, padajuće liste i sažetke; kao Safari bez uključene opcije da Tab zaustavlja svaku stavku), pa ni veze ni dugmad nisu dobili fokus. Širine, veličine meta, razmak u tekstu i prelazak fokusa provereni su u Firefoxu i u WebKitu; ivica fokusa u WebKitu samo na kontrolama na kojima se Tab zaustavio, a zamka fokusa samo na dva ekrana.
- **U pravom Safariju i na mobilnim pregledačima ništa nije probano.** Firefox i WebKit vođeni su kroz Playwright; šetnja pitanjima u njima rađena je samo za 2. razred.
- **Preklapanje teksta nije mereno.** U proveri razmaka mereno je klizanje stranice, širina dugmadi i da li neki element seče svoj tekst; da li se pri povećanim razmacima dva teksta preklapaju, nije.
- **Matematika.** Izrazi se prikazuju pomoću KaTeX, koji čitaču ekrana daje MathML; koliko ga koji čitač razume zavisi od čitača i od pregledača.
- **Slike.** Svaka slika ima opis rečima od najmanje 20 znakova (to se proverava u podacima). Da li je opis dovoljan da se zadatak reši i bez slike ovaj pregled nije proverio; dugi opisi se mogu teško čitati.
- **Prvo učitavanje.** Dok stranica čeka spisak svih tema, pre nego što se pojavi bilo kakav sadržaj, nema naslov prvog nivoa. To stanje obično kratko traje.

Primedbu prijavite na [stranici problema](https://github.com/acailic/znanjograf/issues); opišite stranicu, šta ste koristili i šta vas je zaustavilo.
