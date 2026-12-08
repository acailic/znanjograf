# Pristupačnost

Znanjograf teži tome da dijagnostiku dete može da radi samo uz tastaturu ili čitač ekrana, a nastavnik da čita bez miša.
Ovde piše šta je provereno, kako, i šta nije. Ne tvrdimo usaglašenost s nivoom WCAG-a: za to bi trebao pregled sa stvarnim čitačem ekrana i sa korisnicima, a njega nije bilo.

## Šta je provereno

Pregled je rađen 30. novembra 2026, na objavljenom sajtu i na gradnji s popravkama istog dana. Automatska provera rađena je u Chromiumu, a zatim ponovljena u Firefoxu i u WebKitu (motor Safarija). Provere uskih širina i veličina meta rađene su ručno u Chromiumu, a zatim ponovljene skriptom u Firefoxu i u WebKitu; provera tastature ponovljena je u Firefoxu, a u WebKitu samo na kontrolama na kojima se Tab zaustavio, jer do veza ni dugmadi nije stigao (razlog stoji dole, pod „Šta nije provereno ili je ograničeno“). Razmak u tekstu i zamka fokusa provereni su skriptom: razmak u sva tri pregledača, zamka fokusa u Chromiumu i u Firefoxu, a u WebKitu na dva ekrana.
Uveče su provere ponovljene skriptom u sva tri pregledača, na gradnji s popravkama i s izmenama unetim u sajt tokom dana (sveska grešaka, mapa u bojama po naučenosti): na osam ekrana od ranije (bez pauze, rezultata i liste dok se učitava) i na svesci grešaka (praznoj i s greškama), mapi u bojama i povratku u započetu dijagnozu — dvanaest ekrana u latinici i pet u ćirilici, sedamnaest na sve.

- **Automatski, alatom axe-core 4.10.2** (pravila nivoa A i AA, te preporuke samog alata): početna, mapa (bez izabrane teme i s njom), dijagnostika (početak, pitanje, pauza, rezultat), o projektu i list za pregled (izbor razreda, dok se učitava, učitan) — jedanaest ekrana.
  U oba pisma su provereni: početna, mapa bez teme, početak dijagnostike, o projektu i list za pregled; pitanje, rezultat, pauza i mapa s izabranom temom samo u latinici.
  Uveče, na gradnji s popravkama i s izmenama unetim tokom dana, alat je u sva tri pregledača pregledao sedamnaest ekrana (dvanaest u latinici i pet u ćirilici), a u Chromiumu još i pauzu i rezultat dijagnostike: devetnaest ekrana u Chromiumu i po sedamnaest u Firefoxu i u WebKitu, bez ijedne povrede.
  Šta alat pod kontrastom ostavlja čoveku da presudi nije nedostatak: cifre i nazivi unutar nacrtanih tabela, kućice u listi za štampu i tri naslova koraka na početnoj stranici, svi tamne boje na beloj pozadini; pred naslovima koraka ne stoji ništa, a koraci su pogledani i na slici.
- **Tastatura:** redosled fokusa ide od veze „Preskoči na sadržaj“, preko zaglavlja, do sadržaja; svaka kontrola na koju tasterom dođe fokus dobija vidljivu ivicu (3 piksela; čvorovi crteža deblju konturu).
  Skriptom, pritiskom tastera Tab, na sedamnaest ekrana s izmenama od tog dana: u Firefoxu je Tab na svakom ekranu stigao do četradesetog zaustavljanja (kruži u okviru stranice; dalje od četrdeset nije isprobano), u Chromiumu je stigao od tri do devetnaest puta (dok fokus ne napusti dokument), a u WebKitu od nula do jedanaest puta, jer ta gradnja zaustavlja samo polja, sažetke i padajuće liste (razlog stoji dole). Na svakom zaustavljanju na koje je stigao, fokusirani element je promenio izgled; u Chromiumu i u Firefoxu prvo zaustavljanje je veza „Preskoči na sadržaj“, koja se tada pojavi.
  Na ekranu pitanja u dijagnostici i na svesci grešaka stranica sama prebacuje fokus pri otvaranju, pa Tab počinje od prve kontrole u sadržaju.
  Fokus se sam premešta tamo gde je sadržaj promenjen: na naslov pitanja, na povratnu poruku, na naslov rezultata i na detalj teme na mapi.
  Kroz celu dijagnostiku 2. razreda na 320 piksela (u Chromiumu 104 pitanja, u Firefoxu 100, u WebKitu 96; 21 do 22 sa slikom, s ekranima pauze i rezultata) fokus je u sva tri pregledača svaki put prešao na pitanje i na povratnu poruku.
  Čvorovi crteža okoline teme mogu tasterom da dobiju fokus i imaju ime.
- **Imena kontrola:** svaka kontrola ima pristupačno ime (na stranici rezultata 55 kontrola, sve imenovane); polja za pretragu i izbor imaju natpise.
- **Jezik:** latinične stranice su označene `sr-Latn`, ćirilične `sr-Cyrl`.
- **Uske širine:** na 320 i 640 piksela nema horizontalnog klizanja ni na jednom od sedamnaest ekrana s izmenama od tog dana, u Chromiumu, Firefoxu i WebKitu, skriptom, ni kroz celu dijagnostiku 2. razreda na 320 piksela (104, 100 odnosno 96 pitanja, 21 do 22 sa slikom, s ekranima pauze i rezultata); ručno u Chromiumu, ranije tog dana, ni kroz 25 pitanja (16 sa slikom). Slike se smanjuju da stanu u širinu ekrana.
- **Veličina meta:** nijedan cilj nije manji od 24 × 24 piksela: na sedamnaest ekrana s izmenama na 320 i 640 piksela i kroz celu dijagnostiku 2. razreda na 320 piksela, u Chromiumu, Firefoxu i WebKitu, skriptom. Kod radio-dugmadi cilj je ceo red s natpisom (na širini od 1280 piksela 628 × 74 piksela), a sam krug ima 18 × 18 piksela.
- **Razmak u tekstu:** uz povećane razmake (prored 1,5; razmak slova 0,12 em; razmak reči 0,16 em; razmak pasusa 2 em) na 1280 i 320 piksela, na sedamnaest ekrana, u Chromiumu, Firefoxu i WebKitu, skriptom: stranica ne klizi u stranu, nijedno dugme nije uže od svog natpisa, nijedan vidljiv element ne seče svoj tekst i nijedna dva teksta se ne preklapaju. Preklapanje je mereno do visine slova (da boja jedne reči ne dira boju druge) i bez povećanih razmaka: tada takođe nijedno.
- **Uvećanje teksta:** kad se svako slovo udvostruči (kao pri uvećanju teksta na 200 % u podešavanjima pregledača), na 1280 piksela ništa ne nedostaje: na sedamnaest ekrana stranica ne klizi u stranu, nijedan tekst nije sečen, nijedno dugme nije uže od svog natpisa i nijedna dva teksta se ne preklapaju; u Chromiumu, Firefoxu i WebKitu, skriptom.
- **Zamka fokusa:** fokus ide napred i nazad: od treće kontrole nadalje, s do tri polazne kontrole po ekranu, do pet koraka tasterom Tab napred pa Shift+Tab nazad vraća na polaznu kontrolu, jedan Shift+Tab je napušta i jedan Tab vraća fokus na nju; čisto na svim ekranima na kojima je Tab stigao do treće kontrole: u Firefoxu na svih sedamnaest, u Chromiumu na dvanaest, u WebKitu na dva.
- **Ostalo:** poštovanje podešavanja za smanjeno kretanje, pravila za štampu i izvorni dijalog za brisanje istorije.
- **Pojednostavljenje boja u pregledaču** („pojačani kontrast“: pregledač sve boje zameni svojima): posmatrano na slici, u Chromiumu, na sedam ekrana na širini od 1280 piksela (početna u ćirilici, mapa u bojama u oba pisma, početak dijagnostike, pitanje, učitan list i sveska grešaka s greškama): tekst, veze, dugmad, polja, kartice i brojevi koraka ostaju čitki i oivičeni. Jedino što se gubi stoji dole.

## Šta je popravljeno tog dana

- Traka napretka u dijagnostici nije imala svoje pristupačno ime; ime je imala samo grupa oko nje.
- U detalju teme na mapi bile su dve ugnježđene orijentacione tačke istog imena („Okolina u grafu“).
- List za pregled je preskakao nivoe naslova (33 mesta) i, dok se učitavao, nije imao naslov prvog nivoa.
- Link „Preskoči na sadržaj“ bio je skriven tako što je podignut sto piksela iznad stranice. Kad se tekst udvostruči na širini od 320 piksela, natpis se prelama u dva reda, link postane visok 129 piksela i donjih 29 viri preko zaglavlja, isto u sva tri pregledača. Sada je podignut iznad stranice za onoliko koliko je visok, pa je skriven pri svakoj veličini teksta; na fokus se pojavljuje na istom mestu.
- Legenda na mapi i legenda napretka razreda (dodane tokom dana) imale su pristupačno ime, a nijednu ulogu; sada su grupe.

Test `tests/node/a11y.test.js` drži tih pet popravaka na mestu.

## Provera od 1. decembra 2026 (početna, priča i pregled grafa)

Objavljena gradnja otvorena je u ugrađenom pregledaču (Chromium) i proverena strukturno, u oba pisma:

- **Početna:** hero crtež ima 26 čvorova, a tekstualni spisak iste teme kao veze; kartica na prelaz mišem daje ime i razred (na čvoru u sredini lanca osvetljeno je 11 čvorova i 10 grana do korena); strelice pomeraju izbor, a Enter sa crteža vodi na `mapa/#<id>`; priča ima 20 stanica, a dugmad Prethodni/Sledeći menjaju korak bez greške u konzoli.
- **Pregled grafa:** stranica se otvara jednim zahtevom; filter razreda daje 19 tema i `#razred=5`; izbor oblika preko 60 tema pada na spisak sa 124 stavke i obaveštenjem; izbor čvora puni detalj s naslovima „Treba znati pre“ i „Potrebna je za“; duboka veza `#razred=5&vrsta=procedure` vraća formu u isto stanje; svi čvorovi crteža imaju `tabindex` i ime.
- **Oba pisma:** bez grešaka i upozorenja u konzoli; ćirilično stablo prikazuje prevedene naslove i stavku „Граф“ u navigaciji; Inter se učitao iz lokalnog podskupa (`document.fonts.check`).

Šta u ovom prolazu nije provereno: alat axe-core, čitač ekrana, pravi Safari, 320 piksela, uvećan tekst, štampa i izgled na slici; crtež i stanice priče ocenjeni su po strukturi, ne vizuelno. Boja presude u crtežu heroja i pregleda grafa nosi isto ograničenje kao mapa (stanje se razlikuje nijansom); uz pregled grafa stoji legenda s tekstom, a pojedinačna tema se čita u detalju i na kartici.

**Dopuna istog dana (posle prvog pregleda početne).** Početna je prerađena: hero crta prozor od 14 tema umesto 26, kutije čvorova su uže (do 168 piksela), crtež stoji u punoj širini ispod kopije, a ispod 48 rem se pomera vodoravno; traka „Nastavi gde si stao“ donosi stanje iz ovog pregledača. Strukturno je provereno u ugrađenom pregledaču: 14 čvorova u oba pisma; kartica se prebacuje pod čvor kad iznad njega nema mesta i ne izlazi iz platna; fokus na crtež prikazuje karticu fokusirane teme, strelica pomera izbor i dovlači ga u vidno polje, Escape čisti; traka se pojavljuje sa započetom proverom, ponavljanjem, nizom dana i danom plana, glavni korak je „Nastavi dijagnostiku“, a posle brisanja skladišta i događaja `zg:cleared` ostaje skrivena; redosled traka je hero, razredi, koraci s objašnjenjem grafa, priča, učenje, brojevi, ograničenja; priča je skraćena na 180 vh i dugmad Prethodni/Sledeći menjaju korake 0, 1, 2, 1 bez greške. Sve rute (deset, oba pisma) otvorene su bez ijedne greške u konzoli. Nije ponovljeno: axe-core, čitač ekrana, 320 piksela, uvećan tekst, štampa, smanjeno kretanje i pravi Safari; pomeranje crteža provereno je na širini panela od 620 piksela (ispod granice od 48 rem), a sam prelaz koraka priče vožnjom skrolom nije ponovljen jer je panel pregledača bio skriven i `requestAnimationFrame` ne ide; mehanizam je nepromenjen, menja se samo visina pozornice.

## Provera od 2. decembra 2026 (staza otključavanja)

Gradnja s trakom otključavanja proverena je strukturno i ponašajno u ugrađenom pregledaču (Chromium), u oba pisma:

- **Rezultat:** traka „Otključano!“ ima `role="status"`, broj u piluli nosi pristupačno ime („Novih tema spremnih za probu: N“), a svaka nova tema je veza s imenom (ciljevi od 44 piksela); ponovljeni rezultat, deljena veza i demo proba ne prikazuju traku i ne menjaju sačuvane presude.
- **Mapa:** oznake „Otključano — spremno za probu“, „Treba još: …“ i „Treba savladati“ stoje kao tekst, ne samo kao boja; ćirilično stablo prikazuje prevedene oznake.
- **Sveska:** poruka o otvorenim temama ulazi u istu povratnu kutiju koja već dobija fokus posle odgovora.
- **Kretanje:** iscrtaavanje grane i puls čvora stoje pod `prefers-reduced-motion: no-preference`; puls se pamti po čvoru i ne ponavlja se pri zumu ni promeni dubine (provereno: dva pulsa pri prvom crtanju, nula posle promene dubine). Broj u traci broji se od nule samo za čitača koji dopušta kretanje; bez njega se ispisuje odmah.
- **Konzola:** šest ruta (početna, mapa s temom, dijagnostika, sveska, i ćirilične početna i mapa) bez ijedne greške ili upozorenja.

Šta u ovom prolazu nije provereno: axe-core, čitač ekrana, pravi Safari, 320 piksela, uvećan tekst, štampa i živo uključeno smanjeno kretanje (provereno je samo da pravila stoje pod upitom medija); traka i oznake ocenjeni su po strukturi, ne vizuelno.

## Provera od 2. decembra 2026 (stranice tema i mapa sajta)

Gradnja sada piše po jednu stranicu za svaku temu, u oba pisma, i stranicu `/tema/` koja ih nabraja. Provereno je strukturno, bez pregledača:

- **Oba pisma:** svaka tema ima stranicu `/tema/<id>/` i `/cir/tema/<id>/`; ćirilična nosi `lang="sr-Cyrl"`, `data-pismo="cyr"` i transliterisane naslove, opise i veze ka susednim temama.
- **Bez skripta:** naslov, razred i celina, sažetak, ključne veštine, preduslovi, ishodi, spisak provera i licenca stoje u HTML-u; `tema.js` samo pokreće zajedničko zaglavlje i ispisuje formule pisane u `$…$`.
- **Obeležja:** `aria-label`, `alt`, `title`, opis i Open Graph ne nose latinski tekst na ćiriličnim stranicama (pravilo `L8-latin-attribute`); svaka stranica ima jedan `h1` i naslove po nivoima.
- **Kanonske adrese:** stranica ima `rel=canonical`, tri `hreflang` para i opis; `sitemap.xml` nabraja stranice oba pisma, svaka adresa i svaki alternativ vodi na stvarnu datoteku u izgradnji (test `tests/test_sitemap.py`), a stari id-jevi ostaju izvan mape sajta uz `noindex`.
- **Istinitost:** brojevi u spisku provera dolaze iz evidencije; kapija koja nema tekući zapis čita se „0 od N“, a bez evidencije stoji rečenica da provere nisu zabeležene. Stranica ne tvrdi da ju je pregledao nastavnik.

Šta u ovom prolazu nije provereno: axe-core, čitač ekrana, pravi pregledači, 320 piksela, uvećan tekst, štampa i izgled na slici; stranice su ocenjene po strukturi i sadržaju HTML-a, ne vizuelno.

## Provera od 7. decembra 2026 (priprema za završni ispit)

Stranica `/zavrsni/` (pet oblasti testa, plan do probnog i proverene činjenice) proverena je u e2e vožnji (Playwright, Chromium) na širini od 360 piksela, u latinici i u ćirilici: bez horizontalnog prelivanja i bez grešaka u konzoli. Strukturno, ugradenom proverom izvora i stranice: jedan `h1` koji prima fokus, naslovi bez preskakanja nivoa; svaka oblast i svaki dan plana je odeljak imenovan sopstvenim naslovom (`aria-labelledby`), kartica ponavljanja ima svoje ime, a linija napretka po oblasti je `role="status"`; sve kontrole su veze, dugmad, sažetak i dugmad sa `aria-pressed` (ček-boksovi plana). Brisanje i zamena plana pitanjem ide kroz izvorni dijalog pregledača, kao i postojeće brisanje istorije.

Šta u ovom prolazu nije provereno: axe-core i čitač ekrana nisu ponovljeni za ovu stranicu (poslednja puna tura: 30. novembar 2026), ni ručna tastatura, uvećan tekst, štampa i izgled na slici; stranica ne uvodi nove vrste kontrola.

## Provera od 7. decembra 2026 (povratna informacija o rezultatu)

Dugme „Pošalji povratnu informaciju“ na rezultatu dijagnostike otvara obrazac na istoj stranici; strukturno je provereno u `tests/node/a11y.test.js`: dugme nosi `aria-controls` i `aria-expanded`, obrazac je odeljak imenovan svojim naslovom (`aria-labelledby`), naslov prima fokus kad se obrazac otvori, a „Zatvori“ vraća fokus na dugme. Izbori „Ko šalje?“ i „Da li se rezultat slaže…“ su grupe radio-dugmadi sa `legend`, polje komentara ima svoj `label`, a poruka o neizabranom odgovoru je `role="status"` i fokus odlazi na prvo neizabrano polje. Dugmeta nema u demo režimu ni na deljenom rezultatu, a e2e vožnja (`tests/e2e/privacy.spec.js`) proverava da otvaranje i slanje obrasca ništa ne upisuju u localStorage. Sažetak koji se šalje proveren je u oba pisma (`tests/node/feedback.test.js`). Od 8. 12. 2026. obrazac ima dva dugmeta za slanje: imejl vlasniku projekta, pa javnu prijavu. Novo dugme nosi svoje ime iz `strings.js` i e2e vožnja ga pronalazi po tom imenu, ali nije probano ni sa čitačem ekrana ni u drugim pregledačima, a klik na njega nije vođen automatski, jer bi predao adresu programu za poštu.

Šta u ovom prolazu nije provereno: axe-core, čitač ekrana, ručna tastatura i uvećan tekst nisu ponovljeni za obrazac; obrazac koristi iste vrste kontrola kao ostatak sajta.

## Šta nije provereno ili je ograničeno

- **Čitač ekrana nije proban na živo.** Sve je provereno alatom i tasterima; kako VoiceOver, NVDA ili TalkBack zaista čitaju stranicu nije mereno.
- **U WebKitu redosled fokusa nije proveren, a zamka fokusa je proverena samo na dva ekrana.** U gradnji WebKita u kojoj je provera rađena taster Tab zaustavlja samo neke kontrole (polja, padajuće liste i sažetke; kao Safari bez uključene opcije da Tab zaustavlja svaku stavku), pa ni veze ni dugmad nisu dobili fokus. Širine, veličine meta, razmak u tekstu i prelazak fokusa provereni su u Firefoxu i u WebKitu; ivica fokusa u WebKitu samo na kontrolama na kojima se Tab zaustavio, a zamka fokusa samo na dva ekrana.
- **U pravom Safariju i na mobilnim pregledačima ništa nije probano.** Firefox i WebKit vođeni su kroz Playwright; šetnja pitanjima u njima rađena je samo za 2. razred.
- **Uvećan tekst na vrlo uskom ekranu klizi u stranu na tri mesta.** Na 320 piksela s udvostručenim slovima (mali telefon s najvećim slovima) stranica klizi u stranu na početnoj stranici (mreža brojeva, 23 piksela) i u listi za pregled 4. i 5. razreda (dugačke formule koje se ne prelamaju, 40 odnosno 109 piksela), isto u sva tri pregledača; nijedan tekst nije sečen. Pravilo za uvećanje teksta (1.4.4) ne postavlja širinu ekrana niti zabranjuje klizanje, nego traži da sadržaj ne nedostaje; pravilo o prelamanju (1.4.10), koje gleda širinu od 320 piksela, provereno je samo slovima obične veličine. Na ostalih trinaest ekrana nema klizanja ni tada.
- **Stanje teme na mapi prikazano je samo bojom.** Kućice legende i čvorovi crteža razlikuju „savladano“, „nesigurno“ i „nije savladano“ samo nijansom zelene, žute i crvene; samo „nije direktno provereno“ ima još i isprekidanu ivicu. U režimu pojednostavljenih boja sve kućice osim isprekidane postaju isti prazni krugovi, a ni onome ko ne razlikuje te boje razlika nije vidljiva. Alat to ne prijavljuje.
- **Kontrast boja crteža nije meren.** Alat ne izračunava kontrast teksta unutar slika, pa natpisi na obojenim delovima crteža i boje kojima je obojena mapa nisu provereni brojem. Tamni natpisi na beloj pozadini jesu: pregledani natpisi su boje rgb(29, 28, 26) na beloj, što je odnos 17 prema 1.
- **Tri stanja uveče nisu prošla kroz sve provere.** Pauza i rezultat dijagnostike prošli su samo kroz alat, i to samo u Chromiumu; lista za pregled dok se učitava uopšte ne.
- **Matematika.** Izrazi se prikazuju pomoću KaTeX, koji čitaču ekrana daje MathML; koliko ga koji čitač razume zavisi od čitača i od pregledača.
- **Slike.** Svaka slika ima opis rečima od najmanje 20 znakova (to se proverava u podacima). Da li je opis dovoljan da se zadatak reši i bez slike ovaj pregled nije proverio; dugi opisi se mogu teško čitati.
- **Prvo učitavanje.** Dok stranica čeka spisak svih tema, pre nego što se pojavi bilo kakav sadržaj, nema naslov prvog nivoa. To stanje obično kratko traje.

Primedbu prijavite na [stranici problema](https://github.com/acailic/znanjograf/issues); opišite stranicu, šta ste koristili i šta vas je zaustavilo.
