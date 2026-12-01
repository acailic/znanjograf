# Poređenje sa cn-math-taxonomy: šta Znanjografu nedostaje

**Datum:** 2026-11-28, pregled ponovljen 2026-11-29. **Izvor:** javni repozitorijum `xiaoyang111222/cn-math-taxonomy` na komitu `5789080` (29. 11. 2026; poslednje izdanje podataka je i dalje v2026.11.27). Pročitani su README, `docs/questions.md`, `docs/site-features.md`, `docs/edition-mappings.md`, `docs/standards-mapping.md`, CI, `package.json`, poruke komita od 28. do 29. 11. i prijava #77. Podaci nisu preuzimani.

Ovaj dokument beleži samo ideje i zapažanja. Iz tog repozitorijuma se ne prenosi ni tekst, ni podaci, ni kod (AGENTS.md).

## 1. Šta je cn-math-taxonomy danas

- **Obim (README, 29. 11.):** 11 predmeta, 4 234 teme, 6 671 grana i 17 104 zadatka. Prema tabeli u README-u, matematika ima 880 tema za 1–12. razred i 3 667 zadataka.
- **Sajt i licenca:** od 25. 11. 2026. repozitorijum sadrži samo podatke i alat. Sajt (math.pansgo.com: mapa, dijagnostika s demo vezom, profili dece, sveska grešaka, PWA, backend) prešao je u privatni repozitorijum. Licenca je CC BY-NC 4.0, a komercijalna upotreba se plaća.
- **Podaci:** ravni fajlovi `topics.json`, `dependencies.json` i `questions.json`, uz isti sadržaj podeljen po predmetima. Uz njih idu stavke standarda sa ocenom pouzdanosti mapiranja (`exact`/`inferred`) i `data/mappings/`, gde su teme preslikane na udžbenike drugih izdavača.
- **Provere:** `validate.py`; `verify_questions.py`, koji odgovore računa Python izrazom kroz `ast` beli spisak, sa tolerancijom za float; `check_figures.py`; `check_doc_numbers.py`; „drugi prolaz“, odnosno slepo rešavanje. Odgovori slepih rešavača čuvaju se u `data/_second_pass/` kao dokaz.
- **Izdanja:** GitHub Releases. Verzija je datum, a uz nju ide zip paket podataka i opis podataka. README kaže da `main` može biti noviji od poslednjeg izdanja.

**Novo od 28. 11.:**
- **Brojevi u dokumentima:** CI sada pokreće `check_doc_numbers.py`, a provera obuhvata i opis u `package.json`.
- **Prijava #77:** četiri grane imale su isti šablonski razlog i nisu imale nastavnu vezu. Kao posledica, iz nauke je obrisano 35 grana, a 26 početnih tema dobilo je `root_reason`.
- **Zbirne teme:** u tri knjige osnovne škole dodata je po jedna zbirna tema za celu knjigu (4 zadatka, 2 grane).
- **Slike:** matematici osnovne škole dodato je 288 slika, od toga 12 slika u ponudama.
- **Prijave sa sajta:** jedan zadatak je ispravljen posle prijave korisnika sajta.
- **Novi podaci:** preslikavanja za šangajsko izdanje matematike u srednjoj školi (nacrt, 239 tema) i za englesko izdanje u osnovnoj školi.

## 2. Gde je Znanjograf već jači

| Oblast | Znanjograf | cn-math-taxonomy |
|---|---|---|
| Provera odgovora | S-izraz računat u `Fraction`, bez `eval` | Python izraz kroz `ast` beli spisak, float s tolerancijom |
| Slepi prolaz | svaki zadatak 1–8. razreda, s kapijom sumnje (`unique`, `assumptions`, branjive ponude) | samo deo zadataka; srednja škola nema slepi prolaz |
| Grane | protivnički pregled u krugovima, strogi test; svih 374 razloga su različiti | „hard/soft je AI procena, nepregledano“; šablonski razlozi uhvaćeni tek prijavom #77 |
| Teme bez preduslova | `root_reason` je obavezan (V6) | dodaje se ručno, posle prijave |
| Odgovor vidljiv u tekstu | sken 1–8. razreda i čitaoci u ulozi nastavnika (alat je van repozitorijuma, vidi §3, stavka 3) | nema |
| Evidencija | `ledger.json` s hešom: izmena posle prolaza čini zapis zastarelim | statičan `verification_report.json` |
| Pokrivenost programa | kapija V7 u oba smera, `unmapped.json` s razlogom | samo upozorenje (`STRICT_STANDARDS` opcija) |
| Dijagnostika celine | po temi, po tematskoj celini i za ceo razred | dodaju zbirnu temu za celu knjigu |
| Pisma i sajt | latinica i ćirilica; sajt je otvoren (MIT) | sajt zatvoren |
| Licenca podataka | CC BY 4.0, dozvoljena i komercijalna upotreba | CC BY-NC 4.0 |

## 3. Šta nedostaje i vredi uraditi

Stanje „kod nas“ je izmereno 29. 11. 2026. komandama `python3 -m zg status` i `python3 -m zg report` nad komitom `5f22266`. Nekomitovane izmene druge sesije ne ulaze u merenje: to je pregled svih čvrstih grana 5, 7. i 8. razreda, koji trenutno ostavlja 8 grana zastarelim.

**Zatvoreno od 28. 11.:**
- **Sadržaj 5–8. razreda:** sva tri prolaza (`verify`, `blind-solve`, `edges`) su zelena za 1–8. razred, nijedan zapis nije zastareo, a 8. razred ima 92 zadatka. Zatvorili su ga komiti `816d232`, `2f4c6a1`, `154956a` i `9b2f97c`.

| # | Nedostatak | Kod cn | Kod nas | Prioritet | Plan |
|---|---|---|---|---|---|
| 1 | **Slepi klasifikator i test ponuda: prolazi nisu sprovedeni.** Komande postoje od 29. 11. (`zg classify`, `zg cueing`, komiti `b5b6daa` i `23cdf41`; uputstva u `docs/briefs/`), ali u svih 8 razreda i dalje imaju `never_run`, i to su jedine kapije koje fale | dnevnik izmena ometača | spec §9.6–9.7 ih propisuje; nisu urađeni | P0 | [kapije](../plans/2026-11-28-review-gates.md), zadaci 4–5; [sadržaj](../plans/2026-11-28-content-5-8-and-2027.md), zadatak 1 |
| 2 | **Brojevi u dokumentima kucani ručno.** U `HEAD` se slažu s podacima (`docs/program.md:103`: 233 teme, 932 zadatka; `docs/poznata-ogranicenja.md:5`: 374 grane), ali nekomitovani pregled grana već menja 374 u 373 | `check_doc_numbers.py`, od 29. 11. u CI | proverava se samo tabela u README-u | P0 | [brojevi](../plans/2026-11-28-doc-counts.md) |
| 3 | **Postupak pregleda je u repozitorijumu od 30. 11.** Šest uputstava u `docs/briefs/` (rešavač, čitalac, pregled grana, klasifikator, test ponuda, sken) i komande `blind sheet --stale/--slices`, `blind diff --accept`, `edges packet`, `classify`, `cueing`, `scan` zamenjuju skripte iz `_work/blind/` (komiti `b5b6daa`, `23cdf41`, `b5fe86d`, `488c166`, `9ad8aa7`, `8131a64`). Jednokratne skripte i odluke iz `_work/blind/` ostaju van repozitorijuma kao istorija, ne kao postupak | `scripts/second_pass.py`, odgovori u `data/_second_pass/` | zatvoreno za postupak; odgovori pregledača kao dokaz čekaju odluku (§5.3) | — | [kapije](../plans/2026-11-28-review-gates.md), zadaci 1–3 i 6 urađeni |
| 4 | **Izdanja programa 2027/28. za 1. i 5. razred** (spec §3, faze 1, 3 i 4). Ti programi važe od septembra 2027. | usklađivanje s revizijom standarda 2025 | nije upisano | P1 | [sadržaj](../plans/2026-11-28-content-5-8-and-2027.md), deo B |
| 5 | **Verzionisano izdanje podataka:** zip s oba pisma i opisom podataka, verzija je datum | Releases `v2026.11.27`, zip, opis | nema taga ni izdanja (spec faza 8) | P1 | [izdanje](../plans/2026-11-28-data-release.md) |
| 6 | **Nastavnički pregled:** nema lista za štampu ni komande za upis pregleda. Provera i prikaz za `review/teachers.json` postoje, ali fajl ne postoji | nema ni oni | spec §7, §9.9, §12.1 | P1 | [pregled](../plans/2026-11-28-teacher-review.md) |
| 7 | **Prijava greške iz dijagnostike.** Kod nas mapa ima vezu „prijavi“ s id-om teme (`site/js/pages/map.js:224`), a zadatak u dijagnostici i u rezultatu nema nijednu | ispravka zadatka po prijavi sa sajta (`a996e1a`) | učenik ili roditelj koji vidi grešku nema kuda da je pošalje | P2 | jedan komit: veza na `pogresan-zadatak.yml` s id-om zadatka u naslovu |
| 8 | **Preslikavanje na udžbenike izdavača.** Tema ostaje jedna, a preslikavanje kaže gde je u udžbeniku izdavača X | `data/mappings/` (nova: šangajsko izdanje srednje škole, englesko izdanje) | teme su vezane za program, ne za udžbenik | P2 | posle odluke (§5) |
| 9 | **Sajt, rezultat:** put popravke kao graf s označenim rupama; slika za deljenje; izbor dubine okoline na mapi (1, 2, 3 nivoa ili svi preci); demo veza „probaj odmah“ | sve postoji | put je lista, deljenje je veza | P2 | posle odluke (§5) |
| 10 | **README:** snimci ekrana i demo veza; `README.en.md` (spec §4 ga navodi) | snimci, demo veza | nema | P2 | posle sadržaja |
| 11 | **Zajednica:** `CODE_OF_CONDUCT.md`, šablon za PR, `ISSUE_TEMPLATE/config.yml` | sve postoji | samo 4 šablona za prijave | P3 | sitno, jedan komit |
| 12 | **Tabela u README-u:** broj čvrstih i mekih grana po razredu (zbir postoji u `zg report`: 39 čvrstih, 335 mekih) | čvrste i meke po nivou | samo ukupan broj grana | P3 | [brojevi](../plans/2026-11-28-doc-counts.md), zadatak 3 |

## 4. Kod cn postoji, a Znanjograf to namerno nema (spec §15)

| Stavka | Preporuka |
|---|---|
| Drugi predmeti, srednja škola | Ostaje van obima. `--subject` već postoji, pa put ostaje otvoren. |
| Napredni nivo (`advanced`, `challenge`) | Ostaje van obima: dijagnostika traži osnovni i standardni nivo. |
| Kratak tekstualni odgovor i samoprocena (`short`, `self`) | Ostaje van obima: mašinska provera svakog odgovora je prednost. |
| Profili dece, sveska grešaka, PWA, backend, nalozi | Ostaje van obima: odgovori ne napuštaju pregledač. |
| Ravan izvoz u jednom fajlu | `_site/podaci/index.lat.json` to već daje; izdanje (plan 5) ga pakuje. |
| Zbirna tema za celu knjigu | Ne raditi. Dijagnostika celine i celog razreda daje isto bez veštačke teme, koja bi kvarila graf. |
| **4–5 zadataka po temi (kod nas tačno 4)** | **Razmotriti.** Sa 4 zadatka ponovni test brzo vraća iste zadatke. Peti i šesti zadatak dodati posle stavke 1. |
| **Višestruki numerički odgovor (`unordered`)** | U 8. razredu se pita jedna nepoznata (npr. „koliko je $x$“). Polje dodati tek ako slepi prolaz pokaže potrebu. |
| **Slike u ponudama i slike tela** | Zadaci 8. razreda o telima pisani su tekstom. Slike tela i slike u ponudama su posebna odluka. |

Ranija napomena da se `points_to` ne koristi više ne važi: `site/js/pages/diagnose.js` sada prikazuje vezu ka temi na koju pogrešna ponuda ukazuje. Preporuke i redosled rada posle osvežavanja stanja zapisani su u [planu pregleda i preporuka](../plans/2026-12-01-product-review.md).

## 5. Odluke koje čekaju vlasnika

1. **Udžbenici (#8):** kojih izdavača (Klett, Novi Logos, Zavod za udžbenike, BIGZ, Eduka, Gerundijum…) i šta se upisuje. Predlog: samo naziv poglavlja i strana, kao činjenica s uputom na izdanje, bez ikakvog teksta iz udžbenika.
2. **Slika za deljenje (#9):** sa QR kodom ili bez njega. QR traži sopstveni koder (nijedan CDN, samo standardna biblioteka), a bez QR-a slika nosi samo adresu sajta.
3. **Odgovori pregledača kao dokaz (#3):** da li se čuvaju u repozitorijumu (`evidence/`). Kod cn su javni, ali uvećavaju repozitorijum.
4. **Sken „odgovor u tekstu“ kao kapija (#3):** da li postaje šesta kapija u `ledger.GATES` (`scan`, ocena čitaoca po zadatku). Predlog: da. Bez toga izmena zadatka posle skena ne ostavlja trag u `zg status`. Traži dopunu spec-a §9.

## 6. Redosled

1. [Brojevi u dokumentima](../plans/2026-11-28-doc-counts.md): mali posao, a nekomitovane izmene grana već kvare dva dokumenta.
2. [Izdanje podataka](../plans/2026-11-28-data-release.md): pomereno napred. Sve kapije koje postoje su zelene za 1–8. razred, a `PODACI.md` pošteno kaže šta nije urađeno.
3. [Postupak i kapije pregleda](../plans/2026-11-28-review-gates.md): alat i uputstva su u repozitorijumu od 30. 11. (zadaci 1–6); ostaju sami prolazi klasifikatora i testa ponuda za 1–8. razred i zadatak 7 posle odluke vlasnika.
4. [Klasifikator i test ponuda za 1–8. razred, izdanja 2027/28](../plans/2026-11-28-content-5-8-and-2027.md).
5. [Nastavnički pregled](../plans/2026-11-28-teacher-review.md).
6. Stavka 7 (prijava iz dijagnostike) u bilo kom trenutku; stavke 8–11 posle odluka iz §5.

## 7. Osveženje izvora i vidljive funkcije (1. 12. 2026.)

Prethodni presek iz §1–3 više nije aktuelna osnova za poređenje. Osvežen je prema javnom zvaničnom repozitorijumu autora i njegovom arhiviranom opisu sajta. Pregledani su README, `docs/site-features.md`, izvor HTML-a za `/explore/` i `/children/`, kao i aktuelni `CHANGELOG.md`. Direktno otvaranje stranica sajta kroz alat za pretraživanje nije uspelo; zato se stavke ispod oslanjaju na zvanični opis i objavljeni izvor stranica, a ne na interaktivni test uživo. Sajt i dalje javno navodi [math.pansgo.com](https://math.pansgo.com/) kao adresu za probu. Zvanični README sada navodi 11 predmeta, 4 234 teme, 6 671 granu i 17 104 zadatka; to su brojevi repozitorijuma, ne garantovani trenutni brojevi svake zasebno izgrađene stranice. [README](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/main/README.md) · [opis sajta](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/main/docs/site-features.md) · [promene podataka](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/main/CHANGELOG.md)

**Potvrđene funkcije sajta prema zvaničnom opisu/izvoru:**

- Naslovna strana prikazuje postupak u tri koraka, brojače koji se računaju iz podataka, ulaze po predmetu i razredu, i prečice za dijagnostiku i graf. Navigacija i boje su zajedničke; tema prati tamni režim sistema.
- Graf znanja ima pretragu, filtre po predmetu, uzrastu/razredu i oblasti, pregled po knjizi i poglavlju, lokalni graf oko izabrane teme, izbor dubine preduslova, razliku između čvrstih i mekih grana, i bočni detalj sa kriterijumima, programskim referencama, uzorkom pitanja i dolaznim/odlaznim vezama.
- Dijagnostika može da krene od teme, poglavlja ili celog razreda/knjige; napredak se čuva lokalno i sesija može da se nastavi. Rezultat grupiše uzroke i put učenja, može da se odštampa ili izveze kao JSON, a put prikazuje i kao graf.
- Rezultat se može sačuvati kao deljiva slika sa QR kodom; njen sažetak izostavlja ime deteta.
- Postoje zasebne strane za profile dece i svesku pogrešnih odgovora. Strana profila podržava lokalni izvoz i uvoz rezervne kopije za više profila i evidencija dijagnostike.
- Sajt je PWA: manifest, ikone i servisni radnik; stranice i zavisnosti se distribuiraju bez CDN-a. Objavljeni HTML za graf i profile potvrđuje zasebne rute, navigaciju i uvoz/izvoz profila. [HTML grafa](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/main/explore/index.html) · [HTML profila](https://github.com/xiaoyang111222/cn-math-taxonomy/blob/main/children/index.html)

Ovo je inventar za poređenje, ne predlog da se svaka funkcija prenese. Više predmeta, profili dece i sinhronizacija/backend ostaju van sadašnjeg obima Znanjografa; odluke o privatnosti i jednoj matematici iz projektne specifikacije imaju prednost nad sličnošću sa drugim sajtom.

**Plan za osvežavanje matrice nedostataka:**

1. Za svaku stavku iz §3 ponovo utvrditi stanje iz trenutnog repozitorijuma i njegovih planova; prethodni brojevi komita, kapija i „zatvoreno“ oznake iz 29. 11. ne predstavljaju današnji status.
2. Razdvojiti stvarne razlike u funkcijama od namernih granica obima iz §4 (posebno nalozi, više predmeta i backend).
3. Zatvorenu stavku ukloniti iz otvorenog plana uz link ka komitu ili datoteci koja dokazuje završetak; otvorenu stavku vezati za konkretan postojeći plan ili dopisati novi plan sa redosledom, izlaznim artefaktom i kapijama.
4. Prioritete dodeliti po vrednosti za Znanjograf i uslovima projekta; ne koristiti broj funkcija sa inspiracionog sajta kao merilo uspeha.

Sva poređenja iznad služe samo za funkcionalnu analizu. Ne preuzima se tuđi kod, tekst, graf znanja, pitanja, slike ni drugi podaci.

## 8. Aktuelna razlika i plan rada (1. 12. 2026.)

Ovaj odeljak zamenjuje staro stanje „kod nas“ iz §3. Stanje Znanjografa provereno je nad trenutnim `HEAD` komandama `python3 -m zg status`, `python3 -m zg report` i pregledom postojećih planova. Funkcionalnosti inspiracionog sajta navedene su u §7 prema zvaničnom repozitorijumu i objavljenom HTML-u; direktni interaktivni pregled uživo nije bio dostupan.

### Šta je već urađeno, a stara tabela je pogrešno označila

- **Sveska grešaka, lokalni plan i prenos podataka:** postoje u sajtu; izvoz/uvoz rezervne kopije spaja napredak u ovom pregledaču. Nema višestrukih profila ni sinhronizacije između uređaja, što ostaje namerna granica privatnosti.
- **Nastavnički pregled:** postoje list za štampu i `zg review add`; nedostaje stvarni pregled nastavnika i zapisi u `data/review/teachers.json`, ne softver za evidenciju.
- **Prijavljivanje:** sa stranice teme postoje GitHub obrasci, a README ih povezuje. Nedostaje direktna prijava iz samog pitanja u toku dijagnostike ili na rezultatu.
- **Dijagnostika i mapa:** već podržavaju temu, celinu i razred; rezultat ima deljivu vezu sa sesijom. Inspiracioni sajt dodatno nudi graf puta popravke i sliku rezultata sa QR kodom; ta dva oblika deljenja ovde ne postoje.

### Otvoreno stanje kapija

| Oblast | Stanje u `zg status` | Sledeći korak |
|---|---|---|
| Odgovori i slepi rešavač | 75 zapisa `verify` i 75 `blind-solve` zastarelo; sve ostalo je tekuće | Posle svakog popravljenog pitanja prvo ponoviti računsku proveru, zatim slepo rešavanje tog pitanja; ne upisivati prolaz za neproverene odgovore. |
| Klasifikacija zadatka | 241 etiketa zastarela u svih osam razreda | Proći `classify` po razredu, popraviti stvarno pogrešne etikete i upisati samo završen razred. |
| Pogađanje ponuda | 747 zapisa zastarelo ili bez prolaza; G2–G6 i G8 nemaju svež prolaz | Sprovesti zaseban `cueing` prolaz po razredu, proveriti obrazac pogađanja i promeniti ponude kad test pokaže prepoznatljiv obrazac. |
| Preduslovi | 23 zastarela zapisa u G8; G1–G7 su tekući | Završiti `edges packet --stale` za G8 prema `docs/briefs/edge-review.md`; svaki zapis dobija nezavisan razlog i prolaz tek posle provere standardnih zadataka. |

Zbirni brojevi su presek evidencije na datum iznad i mogu se promeniti posle sledeće izmene banke. Tačan spisak uvek dolazi iz `python3 -m zg status`.

### Prioritetni plan

Redosled prati uslove kvaliteta ovog projekta, ne broj funkcija na drugom sajtu.

| Prioritet | Šta nedostaje | Konkretan izlaz i završni uslov | Postojeći plan |
|---|---|---|---|
| P0 | Sveže kapije nad zadacima i granama | Za svaki razred nema `stale` ni `never_run` u `verify`, `blind-solve`, `classify`, `cueing` i `edges`; zatim `python3 -m zg all` prolazi. | [Pregledi 1–8](../plans/2026-11-28-content-5-8-and-2027.md), [uputstvo za kapije](../plans/2026-11-28-review-gates.md), [G8 grane](../plans/2026-11-30-labels-and-offers.md) |
| P1 | Programi 2027/28. za prvi i peti razred | Upisani izvori, parafrazirani ishodi s kodom i stranom, preslikane teme, obrazloženi nepokriveni ishodi; provera čitaoca za svaki ishod. | [Izdanje 2027/28](../plans/2026-11-28-content-5-8-and-2027.md), deo B |
| P1 | Verzija podataka koja može da se preuzme i citira | Napravljen deterministički ZIP s oba pisma, licencom i `PODACI.md`; GitHub Release se objavljuje tek kad su kapije tekuće. | [Izdanje podataka](../plans/2026-11-28-data-release.md) |
| P1 | Nezavisan stručni pregled | Nastavnik pregleda teme i pitanja, a uz pristanak se beleži ime ili inicijali i datum. Do tada dokumentacija jasno kaže da nastavnički pregled nije sproveden. | [Nastavnički pregled](../plans/2026-11-28-teacher-review.md) |
| P2 | Povratna informacija za konkretan zadatak | Dugme na pitanju i rezultatu otvara obrazac greške s id-jem pitanja i kontekstom razreda; potvrditi da obrasci ne otkrivaju detetov odgovor ili podatke. | Dopisati u plan pregleda kapija posle P0. |
| P2 | Vizuelno deljenje nalaza | Graf putanje od rupe do izabrane teme i slika rezultata koja ne sadrži ime; deljiva veza sesije već postoji. QR kod je izbor implementacije, ne preduslov. | Dopisati zaseban plan sajta posle P0. |
| P2 | Preslikavanje na izdanja udžbenika | Odluka o izdavačima i poljima (predlog: naziv poglavlja i strana uz bibliografski podatak), zatim odvojeni podaci bez prepisivanja teksta udžbenika. | Čeka odluku vlasnika iz §5. |
| P3 | Javniji ulaz u projekat | README snimci ekrana i probna veza; zatim pregled potrebe za `CODE_OF_CONDUCT.md`, PR šablonom i prilagođenom stranom za prijave. | Dopisati u plan objave posle P1. |

### Namerno van plana

Ne dodavati više školskih predmeta, srednju školu, izazovne zadatke, profile dece, naloge, backend ni sinhronizaciju u oblaku. To su razlike prema cn-math-taxonomy, ali su u suprotnosti s ograničenim obimom i pravilom da odgovori učenika ostaju u njegovom pregledaču. PWA takođe nije cilj dok ne postoji potreba koja opravdava servisnog radnika i dodatno održavanje. Za dodatna pitanja po temi prvo proveriti postojeću odluku o četiri zadatka i potencijalni peti/šesti zadatak u §4.
