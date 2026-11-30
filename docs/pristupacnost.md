# Pristupačnost

Znanjograf teži tome da dijagnostiku dete može da radi samo uz tastaturu ili čitač ekrana, a nastavnik da čita bez miša.
Ovde piše šta je provereno, kako, i šta nije. Ne tvrdimo usaglašenost s nivoom WCAG-a: za to bi trebao pregled sa stvarnim čitačem ekrana i sa korisnicima, a njega nije bilo.

## Šta je provereno

Pregled je rađen 30. novembra 2026, na objavljenom sajtu i na gradnji s popravkama istog dana. Automatska provera rađena je u Chromiumu, a zatim ponovljena u Firefoxu i u WebKitu (motor Safarija); ručne provere samo u Chromiumu.

- **Automatski, alatom axe-core 4.10.2** (pravila nivoa A i AA, te preporuke samog alata): početna, mapa (bez izabrane teme i s njom), dijagnostika (početak, pitanje, pauza, rezultat), o projektu i list za pregled (izbor razreda, dok se učitava, učitan) — jedanaest ekrana.
  U oba pisma su provereni: početna, mapa bez teme, početak dijagnostike, o projektu i list za pregled; pitanje, rezultat, pauza i mapa s izabranom temom samo u latinici.
  U Firefoxu i u WebKitu prošlo je jedanaest ekrana gradnje s popravkama: osam u latinici i tri u ćirilici (početna, pitanje, učitan list).
  Posle popravaka alat na tim ekranima nije prijavio nijedan nedostatak.
- **Tastatura:** redosled fokusa ide od veze „Preskoči na sadržaj“, preko zaglavlja, do sadržaja; svaka kontrola na koju tasterom dođe fokus dobija vidljivu ivicu (3 piksela; čvorovi crteža deblju konturu).
  Fokus se sam premešta tamo gde je sadržaj promenjen: na naslov pitanja, na povratnu poruku, na naslov rezultata i na detalj teme na mapi.
  Čvorovi crteža okoline teme mogu tasterom da dobiju fokus i imaju ime.
- **Imena kontrola:** svaka kontrola ima pristupačno ime (na stranici rezultata 55 kontrola, sve imenovane); polja za pretragu i izbor imaju natpise.
- **Jezik:** latinične stranice su označene `sr-Latn`, ćirilične `sr-Cyrl`.
- **Uske širine:** na 320 i 640 piksela nema horizontalnog klizanja ni na jednoj stranici, ni kroz 25 pitanja (16 sa slikom) na 320 piksela; slike se smanjuju da stanu u širinu ekrana.
- **Veličina meta:** nijedna kontrola nije manja od 24 × 24 piksela, na stranicama na 320 i 640 piksela i u pitanjima na 320 piksela.
- **Ostalo:** poštovanje podešavanja za smanjeno kretanje, pravila za štampu i izvorni dijalog za brisanje istorije.

## Šta je popravljeno tog dana

- Traka napretka u dijagnostici nije imala svoje pristupačno ime; ime je imala samo grupa oko nje.
- U detalju teme na mapi bile su dve ugnježđene orijentacione tačke istog imena („Okolina u grafu“).
- List za pregled je preskakao nivoe naslova (33 mesta) i, dok se učitavao, nije imao naslov prvog nivoa.

Test `tests/node/a11y.test.js` drži te tri popravke na mestu.

## Šta nije provereno ili je ograničeno

- **Čitač ekrana nije proban na živo.** Sve je provereno alatom i tasterima; kako VoiceOver, NVDA ili TalkBack zaista čitaju stranicu nije mereno.
- **Ručne provere samo u Chromiumu.** Tastatura, širine ekrana i veličine meta nisu probane u Firefoxu, u Safariju ni na mobilnim pregledačima; Firefox i WebKit prošli su samo automatsku proveru.
- **Matematika.** Izrazi se prikazuju pomoću KaTeX, koji čitaču ekrana daje MathML; koliko ga koji čitač razume zavisi od čitača i od pregledača.
- **Slike.** Svaka slika ima opis rečima od najmanje 20 znakova (to se proverava u podacima). Da li je opis dovoljan da se zadatak reši i bez slike ovaj pregled nije proverio; dugi opisi se mogu teško čitati.
- **Prvo učitavanje.** Dok stranica čeka spisak svih tema, pre nego što se pojavi bilo kakav sadržaj, nema naslov prvog nivoa. To stanje obično kratko traje.

Primedbu prijavite na [stranici problema](https://github.com/acailic/znanjograf/issues); opišite stranicu, šta ste koristili i šta vas je zaustavilo.
