# Plan: etikete i ponude posle prvog slepog pregleda (30. 11. 2026.)

**Izvor:** prvi prolaz slepog klasifikatora (`python3 -m zg classify`) na svih osam razreda, 30. 11. 2026. ujutru, po jednoj sesiji čitaoca po razredu, sa šifrovanim oznakama na listu. Čitalac je video samo tekst zadatka, ponude, opis slike i katalog tema; nije video odgovor, objašnjenje, nivo ni temu. Rezultat po zadatku stoji u evidenciji (`python3 -m zg status`, kapija `classify`): **727 od 932 zadatka** potvrđeno je u tema, nivou i najnižem razredu; **205** nije. Nijedan zadatak nije pročitan kao da zahteva viši razred od razreda svoje teme.

Ovaj plan je spisak onoga što je nađeno, podeljenog po tome ko odlučuje i šta se menja. Sadržaj se ne menja bez novog slepog prolaza; izmena zadatka čini njegov zapis u evidenciji zastarelim, pa se posle svake popravke zadatak ponovo daje rešavaču (`blind sheet --stale`) i, ako je standardan ili prethodna tema grane, ponovo se pregleda grana (`edges packet --stale`).

## 1. Nivo: 37 definicionih nalaza — ništa se ne menja

Čitalac je dobio definiciju iz uputstva („standardni traži povezivanje, više koraka ili tumačenje“) koja nije rekla da je prvi standardni zadatak po autorskom vodiču **direktan zadatak iz života** („Mila ima $8$ kuvanica i kupi još $7$“). Te je zadatke (q3) čitalac po toj definiciji ispravno pročitao kao osnovne. Uputstvo je ispravljeno istog jutra ([`briefs/classifier.md`](../../briefs/classifier.md)); ovih 37 nalaza su posledica starog uputstva, ne oznake u banci, i ne mere se kao greška. Zapis u evidenciji za njih ostaje nezabeležen dok se ne ponovi prolaz s novim uputstvom.

## 2. Nivo: 65 suštinskih nalaza — vlasnik odlučuje, pa autorski posao

To su zadaci koji su po banci `standard` (uglavnom q4, višekorak), a čitalac ih čita kao jedan korak („prepoznavanje pravougaonika po broju strana“, „pomeranje tačke za zadati broj polja“, „razlika vrednosti apoena“), ili su `basic`, a čitalac u njima vidi sastavni deo. Po vodiču drugi standardni zadatak treba da bude višekorak ili prenos; ako nije, dijagnostika ga uzima kao dokaz nivoa koji on ne ispituje.

- **Odluka vlasnika:** da li se svaki od ovih 65 zadatka prepisuje u višekorak (novi tekst, odgovor, račun i objašnjenje; kapije `verify`, `lint`, slepi prolaz i, za standardne zadatke, pregled grana), ili se deo premešta u `basic` gde to struktura teme dozvoljava (minimum 2 osnovna i 2 standardna ostaje). **Presuđeno 30. 11.: odeljak 7.1.**
- **Posao:** jedan agent po razredu s autorskim vodičem; svaki izmenjeni zadatak u novi slepi prolaz; svaka grana čija se tema dotakne u novi pregled (`edges packet --stale`).
- **Redosled po broju nalaza:** 1. razred 15, 6. razred 13, 2. razred 13, 3. razred 8, 4. i 7. po 5, 5. razred 4, 8. razred 3 (spisak je u prilogu).

## 3. Tema: 103 nalaza — dve vrste

### 3a. Šavovi kataloga (većina)

Čitalac je imenovao susednu temu čiji sažetak pokriva isti zadatak: Proporcija i Direktna proporcionalnost (6. razred), Kvadratni koren i Realni brojevi i brojevna prava (7. razred), Jednačina $x^2 = a$ i Kvadratni koren (7. razred), Stavovi podudarnosti u dokazima i Podudarnost trouglova (7. razred), Konstrukcija trougla po zadatim elementima i konstrukcija trougla (6. razred), Crtanje i čitanje grafika linearne funkcije i Linearna funkcija $y = kx + n$ (8. razred), Sabiranje do 10 i Zadaci sa sabiranjem (1. razred). To su parovi tema koje se u programu zaista preklapaju; iz teksta zadatka ne može da se vidi koja je „njegova“.

- **Odluka vlasnika:** da li se katalog tema na ovim mestima razdvaja jasnijim sažecima (jedna rečenica koja kaže šta pripada kojoj), ili se prihvata da zadatak na šavu može stajati u bilo kojoj od dve teme, pa se kapija `classify` za takav zadatak meri kao „tema ili susedna tema“ (alat bi čitao spisak dozvoljenih suseda; danas ga nema). **Presuđeno 30. 11.: odeljak 7.2.**

### 3b. Zadatak ne vidi svoju temu (manjina)

Neke zadatke čitalac nije mogao da poveže s temom ni preko sadržaja: „ograda oko leje“ bez reči o obrascu (Obim po obrascu, 3. razred), „Lukin novac“ bez izraza (Izraz s tri operacije, 3. razred), zadatak sa brojevima na brojevnoj pravoj bez računanja (Celi brojevi, 6. razred). To su zadaci čiji tekst ne kaže šta ispituju.

- **Posao:** prereći tekst tako da se vidi šta se traži (bez odgovora u tekstu, vidi odeljak 5); ako se ne može, zadatak je u pogrešnoj temi. Zatim novi slepi prolaz.

## 4. Pronađene jezičke greške — popravljene

Šest zadataka je ispravljeno 30. 11. ujutru (komit `169d9e6`) i dato novim rešavačima: `zaokrugila` → `zaokružila`; „Koliko je od njih veće od 8?“ → „Koliko od ta dva broja je veće od 8?“ (dvaput); „Za koliko je veći od njih veći od manjeg?“ → „Koliko iznosi razlika između većeg i manjeg od ta dva razlomka?“; „Koliko je tih knjiga?“ i „Koliko je tih životinja?“ → rečenica s „ukupno“. Ostale jezičke primedbe čitalaca (u napomenama priloga) čekaju pregled.

## 5. Veza sa skenom odgovora u tekstu i testom ponuda

- **Sken** (`python3 -m zg scan`): 60 kandidata, sud čitaoca s odgovorom na vidiku zabeležen je u `_work/blind/fix-2026-11-30/g<R>-scan-findings.json`; popravke za `copy` i `borderline` idu u isti autorski posao kao odeljak 2, jer svaki menja tekst zadatka.
- **Test ponuda** (`python3 -m zg cueing`), prvi prolaz 30. 11. ujutru: jedan čitalac je video samo ponude svih zadataka s ponudama, po razredu, u izmešanom redosledu i sa šifrovanim oznakama, i pogađao tačnu. Rezultat po razredu (pogođeno od ukupno; prag $p < 1/20$): 1. razred 22 od 52, $p = 0{,}077$ — prolazi; 2. 11 od 21, $p = 0{,}047$ — pada; 3. 19 od 34, $p = 0{,}005$ — pada; 4. 9 od 24, $p = 0{,}335$ — prolazi; 5. 17 od 38, $p = 0{,}031$ — pada; 6. 20 od 34, $p = 0{,}0003$ — pada; 7. 17 od 41, $p = 0{,}067$ — prolazi; 8. 9 od 19, $p = 0{,}039$ — pada. Evidencija beleži 1, 4. i 7. razred.
- **Šta odaje odgovor** (trijaža čitaoca, po svakom pogotku): najjači obrazac su **postupci konstrukcije** (6. razred: šest od šest pogođenih) — tačan postupak je unutrašnje dosledan, a svaka pogrešna ponuda sadrži proverljivu nedoslednost (obe dužine na jednom kraku, pogrešna vrednost ugla, pogrešno teme). Zatim: **samoproverljiv račun u ponudama** (dve pogrešne ponude daju isti zbir, pa samo jedna ostaje moguća; rezultat stoji kao sabirak u mamcima), **prepisana definicija ili teorema** (tačna ponuda doslovno ponavlja naučeno, pogrešne su očigledno netačne tvrdnje), **nalepnica zablude** (ponuda glasno izgovara zabludu dok je tačna neutralna), i **znaci oblika** (tačna je najokruglija, najduža, jedina rastuća, jedina s jedinicom). Pogoci koji su bili čisti novčići zabeleženi su kao takvi.
- **Test zavisi od čitaoca (nalaz od 30. 11. ujutru):** drugi čitalac 4. razreda, na istim ponudama na kojima je prvi pogodio 9 od 24 ($p = 0{,}335$), pogodio je 13 od 24 ($p = 0{,}018$) — i nije pogađao na slepo: sistematski je tražio račun koji se može proveriti među ponudama (rezultat kao operand u mamicima), porodice formula gde su sve ponude funkcije iste stranice pa „najizvedenija" ističe, jedinu očigledno tačnu tvrdnju među očigledno netačnima. Prvi čitalac to nije radio, pa je razred „prošao". Zato su oznake `cueing` za 4. razred uklonjene iz evidencije, a za 1. i 7. razred stoje dok ih jači čitalac ne opovrgne. **Odluka vlasnika:** probit slučaja naspram nasumičnog pogoca je slaba mera kad čitalac može da iskoristi strukturu ponuda; predlog je ili dva čitaoca po razredu (pada ako padne bar jedan), ili spisak obrazaca (samoproverljiv račun, porodica formula, očigledno tačna tvrdnja, nalepnica zablude) kao obavezan protokol čitaoca u uputstvu, pa se probit računa samo na pogođene koji pripadaju obrascu. **Presuđeno 30. 11.: odeljak 7.3.**
- **Posao:** za svaki razred koji pada, prepisati ponude pogođenih zadataka tako da pogrešne ponude budu jednake tačnoj po obliku (dužina, jedinica, oblik broja, glas) i da svaka bude zabluda o temi koja se ne može proveriti bez teme (nikakav račun među ponudama, nikakva očigledno netačna tvrdnja). Nakon izmene: \`verify\` (svaka pogrešna ponuda mora imati drugu vrednost), \`lint\`, slepi prolaz (ocena branjivosti svake pogrešne ponude), pa **novi čitalac ponuda za ceo razred** i tek onda \`ledger mark --gate cueing\`. **Pilot na 3. i 6. razredu (30. 11. ujutru):** u 3. razredu su prepisane ponude 12 zadataka (svih devet pravih naznaka i tri od pet slabijih); novi čitalac pogađa 16 od 34 ($p = 0{,}049$; bilo je 19 od 34, $p = 0{,}005$) — bolje, ali i dalje ispod praga, jer čitalac mehaničkim pravilom „najduža ponuda" pogađa i tamo gde ništa ne odaje. U 6. razredu su prepisane ponude 18 zadataka; novi čitalac pogađa 19 od 34 ($p = 0{,}0004$; bilo je 20) — bez promene. Nalaz je strukturni: u zadacima konstrukcije (šest od šest pogođenih) tačan postupak je jedini unutrašnje dosledan, a svaki pogrešni sadrži proverljivu nedoslednost; to je nemoguće ukloniti bez da pogrešne ponude prestanu da budu zablude. Zato je za 6. razred predlog vlasniku: prihvatiti da zadatak tipa „izaberi ispravan postupak" po konstrukciji odaje odgovor, i meriti ga drugačije (na primer, ponude koje su svi ispravni postupci osim jednog koraka), ili ga zameniti zadatkom sa upisom. **Presuđeno 30. 11.: odeljak 7.4.** Slepi prolaz izmenjenih ponuda: 3. razred 12 od 12 (jednu ocenu 2 drugi rešavač je ocenio 1, uz razlog), 6. razred 17 od 18 (prvi rešavač je osam ponuda ocenio 2 bez razloga; drugi je sedam ocenio 1, a jednu — `mat-podudarnost-trouglova-q4`, ponuda c — oba su ocenila 2, pa taj zadatak čeka prepravku).

## 6. Šta se ne radi

- Zbirna tema, nivoi `advanced` i `challenge`, tekstualni odgovori: van obima (spec §15).
- Uklanjanje kapije `classify` zato što pada: ne. Ona je jedina mera da li se iz zadatka vidi šta on ispituje; da pada na šavovima kataloga je nalaz o katalogu.

## 7. Odluke vlasnika (30. 11. 2026.)

Četiri otvorena pitanja iz odeljaka 2, 3a i 5 presuđena su ovako. Svaka izmena sadržaja koja iz njih sledi ide istim putem kao do sada: `verify`, `lint`, slepi prolaz, a za standardne zadatke i prethodne teme grana i pregled grane (`edges packet --stale`).

### 7.1 Nivo (odeljak 2): zadatak se popravlja da odgovara svojoj ulozi u presudi

Usvojena je opcija (a), u oba smera. Nalazi nivoa iz priloga dele se po mestu zadatka u temi:

- **q4 pročitan kao osnovni:** prepisuje se u pravi višekorak ili prenos (novi tekst, odgovor, račun i objašnjenje). Razlog nije neslaganje etikete nego presuda: po spec §10.2 tačan drugi standardni zadatak daje `mastered`, a po §10.3 tada svi čvrsti preci bez stanja postaju `inferred`. Ako q4 nije višekorak, lažni su i presuda teme i izvod o precima.
- **q1 ili q2 pročitan kao standardni:** pojednostavljuje se u direktnu primenu jednog koraka. Razlog je isti, u drugom smeru: osnovni zadatak se postavlja posle pogrešnog prvog standardnog i deli `weak` od `shaky`; složen osnovni zadatak proglašava slabim učenika koji osnovu zna i šalje obilazak u pretke bez potrebe.
- **q3 pročitan kao osnovni:** ne menja se ako je direktan zadatak iz života; to je definicioni nalaz iz odeljka 1. Menja se samo ako je goli račun bez situacije, i to tako što dobija situaciju, ne drugi korak.
- **Opcija (b), premeštanje u `basic`, ne koristi se:** teme po pravilu imaju tačno dva standardna zadatka, a premeštanje etikete ne daje temi višekorak koji presuda traži.
- **Prigovor na nalaz:** autor koji smatra da je čitalac pogrešio upisuje razlog u izveštaj i ne menja zadatak; zadatak ide drugom slepom čitaocu s istim uputstvom. Ako drugi čitalac pročita nivo kao banka, nalaz se zatvara bez izmene; inače se zadatak menja. Jedan čitalac ne obara zadatak protiv obrazloženog prigovora, jer test zavisi od čitaoca (7.3).
- **Posao:** jedan agent po razredu s autorskim vodičem, redom iz odeljka 2. U isti prolaz idu popravke iz skena (`copy`, `borderline`) i iz odeljka 3b, jer menjaju isti tekst.

### 7.2 Šavovi kataloga (odeljak 3a): razdvojiti sažetke, pa ponovo meriti

Usvojena je opcija (a); (b) samo kao drugi korak, par po par.

- Za svaki par iz „Šavova po razredu“ u prilogu sažetak jedne ili obe teme dobija rečenicu koja kaže šta pripada kojoj temi. Sažetak vide i učenici, pa je izmena korisna i van kapije.
- Izmena sažetka ne menja otisak zadatka u evidenciji (`content_hash` gleda samo zapis zadatka), pa `classify sheet --stale` ne bi video ništa. Zato se za svaki razred u kome je sažetak promenjen ponavlja **ceo prolaz klasifikatora**. Isti prolaz ide s ispravljenim uputstvom, pa u tim razredima zatvara i definicione nalaze iz odeljka 1.
- Ako i posle toga čitalac za zadatak na šavu bira susednu temu, za **taj par** se uvodi opcija (b): spisak dozvoljenih suseda kao podatak, po paru, s razlogom i ishodom programa koji pokazuje preklapanje; `classify diff` prihvata susednu temu samo sa tog spiska. Opšte pravilo „tema ili susedna tema“ se ne uvodi.
- Par bez preklapanja u programu ne ide na spisak; tamo zadatak ne kaže šta ispituje i popravlja se po odeljku 3b.

### 7.3 Test ponuda (odeljak 5): obavezan protokol obrazaca

Usvojena je opcija (b).

- Uputstvo [`briefs/cueing.md`](../../briefs/cueing.md) dobija zatvoren spisak obrazaca koje čitalac proverava za svaki zadatak: samoproverljiv račun među ponudama, porodica formula, jedina očigledno tačna tvrdnja, nalepnica zablude i znak oblika (najduža, najokruglija, jedina s jedinicom, jedina rastuća).
- Uz svaki izbor čitalac upisuje obrazac koji je primenio ili `novčić`, i jednu rečenicu zašto. Format odgovora postaje `{"q001": {"pick": "a", "pattern": "račun", "why": "…"}}`. Stari format (samo slovo) i dalje se čita i računa kao danas: svaki pogodak se broji.
- `cueing diff` računa $p$ samo na pogotke s obrascem. Mera ostaje valjana: pogoci s obrascem su deo svih pogodaka, pa pod pretpostavkom da ponude ništa ne odaju nisu češći od slučaja. Mera prestaje da nagrađuje ili kažnjava sreću čitaoca, a protokol joj daje snagu koju je imao jači čitalac 4. razreda.
- Pogodak s jednim od četiri strukturna obrasca (račun, porodica formula, očigledno tačna tvrdnja, nalepnica zablude) je nalaz o tom zadatku i ide na spisak za prepisivanje bez obzira na $p$ razreda. Pogodak sa znakom oblika broji se u $p$, a ponude se prepisuju samo ako razred pada.
- Opcija (a), dva čitaoca po razredu, ne usvaja se: udvostručuje trošak, a čitaoci bez zajedničkog protokola ostaju neuporedivi.
- **Dopuna 30. 11. uveče (posle drugog kruga):** pravilo „strukturni pogodak je nalaz bez obzira na $p$“ se menja. U 2. razredu je jak čitalac s protokolom imao 5 strukturnih pogodaka od 13 izbora u testu ($p = 0{,}41$); to se očekuje od slučaja, jer čitalac koji uz svaki izbor traži „sredinu“ ili „najizvedeniju“ ponudu uvek nađe neki obrazac. Prepisivanje takvih zadataka bila bi jurnjava za šumom bez kraja. Zato: kad razred **pada**, svaki pogodak s obrascem ide na prepravku kao i do sada; kad razred **prolazi**, strukturni pogodak je nalaz tek kad ga drugi nezavisni čitalac na istom listu ponovi strukturnim obrascem (`cueing diff --replica`). Prag razreda ($p < 1/20$) se ne menja, a razred bez drugog čitaoca ne dobija `OK` dok ima strukturnih pogodaka.
- **Nalaz drugog kruga, 7. razred** (24 od 32, $p < 0{,}0001$): tačna ponuda je najčešće „najizvedenija“ iz datih podataka, a pogrešne su nedovršeni računi (zaboravljen koren, zaboravljeno deljenje sa 2, zbir umesto jednog ugla). Pogrešna ponuda zato mora biti **dovršen račun po pogrešnom pravilu** (npr. $\frac{n(n-2)}{2}$ umesto $\frac{n(n-3)}{2}$), a ne nedovršen tačan račun; i u skupu od tri ponude nijedna ne sme biti „sredina“ koja sa svakom drugom deli po jedno obeležje.
- **Redosled:** prvo 4. razred (oznaka uklonjena), zatim 1. i 7. razred (oznake iz prolaza bez protokola stoje dok ih prolaz s protokolom ne potvrdi ili obori), pa razredi koji padaju, posle prepisivanja ponuda.
- **Alat:** `cueing diff` čita novi format; izmena ide s testom u `tests/`.

### 7.4 Zadaci konstrukcije (odeljak 5): menja se oblik zadatka, bez izuzeća

Usvojena je opcija (b), za oba nivoa.

- Oblik „izaberi ispravan postupak“ (svaka ponuda je ceo postupak) se napušta. Ispravan postupak je jedini unutrašnje dosledan, pa ponude odaju odgovor bez znanja teme; pilot 6. razreda je to pokazao (prepisane ponude, 19 od 34 pogođenih umesto 20).
- Novi oblik bira autor za svaki zadatak:
  - **sledeći korak:** tekst daje početak ispravnog postupka, a svaka ponuda je jedan sledeći korak. Pogrešne ponude su koraci koje učenik sa zabludom zaista pravi (pogrešno teme, ugao na pogrešnom kraku, pogrešan otvor šestara), i nijedna se ne može odbaciti bez znanja konstrukcije;
  - **upis broja:** kad konstrukcija daje vrednost koja se izračunava iz osobine figure (ugao, dužina), a ne meri lenjirom. Mali ceo broj nije jak odgovor (spec §10.1), pa je za drugi standardni zadatak bolji sledeći korak.
- Opcija (a), izuzeće iz testa ponuda, ne usvaja se ni privremeno za osnovne zadatke: izuzeće je slabljenje kapije da bi sadržaj prošao, što `AGENTS.md` zabranjuje. 6. razred ostaje bez oznake `cueing` dok se ovi zadaci ne prepišu.
- **Obim:** grubo pretraživanje banke nalazi oko 13 zadataka s ponudama koji pominju postupak ili konstrukciju (5, 6. i 7. razred, najviše u 6.). Tačan spisak pravi agent iz banke; zadatak koji ne traži postupak (na primer, imenovanje tačke preseka) ostaje u svom obliku.

## 8. Izvršenje odluka i šta sledi (stanje 30. 11. 2026, posle nastavka rada)

Odluke iz odeljka 7 izvršavali su agenti, po jedan po razredu i po prolazu, svaki u svom worktree-u. Nalazi klasifikatora, testova ponuda i pregleda grana u 8.2 potiču iz izveštaja agenata (`_work/agents/<prolaz>-g<R>.report.md`); trenutno stanje kapija u evidenciji daje `python3 -m zg status`.

### 8.1 Urađeno i spojeno u `main`

- **7.2, šavovi:** sažeci 34 teme razdvojeni (1. razred 8, 3. razred 1, 6. razred 9, 7. razred 12, 8. razred 4). Klasifikator 7. razreda ponovljen posle toga i upisan u evidenciju (`1b07f02`).
- **7.3, protokol:** `cueing diff` čita obrazac uz svaki izbor (`račun`, `formula`, `tvrdnja`, `nalepnica`, `oblik`, `novčić`), računa $p$ samo na pogotke s obrascem i prijavljuje svaki pogodak sa strukturnim obrascem kao nalaz o zadatku; uputstvo [`briefs/cueing.md`](../../briefs/cueing.md) i testovi uz to (`07a0f7a`).
- **7.1, 7.4, 3b i sken:** po jedan agent po razredu izmenio je 144 zadatka (po razredu 40, 25, 9, 10, 12, 26, 14, 8). Nijednom zadatku nisu promenjeni nivo ni tip; zadaci konstrukcije 5. i 6. razreda dobili su oblik „sledeći korak“.
- **Slepi prolaz izmenjenih zadataka:** upisan za 2–4. razred (`bc00d7a`) i 6–8. razred (`0cd6d15`). U istom komitu `blind diff` počinje da poredi odgovor rešavača po vrednosti, kao sajt, pa isti broj zapisan na drugi način više nije drugi odgovor.
- **Pregled grana:** 1. razred — dve grane omekšane, jedna rečenica prepisana, jedna suvišna grana ukinuta (`21c19c4`); 3. razred — dve rečenice prepisane (`84c03ee`).
- **Popravke po slepom rešavaču:** tri zadatka 1. razreda, jedan zadatak 2. razreda, dva zadatka 3. razreda i jedan zadatak 6. razreda iz `agent/fixblind-g1/g2/g3/g6` spojeni posle `zg validate`, punih testova, `zg build` i `zg all`; zapise slepog pregleda još treba ponoviti po izmenama.
- **5. razred — slepi prolaz:** prepravljen `mat-paralelogram-osobine-q2` tako da pita za susedni ugao $B$ umesto za zbir uglova $A$ i $C$, koji je otkrivao odgovor u tekstu. Svih 12 zastarelih zadataka ponovo je slepo rešeno; nema različitih odgovora, nejedinstvenih rešenja ni ponuđenog pogrešnog odgovora koji bi rešavač prihvatio. Ispravljen je i oblik „zadatom kraku“ u zadatku o uglu, pa je taj zadatak posebno ponovo proveren. Evidencija `blind-solve` za 5. razred je tekuća.
- **Provera odgovora:** posle `zg verify` upisana je kapija `verify` za 1–5. razred; svih pet razreda sada ima nula zastarelih zapisa.

### 8.2 Preostale kapije i nalazi

- **Klasifikator, drugi krug** (posle prepisivanja i s ispravljenim uputstvom), pada po razredu: 1. razred 46 od 148 (tema 21, nivo 37), 2. razred 9 od 100, 3. razred 20 od 112, 4. razred 2 od 88, 5. razred 10 od 132 (samo nivo), 6. razred 32 od 140 (tema 13, nivo 21), 7. razred 13 od 120, 8. razred 14 od 92. Ukupno pada 146 od 932 zadatka; u prvom prolazu palo je 205. Najveći ostatak su 1. i 6. razred.
- **Test ponuda s protokolom** (pogođeno od ukupno): 1. razred 24 od 52 ($p = 0{,}204$), 2. razred 12 od 21 ($p = 0{,}010$), 3. razred 18 od 34 ($p = 0{,}042$), 4. razred 10 od 24 ($p = 0{,}063$), 5. razred 25 od 38 ($p < 0{,}0001$), 8. razred 11 od 19 ($p = 0{,}002$). Svaki razred ima pogotke sa strukturnim obrascem (2. razred: svih 12; 4. razred: 7), pa po 7.3 nijedan još ne prolazi, ni 1. i 4. razred kojima je $p$ iznad praga. U 6. razredu agent je stao na ograničenju broja zahteva API-ja, a ponovno pokretanje je zapelo na interaktivnom pitanju („Fork this session into current directory?“); 7. razred je u toku.
- **Pregled grana posle prepisivanja, presude nisu primenjene:** 2. razred 2 prejake grane i 2 netačna razloga; 4. razred 3 prejake, 3 netačna razloga i 1 meka koja treba da bude čvrsta; 8. razred 2 meke koje treba da budu čvrste (od 24). U 5. i 6. razredu agenti su stali u 8.12 na petočasovnom ograničenju naloga modela (novi zahtevi posle 16.26); 7. razred je u toku.

### 8.3 Nalaz o alatu: zapis grane ne zastareva kad se promene zadaci

`zg/ledger.py` (`gate_records`) za kapiju `edges` hešira samo zapis grane. Presuda grane, međutim, zavisi od zadataka obeju tema (protivnički test čita standardne zadatke teme A i zadatke teme B). Zato izmena zadatka ne čini granu zastarelom: `status` pokazuje grane 2. i 4–8. razreda kao proverene iako su njihovim temama prepisani standardni zadaci, a `edges packet --stale` takve grane ne bi izdao. Odeljak 7 i uvod ovog plana pretpostavljaju suprotno. Isto važi za klasifikator i sažetke tema (7.2).

- **Popravka:** zapis grane u evidenciji hešira ono što paket pregleda sadrži (granu i zadatke obeju tema), uz test u `tests/`. Posle toga se ponovo upisuju samo grane čija je presuda doneta posle poslednje izmene njihovih zadataka.
- **Popravljeno 30. 11. posle podne:** `ledger.gate_records` za kapiju `edges` hešira `edgereview.review_record` (stavku paketa bez preslovljavanja). U novoj šemi ponovo su upisane samo grane čiji je sadržaj neizmenjen: paket je isti kao u komitu koji je upisao staru oznaku, ili je presuda OK od 30. 11. data na paketu koji je i danas tekući. Ostale grane su zastarele i idu na pregled.

### 8.4 Sledeći koraci, redom

1. [x] Spojiti grane `agent/fixblind-g1`, `-g2`, `-g3` i `-g6`; svi prolaze `zg validate`, testove, build i `zg all`.
2. [x] Popraviti `mat-paralelogram-osobine-q2` i upisati novi slepi prolaz za 5. razred.
3. [x] Pokrenuti `zg verify` i upisati kapiju `verify` za 1–5. razred; sada nema zastarelih zapisa u tim kapijama.
4. Popravka heša grana je urađena (8.3). Preostaje primeniti presude grana za 2, 4. i 8. razred i dovršiti pregled 5, 6. i 7. razreda.
5. Upisati klasifikator drugog kruga (`ledger mark --gate classify --only-ids`) za zadatke koji su prošli. Preostali nalazi idu u treći krug popravki po 7.1 i 3b. Za par tema koji posle razdvojenih sažetaka i dalje pada uvodi se spisak dozvoljenih suseda (7.2, opcija b).
6. Prepisati ponude svih zadataka sa strukturnim nalazom, pa novi čitalac s protokolom za ceo razred; dovršiti 6. i 7. razred. Tek tada `ledger mark --gate cueing`.
7. Kad sve kapije budu tekuće: ažurirati „Šta mašina proverava“ u [`poznata-ogranicenja.md`](../../poznata-ogranicenja.md). Rečenica „u evidenciji nema zastarelog zapisa“ (odeljak o kapijama) danas nije tačna.

### 8.5 Podela rada od 30. 11. u 13.45 (Claude i Codex paralelno)

Da dve sesije ne bi menjale isto, posao je podeljen po kapiji i po zadatku:

- **Claude — test ponuda (korak 5 iz 8.4), svih 8 razreda.** Prepisuju se ponude zadataka sa spiska ispod; za 6. razred spisak daje novi čitalac s protokolom. Posle izmene: `verify`, `lint`, slepi prolaz izmenjenih zadataka, novi čitalac ponuda za ceo razred, pa `ledger mark --gate cueing`. Claude u tim zadacima menja samo `choices`, `answer` (id tačne ponude), `points_to` i `explanation`, a ne tekst, nivo ni temu. Upisuje kapije `cueing` i `blind-solve`, i to samo za zadatke koje je sam menjao.
- **Codex — koraci 2–4 iz 8.4:** upis provere, klasifikator (tekst, nivo i tema zadataka) i grane. Ne menja `choices`, `answer` ni `points_to` zadataka sa spiska ispod.
- **Pravila za obe strane:** agenti rade u svojim worktree-ovima, a u glavno stablo ide samo spajanje, posle `python3 -m zg all`. Upis u `data/ledger.json` i komit idu jednom komandom, nikad usred tuđeg spajanja. Grane se pregledaju poslednje, jer izmena ponuda čini zastarelim i grane čiji paket sadrži te zadatke.
- **Naknadno proširenje obima (30. 11.):** korisnik je tražio da se nastavak implementira direktno. U završnom diff-u popravljeno je 16 pitanja 5. razreda; tip, ponude i odgovori izmenjeni su gde je to nalaz pregleda zahtevao. Q2 o paralelogramu vraćen je na ranije pregledanu verziju za susedni ugao $B$ i ponovo proveren. Sveže provere obuhvataju 17 slepih rešavanja (jedan zadatak ponovljen) i 21 klasifikaciju (videti 8.6).
- **Spisak za prepisivanje ponuda** (nalazi sa strukturnim obrascem; u 5, 7. i 8. razredu, koji padaju, i pogoci sa znakom oblika):
  - 1. razred (9): `mat-geometrijska-tela-q3`, `mat-zatvorena-otvorena-linija-q3`, `mat-zatvorena-otvorena-linija-q4`, `mat-crtanje-lenjirom-q1`, `mat-sabiranje-do-10-q2`, `mat-oduzimanje-preko-desetice-q4`, `mat-brojevi-do-100-q1`, `mat-novac-q1`, `mat-merenje-nestandardnom-jedinicom-q3`
  - 2. razred (12): `mat-osobine-mnozenja-q1`, `mat-sastavljanje-novca-q3`, `mat-rimske-cifre-q4`, `mat-podudarne-figure-q1`, `mat-podudarne-figure-q2`, `mat-podudarne-figure-q3`, `mat-podudarne-figure-q4`, `mat-simetricne-figure-q1`, `mat-simetricne-figure-q2`, `mat-simetricne-figure-q3`, `mat-citanje-vremena-q3`, `mat-jedinice-vremena-q2`
  - 3. razred (7): `mat-pismeno-oduzimanje-q4`, `mat-uporedjivanje-razlomaka-q3`, `mat-osobine-pravougaonika-i-kvadrata-q1`, `mat-osobine-pravougaonika-i-kvadrata-q2`, `mat-konstrukcija-trougla-q2`, `mat-konstrukcija-trougla-q4`, `mat-uporedjivanje-velicina-q1`
  - 4. razred (7): `mat-pismeno-deljenje-q2`, `mat-zadaci-izraz-jednacina-nejednacina-q2`, `mat-uporedjivanje-razlomaka-po-brojiocu-q4`, `mat-kvadar-i-kocka-q2`, `mat-mreze-kvadra-i-kocke-q2`, `mat-povrsina-kvadrata-i-pravougaonika-q2`, `mat-povrsina-i-zapremina-kvadra-i-kocke-q4`
  - 5. razred (20): `mat-deljivost-po-poslednjim-ciframa-q2`, `mat-rastavljanje-na-proste-cinioce-q2`, `mat-reci-i-ili-ne-svaki-q2`, `mat-odnosi-medju-objektima-q1`, `mat-paralelna-prava-konstrukcija-q1`, `mat-paralelna-prava-konstrukcija-q2`, `mat-paralelna-prava-konstrukcija-q4`, `mat-normala-na-pravu-q1`, `mat-normala-na-pravu-q3`, `mat-merenje-ugla-i-crtanje-ugla-q2`, `mat-paralelogram-osobine-q2`, `mat-mesoviti-broj-q4`, `mat-uporedjivanje-razlomaka-razliciti-imenioci-q2`, `mat-mesna-vrednost-u-decimalnom-zapisu-q2`, `mat-razmera-q1`, `mat-aritmeticka-sredina-q2`, `mat-simetrala-duzi-i-simetrala-ugla-q2`, `mat-skupovi-unija-presek-razlika-q1`, `mat-zadaci-jednacinom-ili-nejednacinom-q2`, `mat-decimalni-zapis-razlomka-q1`
  - 6. razred (12, novi čitalac s protokolom 30. 11. u 13.50: 24 pogotka, u testu 12 od 16, $p = 0{,}0001$; pet nalaza su zadaci konstrukcije u obliku „sledeći korak“, pa i u tom obliku pogrešan korak mora biti uverljiva zabluda, a ne očigledno pogrešan): `mat-koordinatni-sistem-q2`, `mat-stubicasti-tackasti-linijski-dijagram-q2`, `mat-direktna-proporcionalnost-q2`, `mat-obrnuta-proporcionalnost-q2`, `mat-visina-trougla-q2`, `mat-konstrukcija-uglova-q2`, `mat-konstrukcija-trougla-po-elementima-q2`, `mat-konstrukcija-trougla-po-elementima-q3`, `mat-konstrukcija-trougla-po-elementima-q4`, `mat-podudarnost-trouglova-q4`, `mat-konstrukcija-paralelograma-i-trapeza-q2`, `mat-vektori-q2`
  - 7. razred (23): `mat-kvadrat-racionalnog-broja-q2`, `mat-jednacina-x2-jednako-a-q2`, `mat-realni-brojevi-q1`, `mat-kvadratni-koren-q4`, `mat-priblizna-vrednost-i-greska-q2`, `mat-priblizna-vrednost-i-greska-q3`, `mat-stepen-s-prirodnim-izloziocem-q2`, `mat-izraz-sa-realnim-brojevima-q2`, `mat-izraz-sa-realnim-brojevima-q4`, `mat-zadaci-izrazom-sa-realnim-brojevima-q2`, `mat-pitagorina-teorema-q2`, `mat-pitagorina-teorema-q4`, `mat-konstrukcija-kvadratnih-korena-q4`, `mat-rastavljanje-polinoma-na-cinioce-q1`, `mat-rastavljanje-polinoma-na-cinioce-q2`, `mat-jednacine-preobrazavanjem-polinoma-q2`, `mat-mnogougao-i-vrste-q2`, `mat-zbir-uglova-i-dijagonale-mnogougla-q2`, `mat-pravilni-mnogouglovi-q2`, `mat-primena-podudarnosti-u-dokazima-q3`, `mat-primena-podudarnosti-u-dokazima-q4`, `mat-realni-brojevi-q3`, `mat-srednja-vrednost-medijana-i-mod-q2`
  - 8. razred (11): `mat-proporcionalne-velicine-q2`, `mat-slicnost-trouglova-q2`, `mat-odnosi-tacke-prave-i-ravni-q2`, `mat-odnosi-tacke-prave-i-ravni-q3`, `mat-ortogonalna-projekcija-q2`, `mat-ortogonalna-projekcija-q4`, `mat-crtanje-odnosa-u-prostoru-q1`, `mat-piramida-q2`, `mat-linearna-funkcija-q2`, `mat-grafik-linearne-funkcije-q2`, `mat-linearna-jednacina-sa-dve-nepoznate-q2`

### 8.6 Paralelni nastavak rada (30. 11. 2026.)

- [x] **2. razred — grane:** primenjene su pregledane izmene, uklonjene dve grane bez oslonca, a temi „Čitanje vremena“ dodat je `root_reason`. Svež nezavisan paket posle korekcija prošao je sa 11/11 `OK`.
- [x] **4. razred — grane:** raniji pregled prihvatio je svih 16/16 grana. Izmene standardnih zadataka otvorile su osam novih pregleda; pet razloga je potvrđeno, a tri su korigovana nakon nalaza o deljenju i zaokruživanju. Završna nezavisna provera prihvatila je sve tri korekcije; G4 nema zastarelih grana.
- [ ] **8. razred — grane:** prethodni izveštaj predložio je dve meke grane kao čvrste, ali oba obrazloženja priznaju da učenik rešava q3 bez standardnog preduslova; po uputstvu to nije dovoljno za čvrstu granu. Ostaviti ih mekim dok se presuda ne ispravi ili nezavisno ponovi.
- [x] **4. razred — klasifikator i slepi rešavač:** klasifikator je prijavio četiri neslaganja; q1/q2 su preoblikovani kao provera već zapisanog izraza ili jednačine, q3 deljenja sada izričito traži pismeni postupak, a q3 pogleda na kocku traži objedinjavanje dva pogleda. Zadatak zaokruživanja dopunjen je poređenjem sa tačnim brojem. Svež klasifikator je zatvorio svih 19 zastarelih etiketa, a slepi rešavač svih sedam izmenjenih zadataka.
- [x] **5. razred — klasifikator:** popravljene su osnovne vežbe u tri teme i pojednostavljeni geometrijski q1/q2. Svež klasifikator je proverio 21 zastareli zadatak; završna provera je ponovljena i za q2. U temi konstrukcije paralele q1 sada opisuje klizanje pravouglog trougla duž nepomičnog lenjira, čime je razjašnjen traženi pribor.
- [x] **Slepi rešavač:** zastareli zadaci 1, 2, 3, 5. i 6. razreda prošli su poređenje sa bankom. U 3. i 6. razredu q4 je prebačen na brojčani odgovor radi uklanjanja dvosmislenih ponuda. U G5 je q2 vraćen na ranije pregledano pitanje o susednom uglu $B$; svež pojedinačni prolaz potvrdio je jedinstven odgovor $110^\circ$.
- [x] **5. razred — grane:** nakon provere obrazloženja izmenjeno je pet razloga i uklonjene četiri grane koje ne pomažu standardnim zadacima. Posle vraćanja osnovnog q2 ponovo su proverene tri pogođene grane; sve aktuelne grane G5 imaju svež prolaz.
- [ ] **Grane 6–8. razreda:** G6 i G7 imaju sveže zapise za svaku granu; u G8 je ostalo 26 grana za ponovni pregled prema aktuelnim zadacima.

### 8.7 Nastavak rada i aktuelno stanje (30. 11. 2026.)

Ovaj dodatak ispravlja status iz 8.6, koji je postao zastareo posle novih provera i prepravki pitanja. Trenutni brojevi zastarelih zapisa proveravaju se komandom `python3 -m zg status`.

- **Kapije sadržaja:** posle poslednjih izmena `python3 -m zg validate`, `verify` i `lint` prolaze. G1 q4 tipografska greška „unazak“ ispravljena je u „unazad“.
- **G1 grane:** preostali paket od 16 grana pregledan je: 15 je prošlo, a obrazloženje grane `mat-slaganje-figura>mat-geometrijske-figure` popravljeno je da opiše imenovanje delova kućice u q3 i pravougaonika nastalih presekom kvadrata u q4. Svež nezavisan sud potvrdio je korekciju; svih 16 zapisa je upisano i G1 nema zastarelih grana.
- **G2 grane:** nov nezavisan pregled 10 grana našao je 9 `OK` i jedno zastarelo obrazloženje (`mat-najbliza-desetica>mat-brojevi-do-100`). Razlog je prepravljen prema zadacima o razlici $86-15$ i zaokruživanju, nezavisno ponovo pregledan i upisan; G2 nema zastarelih grana.
- **G3 grane:** svež pregled 18/18 `OK`; sve su upisane, nema zastarelih grana.
- **G4 grane:** svež pregled preostalih 6/6 `OK`; svi zapisi su provereni prema aktuelnim paketima i upisani, nema zastarelih grana.
- **G5 i G6 grane:** u nezavisnom pregledu G5 je 7/8, a G6 11/13 grana bilo `OK` i upisano. Jedan razlog u G5 i dva u G6 su ispravljeni prema aktuelnim standardnim zadacima; svež re-pregled te tri grane čeka.
- **G7 grane:** ponovljeni pregled je potvrdio svih 18 tekućih grana, uključujući četiri korigovana obrazloženja; nema zastarelih grana.
- **G8 pitanja i grane:** bez promene ID-jeva ili tema, q1/q2 osnovni zadaci svedeni su na direktnu veštinu, a standardni zadaci o prizmi, prostornim pravama, mreži prizme, piramidi i linearnoj funkciji prepravljeni su da jasno traže naznačeni pojam. Dva nezavisna čitaoca potvrdila su da se zadatak sa senkom prirodno preklapa između sličnosti trouglova i Talesove teoreme, a primena površine lopte između formule za loptu i širih zadataka s telima; ti parovi dobijaju usko navedene susedne teme uz razlog i ishode programa. Posle ovih izmena `status` pokazuje 26 zastarelih provera odgovora, 17 slepih rešavanja, 37 klasifikacija i 24 grane. Sveži listovi rešavača i klasifikatora su napravljeni u `_work/blind/g8-postrewrite-2026-11-30/`, a nezavisni prolazi su u toku.

## Prilog: nalazi po razredu (sa napomenama čitalaca)

<details><summary>Suštinski nalazi</summary>

- `mat-polozaj-u-prostoru-q1` (basic): nivo: banka basic, čitalac standard — _Obrnuti odnos: Mila iza Pere znači Pera ispred Mile._ 
- `mat-geometrijske-figure-q4` (standard): nivo: banka standard, čitalac basic — _Prepoznavanje pravougaonika po broju strana i dužini._ 
- `mat-grupisanje-q2` (basic): nivo: banka basic, čitalac standard — _Treba isključiti veličinu i oblik da bi se prepoznala boja kao osobina._ 
- `mat-slaganje-figura-q4` (standard): nivo: banka standard, čitalac basic — _Rastavljanje kvadrata presekom na dva pravougaonika; i figure same po sebi su u igri._ 
- `mat-tacka-linija-duz-q4` (standard): nivo: banka standard, čitalac basic — _Prava linija nema početak ni kraj._ 
- `mat-crtanje-lenjirom-q3` (standard): tema: banka *Crtanje lenjirom*, čitalac *Tačka, linija i duž*; nivo: banka standard, čitalac basic — _Prava linija nema krajeve — crtanje lenjirom je podjedako prihvatljivo, jer je postupak iz tog sažetka._ 
- `mat-crtanje-lenjirom-q4` (standard): tema: banka *Crtanje lenjirom*, čitalac *Tačka, linija i duž*; nivo: banka standard, čitalac basic — _Ispituje se šta je nacrtano (duž, ne prava); postupak s lenjirom je kontekst, pa bi i crtanje lenjirom bilo prihvatljivo._ 
- `mat-brojevi-do-10-q3` (standard): tema: banka *Brojevi do 10*, čitalac *Brojanje unapred, unazad i sa preskokom* — _Uočiti koji je broj preskočen u nizu unazad._ 
- `mat-brojevna-prava-q4` (standard): nivo: banka standard, čitalac basic — _Pomeranje po dva mesta udesno na pravoj._ 
- `mat-poredjenje-do-10-q2` (basic): nivo: banka basic, čitalac standard — _Rečenica „Koliko je od njih veće od 8?“ je dvosmislena: traži li se koliko (broj 1) ili koji broj (9)._ 
- `mat-redni-brojevi-q2` (basic): nivo: banka basic, čitalac standard — _Pronaći mesto Pere pa prebrojati decu posle njega._ 
- `mat-rastavljanje-na-sabirke-q3` (standard): tema: banka *Rastavljanje broja na sabirke*, čitalac *Zadaci sa oduzimanjem*; nivo: banka standard, čitalac basic — _Struktura „od toga… a ostale“, jedno oduzimanje._ 
- `mat-sabiranje-do-10-q3` (standard): tema: banka *Sabiranje do 10*, čitalac *Zadaci sa sabiranjem*; nivo: banka standard, čitalac basic
- `mat-sabiranje-do-10-q4` (standard): tema: banka *Sabiranje do 10*, čitalac *Zadaci sa sabiranjem* — _Tri sabirka — više koraka._ 
- `mat-oduzimanje-do-10-q3` (standard): tema: banka *Oduzimanje do 10*, čitalac *Zadaci sa oduzimanjem*; nivo: banka standard, čitalac basic
- `mat-oduzimanje-do-10-q4` (standard): tema: banka *Oduzimanje do 10*, čitalac *Zadaci sa oduzimanjem* — _Dva oduzimanja (3 i 4) — više koraka._ 
- `mat-nepoznati-broj-u-jednakosti-q4` (standard): nivo: banka standard, čitalac basic
- `mat-brojevi-do-20-q3` (standard): tema: banka *Brojevi do 20*, čitalac *Zadaci sa sabiranjem*; nivo: banka standard, čitalac basic
- `mat-brojevi-do-20-q4` (standard): nivo: banka standard, čitalac basic — _Brojanje obojenih polja do 20; mreža je samo nosač slike._ 
- `mat-sabiranje-preko-desetice-q3` (standard): tema: banka *Sabiranje s prelaskom preko desetice*, čitalac *Zadaci sa sabiranjem*; nivo: banka standard, čitalac basic
- `mat-sabiranje-preko-desetice-q4` (standard): tema: banka *Sabiranje s prelaskom preko desetice*, čitalac *Brojevna prava*; nivo: banka standard, čitalac basic — _Koraci udesno po pravoj; sabiranje preko desetice je druga strana istog zadatka._ 
- `mat-oduzimanje-preko-desetice-q3` (standard): tema: banka *Oduzimanje s prelaskom preko desetice*, čitalac *Zadaci sa oduzimanjem*; nivo: banka standard, čitalac basic
- `mat-osobine-sabiranja-q4` (standard): tema: banka *Osobine sabiranja*, čitalac *Zadaci sa sabiranjem* — _Tri sabirka — više koraka od jednog sabiranja._ 
- `mat-brojevi-do-100-q2` (basic): tema: banka *Brojevi do 100*, čitalac *Brojanje unapred, unazad i sa preskokom* — _Brojanje sa preskokom za deset._ 
- `mat-brojevi-do-100-q4` (standard): nivo: banka standard, čitalac basic — _Pisanje dvocifrenog broja iz izgovorenog naziva; 39 je mamac._ 
- `mat-brojanje-unapred-unazad-q4` (standard): tema: banka *Brojanje unapred, unazad i sa preskokom*, čitalac *Brojevna prava*; nivo: banka standard, čitalac basic — _Koraci unazad po pravoj._ 
- `mat-poredjenje-do-100-q1` (basic): nivo: banka basic, čitalac standard — _Kao q045: „Koliko je od njih veće od 55?“ dvosmisleno — broj 1 ili broj 58._ 
- `mat-poredjenje-do-100-q2` (basic): nivo: banka basic, čitalac standard — _Tri poređenja pa prebrojavanje koliko ih je manje._ 
- `mat-sabiranje-do-100-bez-prelaska-q3` (standard): tema: banka *Sabiranje do 100 bez prelaska*, čitalac *Zadaci sa sabiranjem*; nivo: banka standard, čitalac basic — _Rečenica „Koliko je tih knjiga?“ je nezgrapna — nedostaje reč ukupno ili sve._ 
- `mat-sabiranje-do-100-bez-prelaska-q4` (standard): tema: banka *Sabiranje do 100 bez prelaska*, čitalac *Brojevna prava* — _Sabiranje po pravoj s upisanim deseticama; moglo bi biti i sabiranje do 100 bez prelaska._ 
- `mat-oduzimanje-do-100-bez-prelaska-q3` (standard): tema: banka *Oduzimanje do 100 bez prelaska*, čitalac *Zadaci sa oduzimanjem*; nivo: banka standard, čitalac basic
- `mat-oduzimanje-do-100-bez-prelaska-q4` (standard): tema: banka *Oduzimanje do 100 bez prelaska*, čitalac *Brojevna prava* — _Oduzimanje po pravoj s upisanim deseticama; moglo bi biti i oduzimanje do 100 bez prelaska._ 
- `mat-pravilo-u-nizu-q1` (basic): tema: banka *Pravilo u nizu*, čitalac *Brojanje unapred, unazad i sa preskokom* — _Preskakanje za dva; niz parnih brojeva je jednako prihvatljivo._ 
- `mat-pravilo-u-nizu-q2` (basic): tema: banka *Pravilo u nizu*, čitalac *Brojanje unapred, unazad i sa preskokom* — _Brojanje unazad sa preskokom za dva; pravilo u nizu je jednako prihvatljivo._ 
- `mat-novac-q4` (standard): nivo: banka standard, čitalac basic — _Razlika vrednosti apoena 100 i 20._ 
- `mat-kvadratna-mreza-q4` (standard): nivo: banka standard, čitalac basic — _Pomeranje tačke za zadati broj polja u mreži._ 

</details>
<details><summary>Suštinski nalazi</summary>

- `mat-mnozenje-nulom-i-jedinicom-q1` (basic): nivo: banka basic, čitalac standard — _Prazne kutije — zamka 8·0=0 kroz kratku priču._ 
- `mat-redosled-operacija-q3` (standard): tema: banka *Redosled računskih operacija*, čitalac *Zadaci s dve računske operacije* — _Izraz 4·9+30 je dat u tekstu — zadatak se pretapa u redosled računskih operacija._ 
- `mat-redosled-operacija-q4` (standard): nivo: banka standard, čitalac basic — _Pitanje o pravilu redosleda uz distraktor 'svejedno je' — granica basic/standard._ 
- `mat-zadaci-sa-dve-operacije-q1` (basic): nivo: banka basic, čitalac standard — _3·4+5 — 'Ima i još 5 kocki' je nespretan red reči, ali razumljiv._ 
- `mat-zadaci-sa-dve-operacije-q2` (basic): nivo: banka basic, čitalac standard
- `mat-razlomci-oblika-jedna-n-q3` (standard): tema: banka *Razlomci oblika 1/n*, čitalac *mat-razlomki-oblika-jedna-n* — _Razlomak 1/3 primenjen na skup od 36 predmeta (36:3=12); podjednako bi stajalo i pod tabličnim deljenjem, pa tema nije jednoznačna._ 
- `mat-sastavljanje-novca-q1` (basic): nivo: banka basic, čitalac standard — _Srž je obično oduzimanje 70−50; okvir slaganja sume novca je tanak._ 
- `mat-sastavljanje-novca-q2` (basic): nivo: banka basic, čitalac standard — _Ista suma iz različitih apoena (3×10 prema 6×5) — srž teme._ 
- `mat-rimske-cifre-q4` (standard): nivo: banka standard, čitalac basic
- `mat-prikaz-podataka-q4` (standard): nivo: banka standard, čitalac basic — _Srž je 9+5; okvir stubičastog dijagrama je tanak — graniči se sa tekstualnim zadatkom sa sabiranjem._ 
- `mat-prava-poluprava-duz-q4` (standard): nivo: banka standard, čitalac basic
- `mat-crtanje-figura-na-mrezi-q2` (basic): nivo: banka basic, čitalac standard — _Pita za dve duže stranice (7+7) na mreži — isto bi stalo pod obim (ali pita samo dve stranice) ili precrtavanje u mrežu; izraz 'stranice zauzimaju polja' je neobičan._ 
- `mat-podudarne-figure-q2` (basic): nivo: banka basic, čitalac standard — _Zamka o okrenutosti kvadrata — tumačenje pojma podudarnosti._ 
- `mat-dopunjavanje-simetricne-figure-q4` (standard): nivo: banka standard, čitalac basic
- `mat-merenje-duzine-q4` (standard): nivo: banka standard, čitalac basic — _Stilski: '…i stala. Na kom broju je stala?' — ista reč dva puta u dve rečenice._ 

</details>
<details><summary>Suštinski nalazi</summary>

- `mat-mnozenje-jednocifrenim-brojem-q4` (standard): tema: banka *Množenje jednocifrenim brojem*, čitalac *Zadaci s izrazom ili jednačinom*; nivo: banka standard, čitalac basic — _Sastavljanje izraza 3·120+45 iz priče; jednako moguća tema množenja jednocifrenim brojem._ 
- `mat-izraz-sa-tri-operacije-q3` (standard): tema: banka *Izraz s tri operacije*, čitalac *Zadaci s izrazom ili jednačinom* — _Izraz 150-4·12+20 iz priče — tri operacije._ 
- `mat-izraz-sa-tri-operacije-q4` (standard): nivo: banka standard, čitalac basic
- `mat-nejednacine-sa-sabiranjem-i-oduzimanjem-q1` (basic): nivo: banka basic, čitalac standard — _Najveći broj koji ispunjava nejednačinu — skup rešenja._ 
- `mat-nejednacine-sa-sabiranjem-i-oduzimanjem-q2` (basic): nivo: banka basic, čitalac standard — _Najveći broj koji ispunjava nejednačinu x-15<40._ 
- `mat-nejednacine-sa-sabiranjem-i-oduzimanjem-q4` (standard): nivo: banka standard, čitalac basic — _Uvrštavanje broja u nejednačinu — jedan korak; reč 'nejednačina' je novost 3. razreda._ 
- `mat-zadaci-sa-izrazom-ili-jednacinom-q2` (basic): tema: banka *Zadaci s izrazom ili jednačinom*, čitalac *Jednačine do 1000*; nivo: banka basic, čitalac standard — _Iz priče se sastavlja jednačina 6·x=96._ 
- `mat-paralelne-i-normalne-prave-q1` (basic): nivo: banka basic, čitalac standard — _Prepoznavanje paralelnih pravih uz odbacivanje distraktora 'seku se daleko, van slike'._ 
- `mat-ugao-i-vrste-uglova-q2` (basic): nivo: banka basic, čitalac standard — _Poenta: veličina ugla ne zavisi od dužine krakova — tumačenje, ne računanje._ 
- `mat-osobine-pravougaonika-i-kvadrata-q2` (basic): nivo: banka basic, čitalac standard — _Poređenje kvadrata i pravougaonika po stranicama._ 
- `mat-jedinice-duzine-mm-i-km-q4` (standard): tema: banka *Milimetar i kilometar*, čitalac *Upoređivanje jedinica* — _Poređenje duži u cm i mm; jednako moguća tema jedinice dužine._ 
- `mat-jedinice-vremena-vek-i-sekund-q3` (standard): tema: banka *Vek, decenija i sekund*, čitalac *Upoređivanje jedinica* — _Poređenje trajanja u min i s; jednako moguća tema vek i sekund._ 
- `mat-uporedjivanje-velicina-q2` (basic): nivo: banka basic, čitalac standard — _Pretvorba km u m pa oduzimanje; jednako moguća tema jedinice dužine._ 
- `mat-uporedjivanje-velicina-q4` (standard): tema: banka *Upoređivanje jedinica*, čitalac *Vek, decenija i sekund* — _Tri pretvorbe u sekunde pa poređenje; jednako moguća tema upoređivanje veličina._ 

</details>
<details><summary>Suštinski nalazi</summary>

- `mat-prirodni-brojevi-do-milion-q1` (basic): tema: banka *Prirodni brojevi do milion*, čitalac *Mesna vrednost cifre* — _Sastavljanje broja po mesnim vrednostima; nazivi 'stotine hiljada' i 'desetice hiljada' su 4. razred._ 
- `mat-svojstva-racunskih-operacija-q4` (standard): nivo: banka standard, čitalac basic — _Združivanje 125·8; preklapa se s osobinama množenja iz 2. razreda._ 
- `mat-izrazi-sa-promenljivom-q3` (standard): tema: banka *Izrazi s promenljivom*, čitalac *Zadaci s izrazom, jednačinom ili nejednačinom* — _Sastavljanje izraza s promenljivom i uvrštavanje vrednosti u problemskom kontekstu — više koraka._ 
- `mat-jednacine-i-nejednacine-u-n0-q2` (basic): nivo: banka basic, čitalac standard — _Brojanje rešenja nejednačine u N0 — zamka je uključivanje nule; 'skup prirodnih brojeva i nule' je jezik 4. razreda._ 
- `mat-zadaci-izraz-jednacina-nejednacina-q1` (basic): nivo: banka basic, čitalac standard — _Sastavljanje izraza s dve operacije (35·3 + 35)._ 
- `mat-visestruke-dekadne-jedinice-q2` (basic): nivo: banka basic, čitalac standard — _Obrnuti smer pitanja — iz zaokruženog broja zaključiti na koju je jedinicu zaokružen; traži tumačenje._ 
- `mat-uporedjivanje-razlomaka-po-brojiocu-q4` (standard): tema: banka *Upoređivanje razlomaka s jednakim brojiocima*, čitalac *Jednakost razlomaka* — _Presudno je poređenje 3/6 i 3/4 preko jednakosti razlomaka; mogla bi se vezati i za poređenje razlomaka._ 
- `mat-decimalni-zapis-dve-decimale-q4` (standard): tema: banka *Decimalni zapis s dve decimale*, čitalac *Oduzimanje decimalnih brojeva* — _Traži i zapis s dve decimale i pretvaranje rezultata iz cm u mm; slično bi stajalo i pod decimalni zapis s dve decimale._ 
- `mat-jedinice-povrsine-q3` (standard): tema: banka *Jedinice površine*, čitalac *Površina kvadrata i pravougaonika* — _Površina kvadrata (stranica pola kilometra) pomnožena s brojem polja; traži i pretvaranje km u m._ 
- `mat-povrsina-i-zapremina-kvadra-i-kocke-q2` (basic): nivo: banka basic, čitalac standard — _Površina kocke kroz kvadrat stranice i broj strana — povezivanje._ 

</details>
<details><summary>Suštinski nalazi</summary>

- `mat-linearna-jednacina-i-nejednacina-q2` (basic): nivo: banka basic, čitalac standard — _Rešavanje nejednačine pa izbor najvećeg prirodnog broja._ 
- `mat-linearna-jednacina-i-nejednacina-q3` (standard): tema: banka *Jednostavna linearna jednačina i nejednačina*, čitalac *Svakodnevni zadatak jednačinom ili nejednačinom*; nivo: banka standard, čitalac basic — _Prevod priče u (135 − 45) : 3 — poznat postupak._ 
- `mat-zadaci-jednacinom-ili-nejednacinom-q1` (basic): tema: banka *Svakodnevni zadatak jednačinom ili nejednačinom*, čitalac *Jednostavna linearna jednačina i nejednačina* — _Obrnuti red radnji — poznat način rešavanja._ 
- `mat-centralna-simetrija-i-translacija-q2` (basic): nivo: banka basic, čitalac standard — _Zamka '6 cm' — treba razumeti da translacija ne menja dužinu; termin 'translacija' tek u 5. razredu._ 
- `mat-uporedjivanje-razlomaka-razliciti-imenioci-q1` (basic): nivo: banka basic, čitalac standard — _Rečenica 'Za koliko je veći od njih veći od manjeg?' je nejasna — dvostruko 'veći'._ 
- `mat-razmera-q2` (basic): nivo: banka basic, čitalac standard — _'u razmeri 3 : 4' bez objašnjenja — razume se tek uz pojam razmere._ 

</details>
<details><summary>Suštinski nalazi</summary>

- `mat-celi-brojevi-q4` (standard): nivo: banka standard, čitalac basic — _Poređenje poena po mestu na brojevnoj pravoj; treći po redu je -2._ 
- `mat-apsolutna-vrednost-q2` (basic): tema: banka *Apsolutna vrednost celog broja*, čitalac *Suprotan broj, apsolutna i recipročna vrednost* — _Pronalazi se suprotan broj od -12 i sabere s 30; dva poznata koraka, bez povezivanja._ 
- `mat-apsolutna-vrednost-q3` (standard): tema: banka *Apsolutna vrednost celog broja*, čitalac *Celi brojevi*; nivo: banka standard, čitalac basic — _Poređenje negativnih spratova i brojanje spratova ispod nule (| -7 | = 7); tekst je svakodnevan i jasan._ 
- `mat-mnozenje-i-deljenje-celih-brojeva-q4` (standard): tema: banka *Množenje i deljenje celih brojeva*, čitalac *Sabiranje i oduzimanje celih brojeva* — _Ukupan pad je 5 - (-43) = 48 cm, pa je dnevni pad 6 cm (ponuda c); ponuda -6 kida znak._ 
- `mat-racionalni-brojevi-q1` (basic): tema: banka *Racionalni brojevi*, čitalac *Decimalni zapis razlomka* — _0,75 = 3/4 pa je a + b = 7; prevodjenje decimalnog zapisa u neskrativ razlomak._ 
- `mat-racionalni-brojevi-q3` (standard): tema: banka *Racionalni brojevi*, čitalac *Sabiranje i oduzimanje racionalnih brojeva* — _Razlika nivoa je 2/3 - 3/5 = 1/15; mešani zapis razlomka i decimalnog broja sa znacima._ 
- `mat-suprotan-broj-apsolutna-reciprocna-q4` (standard): tema: banka *Suprotan broj, apsolutna i recipročna vrednost*, čitalac *Množenje i deljenje razlomaka* — _Promene su 2/3·1/2 = 1/3 i 1/2·5/6 = 5/12, pa je veća po apsolutnoj vrednosti 5/12; množenje i poređenje._ 
- `mat-izraz-sa-racionalnim-brojevima-q1` (basic): nivo: banka basic, čitalac standard — _Prvo množenje pa sabiranje: 1/2 + 1/6 = 2/3; dve operacije po redosledu._ 
- `mat-izraz-sa-racionalnim-brojevima-q2` (basic): nivo: banka basic, čitalac standard — _Izraz s dve operacije i redosledom računanja (podeliti, pa oduzeti); više koraka._ 
- `mat-izraz-sa-racionalnim-brojevima-q3` (standard): tema: banka *Vrednost izraza s racionalnim brojevima*, čitalac *Sabiranje i oduzimanje racionalnih brojeva* — _Sabiranje triju razlomaka na zajednički imenilac (3/4 + 1/8 - 1/3 = 13/24); korak 1/6 od toga je množenje razlomaka._ 
- `mat-jednacina-i-nejednacina-u-q-q2` (basic): nivo: banka basic, čitalac standard — _Nejednačina -3x + 2 > 0 daje x < 2/3, pa je najveći cio broj 0; više koraka i pažnja na znak._ 
- `mat-zadaci-izrazom-jednacinom-ili-nejednacinom-q1` (basic): nivo: banka basic, čitalac standard — _Rečju zadat problem koji traži sastavljanje jednačine s razlomcima (npr. 3x = 3/4) i njeno rešenje 1/4._ 
- `mat-koordinatni-sistem-q4` (standard): nivo: banka standard, čitalac basic — _Poređenje po prvoj koordinati (negativnih brojeva) i čitanje druge; koordinate su iz 6. razreda._ 
- `mat-stubicasti-tackasti-linijski-dijagram-q2` (basic): tema: banka *Stubičasti, tačkasti i linijski dijagram*, čitalac *Koordinatni sistem* — _Par (dan, temperatura) se preslikava u koordinate tačke (4, -1); reč koordinata je iz 6. razreda, a pitanje bi moglo pripadati i temi o tačkastom dijagramu._ 
- `mat-stubicasti-tackasti-linijski-dijagram-q4` (standard): tema: banka *Stubičasti, tačkasti i linijski dijagram*, čitalac *Koordinatni sistem*; nivo: banka standard, čitalac basic — _Niža tačka je (14, -8) jer je -8 manje od -4; koordinate i poređenje, uz pojam koordinatnog početka iz 6. razreda._ 
- `mat-citanje-tabele-i-grafikona-q4` (standard): tema: banka *Čitanje tabele i grafikona*, čitalac *Tabela i kružni dijagram* — _Treba saberati sve dane (200) i izraziti subotu (60) kao procenat celine (30%); više koraka s tumačenjem._ 
- `mat-proporcija-q3` (standard): tema: banka *Proporcija*, čitalac *Direktna proporcionalnost* — _Srazmernost brašna i šećera rešava se proporcijom s razlomcima; odgovor 3 kg._ 
- `mat-proporcija-q4` (standard): tema: banka *Proporcija*, čitalac *Direktna proporcionalnost* — _Karta i stvarnost su direktno srazmerne, pa 3,5:70 = 2,5:x daje 50 m; jednako moguće teme razmera (5. razred) i proporcija._ 
- `mat-direktna-proporcionalnost-q1` (basic): nivo: banka basic, čitalac standard — _Cena raste s masom: 2 : 320 = 5 : x daje 800 dinara; reči su jednostavne._ 
- `mat-direktna-proporcionalnost-q2` (basic): nivo: banka basic, čitalac standard — _Količnici cene i mase nisu isti (150, 140, 143), pa odgovor nije direktno srazmerna (ponuda b); provera količnika po redovima._ 
- `mat-obrnuta-proporcionalnost-q1` (basic): nivo: banka basic, čitalac standard — _Više radnika za manje dana: 6·12 = 72 radnik-dana, pa 9 radnika radi 8 dana._ 
- `mat-obrnuta-proporcionalnost-q2` (basic): nivo: banka basic, čitalac standard — _Treba proveriti proizvode u tabeli i prepoznati obrnutu srazmernost; pojmovi direktno i obrnuto proporcionalni su iz 6. razreda, iako je objašnjenje u ponudi samo po sebi jasno._ 
- `mat-jednakokraki-i-jednakostranicni-trougao-q2` (basic): tema: banka *Jednakokraki i jednakostranični trougao*, čitalac *Vrste trouglova* — _Razvrstavanje trougla po stranicama je gradivo 3. razreda; isto pitanje bi moglo pripadati i temi 6. razreda o jednakokrakom i jednakostraničnom trouglu._ 
- `mat-visina-trougla-q2` (basic): nivo: banka basic, čitalac standard — _Ispravan je postupak d, konstrukcija normale iz temena na pravu šestarom; prepoznavanje postupka traži tumačenje._ 
- `mat-odnos-stranica-i-uglova-q2` (basic): nivo: banka basic, čitalac standard — _Trougao nejednakost: treća stranica je strogo veća od 8 - 5, pa je najmanja celobrojna 4; tumačenje nejednakosti._ 
- `mat-konstrukcija-uglova-q3` (standard): tema: banka *Konstrukcija uglova od 90° i 60° i njihovih delova*, čitalac *Merenje ugla i crtanje ugla zadate mere* — _Treba iz dve skale transportera izabrati oštar ugao od 40 stepeni, pa polovina iznosi 20; tumačenje merenja._ 
- `mat-konstrukcija-trougla-po-elementima-q1` (basic): tema: banka *Konstrukcija trougla po zadatim elementima*, čitalac *Konstrukcija trougla*; nivo: banka basic, čitalac standard — _Poluprečnici lukova su CA = 6 i CB = 8, pa je zbir 14; jednako moguća tema o konstrukciji po elementima iz 6. razreda._ 
- `mat-konstrukcija-trougla-po-elementima-q2` (basic): tema: banka *Konstrukcija trougla po zadatim elementima*, čitalac *Konstrukcija trougla* — _Pitanje o pomagalima za trougao iz tri stranice odgovara konstrukciji trougla iz 3. razreda; isto pokriva i tema iz 6. razreda o konstrukciji po elementima._ 
- `mat-konstrukcija-trougla-po-elementima-q4` (standard): tema: banka *Konstrukcija trougla po zadatim elementima*, čitalac *Konstrukcija uglova od 90° i 60° i njihovih delova* — _Ispravno je konstruisati ugao od 60 stepeni i na krakovima odložiti po 4 cm (ponuda c); povezuje ugao i jednakostranični trougao._ 
- `mat-centar-opisane-i-upisane-kruznice-q3` (standard): tema: banka *Centar opisane i upisane kružnice trougla*, čitalac *Krug, tangenta i tetiva* — _Trougao AOB je jednakokraki (po 40 stepeni), a tangenta je normalna na poluprečnik, pa je manji ugao s tetivom 50; povezuje tangentu, tetivu i jednakokraki trougao._ 
- `mat-cetvorougao-i-zbir-uglova-q3` (standard): tema: banka *Četvorougao i zbir njegovih uglova*, čitalac *Uglovi trougla i zbir uglova* — _U trouglu ABC je ugao BAC = 78 - 33 = 45, pa je ugao ACB = 180 - 45 - 97 = 38; četvorougao je samo okvir._ 
- `mat-romb-pravougaonik-i-kvadrat-q3` (standard): tema: banka *Romb, pravougaonik i kvadrat*, čitalac *Paralelogram: osobine i uslovi* — _Iz uslova (jedan par naspramnih jednakih i paralelnih stranica uz pravi ugao) zaključuje se da je četvorougao pravougaonik, čije se dijagonale polove i jednake, te BD = 50 cm; isto bi mogla ispitivati i tema o rombu, pravougaoniku i kvadratu._ 
- `mat-konstrukcija-paralelograma-i-trapeza-q1` (basic): tema: banka *Konstrukcija paralelograma i trapeza*, čitalac *Osnovna svojstva paralelograma* — _Naspramne stranice paralelograma su jednake, pa je obim 2·(7 + 4) = 22; konstrukcija je samo okvir, pa bi zadatak mogao pripadati i temi o konstrukciji paralelograma._ 
- `mat-konstrukcija-paralelograma-i-trapeza-q2` (basic): nivo: banka basic, čitalac standard — _Izbor sledećeg koraka konstrukcije trapeza iz osnovice, kraka i uglova (ponuda a); rečnik trapeza je iz 6. razreda._ 
- `mat-konstrukcija-paralelograma-i-trapeza-q3` (standard): tema: banka *Konstrukcija paralelograma i trapeza*, čitalac *Paralelogram: osobine i uslovi*; nivo: banka standard, čitalac basic — _Dijagonale paralelograma se polove, pa je BO = 8:2 = 4; konstrukcija iz stranica i dijagonale je okvir._ 
- `mat-konstrukcija-paralelograma-i-trapeza-q4` (standard): tema: banka *Konstrukcija paralelograma i trapeza*, čitalac *Paralelogram: osobine i uslovi* — _Lukovi obezbeđuju BC = AD i CD = AB, pa četvorougao ispunjava uslov o naspramnim stranicama (ponuda b); konstrukcija je okvir._ 
- `mat-povrsina-cetvorougla-normalne-dijagonale-q3` (standard): tema: banka *Površina četvorougla s normalnim dijagonalama*, čitalac *Površina paralelograma, trougla i trapeza* — _Dve površine i zbir; površina romba preko dijagonala pripada susednoj temi, a stranice 10 m i 17 m su smetnja pri izboru osnovice._ 

</details>
<details><summary>Suštinski nalazi</summary>

- `mat-kvadrat-racionalnog-broja-q3` (standard): tema: banka *Kvadrat racionalnog broja*, čitalac *Množenje i deljenje razlomaka* — _Množenje i deljenje razlomaka uz obim i površinu kvadrata; poslednji korak je kvadrat razlomka._ 
- `mat-kvadrat-racionalnog-broja-q4` (standard): tema: banka *Kvadrat racionalnog broja*, čitalac *Množenje i deljenje razlomaka* — _Koren 9/16 = 3/4, pa 2/3·3/4 = 1/2 i obim 2 : 2/5 = 5 letvica; tema nije jedinstveno čitljiva._ 
- `mat-jednacina-x2-jednako-a-q2` (basic): nivo: banka basic, čitalac standard — _Treba proveriti svaku ponudu i prepoznati da 3 nije kvadrat racionalnog broja._ 
- `mat-jednacina-x2-jednako-a-q3` (standard): tema: banka *Jednačina x² = a i novi brojevi*, čitalac *Kvadratni koren*; nivo: banka standard, čitalac basic — _Koren savršenog kvadrata 6,25; tekst ne pominje koren pa je tema donekle skrivena._ 
- `mat-jednacina-x2-jednako-a-q4` (standard): tema: banka *Jednačina x² = a i novi brojevi*, čitalac *Kvadratni koren* — _Površina 1/4 pa koren; korak množenja razlomaka je sporedan._ 
- `mat-realni-brojevi-q2` (basic): tema: banka *Realni brojevi i brojevna prava*, čitalac *Kvadratni koren* — _Ograničavanje √29 između 5 i 6._ 
- `mat-realni-brojevi-q4` (standard): tema: banka *Realni brojevi i brojevna prava*, čitalac *Kvadratni koren* — _Polazište −2,5 (stranica kvadrata 6,25), pomeranje za √13; zaustavlja se između 1 i 2._ 
- `mat-kvadratni-koren-q4` (standard): tema: banka *Kvadratni koren*, čitalac *Realni brojevi i brojevna prava* — _Procena √130 između 11 i 12 uz predznak minus._ 
- `mat-stepen-s-prirodnim-izloziocem-q3` (standard): tema: banka *Stepen s prirodnim izložiocem*, čitalac *Problem iz života izrazom s realnim brojevima* — _Koren 9/16 = 3/4 pa kub; zapremina 27/64 dm³._ 
- `mat-stepen-s-prirodnim-izloziocem-q4` (standard): tema: banka *Stepen s prirodnim izložiocem*, čitalac *Problem iz života izrazom s realnim brojevima* — _Iz površine kocke preko kvadratnog korena do zapremine; više koraka._ 
- `mat-zadaci-izrazom-sa-realnim-brojevima-q1` (basic): tema: banka *Problem iz života izrazom s realnim brojevima*, čitalac *Računanje izraza s korenima i stepenima* — _(2√3)² = 4·3 = 12; moguća i tema mat-kvadratni-koren._ 
- `mat-zadaci-izrazom-sa-realnim-brojevima-q2` (basic): tema: banka *Problem iz života izrazom s realnim brojevima*, čitalac *Kvadratni koren* — _Stranica kvadrata je √12, pa je obim 4·√12._ 
- `mat-grafik-funkcije-y-kx-q3` (standard): tema: banka *Grafik funkcije y = kx*, čitalac *Direktna proporcionalnost*; nivo: banka standard, čitalac basic — _Očitana cena jednog kilograma i računanje cene četiri; bez reči 'funkcija' čitam kao srazmernost._ 
- `mat-grafik-funkcije-y-kx-q4` (standard): nivo: banka standard, čitalac basic — _Grafik y = −2x; dubina 10 m posle 5 minuta. Moguća i tema direktne proporcionalnosti._ 
- `mat-konstrukcija-kvadratnih-korena-q1` (basic): nivo: banka basic, čitalac standard — _Dijagonala pravougaonika se šestarom prenosi na brojevnu pravu; traži se √41 između 6 i 7._ 
- `mat-konstrukcija-kvadratnih-korena-q4` (standard): tema: banka *Tačke za kvadratne korene na brojevnoj pravoj*, čitalac *Pitagorina teorema* — _Katete 2 i 3 daju hipotenuzu √13, a zbir uglova trougla ugao od 34 stepena; meša dve teme._ 
- `mat-stepen-dekadne-jedinice-q4` (standard): tema: banka *Stepen dekadne jedinice s celobrojnim izložiocem*, čitalac *Problem iz života izrazom s realnim brojevima* — _Koren od 2,25 pa kubna zapremina; napomena s 10⁻³ je rečnik sedmog razreda._ 
- `mat-monomi-i-polinomi-q3` (standard): tema: banka *Monomi i polinomi*, čitalac *Problem iz života izrazom s realnim brojevima* — _Izraz 2a² i jednačina 2a² = 12,5; stranica 2,5 dm._ 
- `mat-monomi-i-polinomi-q4` (standard): tema: banka *Monomi i polinomi*, čitalac *Problem iz života izrazom s realnim brojevima* — _Problem iz života: izraz s promenljivom i kvadratni koren od 6,25; tema nije jedinstveno čitljiva iz teksta._ 
- `mat-rastavljanje-polinoma-na-cinioce-q3` (standard): tema: banka *Rastavljanje polinoma na činioce*, čitalac *Kvadrat binoma i razlika kvadrata* — _Prepoznavanje kvadrata binoma x²+10x+25 pa obim 4(x+5) = 100._ 
- `mat-jednacine-preobrazavanjem-polinoma-q4` (standard): tema: banka *Jednačine preobrazavanjem polinoma*, čitalac *Kvadrat binoma i razlika kvadrata* — _Jednačina se prirodno rešava razlikom kvadrata; u tekstu verovatno stoji 'jako' umesto 'kao'._ 
- `mat-mnogougao-i-vrste-q3` (standard): tema: banka *Mnogougao i vrste mnogouglova*, čitalac *Zbir uglova i broj dijagonala mnogougla* — _Refleksni ugao nekonveksnog četvorougla preko zbira uglova; podjednako moguća tema mat-cetvorougao-i-zbir-uglova._ 
- `mat-mnogougao-i-vrste-q4` (standard): tema: banka *Mnogougao i vrste mnogouglova*, čitalac *Zbir uglova i broj dijagonala mnogougla* — _Petougao rastavljen na zid i krov; ugao pri E je 120 stepeni._ 
- `mat-pravilni-mnogouglovi-q2` (basic): tema: banka *Pravilni mnogouglovi*, čitalac *Zbir uglova i broj dijagonala mnogougla* — _Unutrašnji ugao pravilnog dvanaestougla (n−2)·180/n = 150 stepeni._ 
- `mat-pravilni-mnogouglovi-q3` (standard): tema: banka *Pravilni mnogouglovi*, čitalac *Konstrukcija uglova od 90° i 60° i njihovih delova* — _Normalne, ugao od 60 stepeni i simetrala daju polja od po 30 stepeni; 12 polja. Srodno pravilnim mnogouglovima._ 
- `mat-povrsina-mnogougla-q1` (basic): nivo: banka basic, čitalac standard — _Površina se računa rastavljanjem na paralelogram i trapez poznatih površina._ 
- `mat-primena-podudarnosti-u-dokazima-q1` (basic): tema: banka *Stavovi podudarnosti u dokazima i konstrukcijama*, čitalac *Podudarnost trouglova* — _Prepoznavanje stava SUS; graniči se s primenom podudarnosti u dokazima._ 
- `mat-primena-podudarnosti-u-dokazima-q2` (basic): tema: banka *Stavovi podudarnosti u dokazima i konstrukcijama*, čitalac *Podudarnost trouglova* — _Tri para jednakih stranica i zajednička dijagonala; stav SSS._ 
- `mat-obim-kruga-i-duzina-luka-q3` (standard): tema: banka *Obim kruga i dužina kružnog luka*, čitalac *Centralni i periferijski ugao* — _Periferijski ugao od 35 stepeni određuje lukove; put preko C je 250/360 obala, oko 91,6 m._ 
- `mat-obim-kruga-i-duzina-luka-q4` (standard): tema: banka *Obim kruga i dužina kružnog luka*, čitalac *Centralni i periferijski ugao* — _Periferijski ugao od 40 stepeni određuje lukove; razlika putanja 126 m._ 

</details>
<details><summary>Suštinski nalazi</summary>

- `mat-talesova-teorema-q3` (standard): tema: banka *Talesova teorema*, čitalac *Sličnost trouglova* — _ukrštene letvice između paralelnih; može i Talesovom teoremom._ 
- `mat-slicnost-trouglova-q3` (standard): tema: banka *Sličnost trouglova*, čitalac *Talesova teorema* — _merenje visine iz senke; klasična primena iz života._ 
- `mat-ortogonalna-projekcija-q1` (basic): tema: banka *Ortogonalna projekcija i ugao prave s ravanju*, čitalac *Tačka, prava i ravan u prostoru* — _normala na ravan zaklapa prav ugao; mogla bi biti i pod ortogonalnu projekciju (ugao prave s ravnju)._ 
- `mat-ortogonalna-projekcija-q4` (standard): nivo: banka standard, čitalac basic — _udaljenost tačke od ravni dužinom normale._ 
- `mat-crtanje-odnosa-u-prostoru-q2` (basic): tema: banka *Crtež odnosa u ravni i u prostoru*, čitalac *Ortogonalna projekcija i ugao prave s ravanju*; nivo: banka basic, čitalac standard
- `mat-crtanje-odnosa-u-prostoru-q3` (standard): tema: banka *Crtež odnosa u ravni i u prostoru*, čitalac *Ortogonalna projekcija i ugao prave s ravanju* — _projekcija duži na stranici kocke._ 
- `mat-linearna-jednacina-sa-jednom-nepoznatom-q3` (standard): tema: banka *Linearna jednačina i nejednačina s jednom nepoznatom*, čitalac *Problemi linearnom jednačinom, nejednačinom ili sistemom*
- `mat-prizma-q3` (standard): tema: banka *Prizma: pojam, vrste i elementi*, čitalac *Poliedar*; nivo: banka standard, čitalac basic — _Ojlerova formula se nameće (date su i ivice i temena); i elementi prizme su prirodno rešenje._ 
- `mat-mreza-i-povrsina-prave-prizme-q4` (standard): tema: banka *Mreža i površina prave prizme*, čitalac *Obrasci za površinu i zapreminu tela u situacijama iz života* — _isto bi stalo pod površinu prave prizme (korak kao osnova); kompozitno telo od kutija._ 
- `mat-zapremina-piramide-q4` (standard): tema: banka *Zapremina piramide*, čitalac *Obrasci za površinu i zapreminu tela u situacijama iz života* — _reč 'apotema' ciljani razredi ranije ne znaju._ 
- `mat-linearna-funkcija-q3` (standard): tema: banka *Linearna funkcija y = kx + n*, čitalac *Crtanje i čitanje grafika linearne funkcije* — _produžetak prave do nule._ 
- `mat-linearna-funkcija-q4` (standard): tema: banka *Linearna funkcija y = kx + n*, čitalac *Crtanje i čitanje grafika linearne funkcije* — _traži se produžetak prave kroz date tačke preko nule._ 
- `mat-grafik-linearne-funkcije-q1` (basic): tema: banka *Crtanje i čitanje grafika linearne funkcije*, čitalac *Linearna funkcija y = kx + n* — _presek s apscisom je nula funkcije._ 
- `mat-grafik-linearne-funkcije-q4` (standard): tema: banka *Crtanje i čitanje grafika linearne funkcije*, čitalac *Linearna funkcija y = kx + n* — _izražavanje y i tumačenje znaka._ 
- `mat-sistem-dve-linearne-jednacine-q3` (standard): tema: banka *Sistem dve linearne jednačine s dve nepoznate*, čitalac *Problemi linearnom jednačinom, nejednačinom ili sistemom* — _može se modelovati i kao sistem dve linearne jednačine ili kao presek dva grafika._ 
- `mat-zadaci-linearnom-jednacinom-ili-nejednacinom-q3` (standard): tema: banka *Problemi linearnom jednačinom, nejednačinom ili sistemom*, čitalac *Sistem dve linearne jednačine s dve nepoznate* — _dva uslova i dve nepoznate; može se rešiti i jednom jednačinom._ 
- `mat-valjak-q2` (basic): nivo: banka basic, čitalac standard — _dužina pravougaonika u mreži mora se zaključiti iz obima kruga._ 
- `mat-kupa-q2` (basic): nivo: banka basic, čitalac standard — _izvodnica se traži Pitagorinom teoremom pre površine._ 
- `mat-lopta-i-sfera-q4` (standard): tema: banka *Lopta i sfera*, čitalac *Proporcionalne veličine* — _boja srazmerna površini; može i preko obrasca površine lopte._ 
- `mat-zadaci-sa-telima-q2` (basic): tema: banka *Obrasci za površinu i zapreminu tela u situacijama iz života*, čitalac *Lopta i sfera* — _izbor jedinice uz površinu lopte._ 

</details>

### Šavovi po razredu

Šavovi (tema u banci → tema čitaoca: broj): *Crtanje lenjirom* → *Tačka, linija i duž*: 2; *Sabiranje do 10* → *Zadaci sa sabiranjem*: 2; *Oduzimanje do 10* → *Zadaci sa oduzimanjem*: 2; *Pravilo u nizu* → *Brojanje unapred, unazad i sa preskokom*: 2
Šavovi (tema u banci → tema čitaoca: broj): 
Šavovi (tema u banci → tema čitaoca: broj): 
Šavovi (tema u banci → tema čitaoca: broj): 
Šavovi (tema u banci → tema čitaoca: broj): 
Šavovi (tema u banci → tema čitaoca: broj): *Stubičasti, tačkasti i linijski dijagram* → *Koordinatni sistem*: 2; *Proporcija* → *Direktna proporcionalnost*: 2; *Konstrukcija trougla po zadatim elementima* → *Konstrukcija trougla*: 2; *Konstrukcija paralelograma i trapeza* → *Paralelogram: osobine i uslovi*: 2
Šavovi (tema u banci → tema čitaoca: broj): *Kvadrat racionalnog broja* → *Množenje i deljenje razlomaka*: 2; *Jednačina x² = a i novi brojevi* → *Kvadratni koren*: 2; *Realni brojevi i brojevna prava* → *Kvadratni koren*: 2; *Stepen s prirodnim izložiocem* → *Problem iz života izrazom s realnim brojevima*: 2; *Monomi i polinomi* → *Problem iz života izrazom s realnim brojevima*: 2; *Mnogougao i vrste mnogouglova* → *Zbir uglova i broj dijagonala mnogougla*: 2; *Stavovi podudarnosti u dokazima i konstrukcijama* → *Podudarnost trouglova*: 2; *Obim kruga i dužina kružnog luka* → *Centralni i periferijski ugao*: 2
Šavovi (tema u banci → tema čitaoca: broj): *Crtež odnosa u ravni i u prostoru* → *Ortogonalna projekcija i ugao prave s ravanju*: 2; *Linearna funkcija y = kx + n* → *Crtanje i čitanje grafika linearne funkcije*: 2; *Crtanje i čitanje grafika linearne funkcije* → *Linearna funkcija y = kx + n*: 2

### 8.8 Provera grana 6–8. razreda (1. 12. 2026.)

- G6 i G7 imaju sveže zapise za svaku granu. U G8 su ponovo pregledana tri razloga uz poređenje aktuelnih standardnih zadataka; 23 zapisa i dalje čekaju svež pregled.
- Preformulisani su razlozi za projekciju, površinu mnogougla i poliedar. Sve tri grane ostaju meke: q3 svake teme A može se rešiti bez standardnog nivoa teme B.
- Provera: `python3 -m zg build`, `python3 -m zg all`, svi Node testovi.
