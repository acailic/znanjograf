# Znanjograf — specifikacija dizajna

**Datum:** 2026-11-26 · **Status:** dizajn odobren u razgovoru; ovo je upisani oblik · **Licenca:** kod MIT, podaci CC BY 4.0

## 1. Svrha i merilo uspeha

Znanjograf je otvoreni skup podataka i statičan sajt koji za matematiku osnovne škole u Republici Srbiji (1–8. razred) daje tri stvari:

1. **graf znanja** — teme i veze prethodnih uslova („ovo treba da znaš pre onoga“);
2. **banku proverenih zadataka** po temama;
3. **dijagnostiku** — od izabrane teme odlazi unazad dok ne nađe najverovatnije mesto gde je znanje puklo, pa ispiše put popravke po razredima.

**Merilo uspeha.** Roditelj ili nastavnik za deset minuta sazna u kom razredu dete ima rupu. Programer preuzme podatke u JSON-u na ćirilici i latinici. Svaki broj u README-u generiše alat; nijedan se ne kuca ručno.

**Podstrek.** Zamišljeno po uzoru na `xiaoyang111222/cn-math-taxonomy` (CC BY-NC 4.0, zatvoren sajt). Znanjograf je nezavisna implementacija: ne kopira njegove podatke, kod ni tekst. README navodi zahvalnicu za ideju, bez tvrdnje o bilo kakvoj povezanosti.

## 2. Fiksne odluke

| Tema | Odluka |
|---|---|
| Licenca | kod MIT; podaci (`data/`) CC BY 4.0 |
| Obim prve isporuke | matematika, 1–8. razred osnovne škole |
| Pisma | latinica je izvor istine; ćirilica se generiše. Oba su prvorazredna na sajtu, s prekidačem |
| Sajt | statičan, GitHub Pages, bez frejmvorka; izgradnja samo Python alatom |
| Privatnost | bez naloga, bez kolačića, bez profila, bez backenda na sajtu; agregatno brojanje poseta skriptom koja se servira sa samog sajta (GoatCounter, ISC) i koja se ne učitava kad pregledač traži da ga se ne prati; tačnost odgovora deteta ne napušta pregledač |
| Zavisnosti | Python standardna biblioteka; Node ugrađen test runner; KaTeX serviran lokalno; nijedan CDN |
| Imenovanje | identifikatori (fajlovi, ključeve, komande, kod) na engleskom; sav sadržaj i UI na srpskom |
| Repo | `ZCodeProject/znanjograf`; javni `acailic/znanjograf` kad temelji prođu |
| Tema | samo svetli „atlas" režim: papir, mastilo i jedan plavi akcenat; bez tamnog režima |

Usklađeno 2026-12-07: tamni režim, koji je sajt imao ranije (dnevnik od 1. decembra tada kaže „tamna tema ostaje“), uklonila je prepravka sajta u „atlas“ (komit `f43b581`); sajt je od tada samo svetli, kao što kaže red „Tema“ iznad.

## 3. Utvrđene činjenice o nastavnom programu

Izvor: `ZCodeProject/research/sr-math-curriculum/` (izveštaji agenata koji su čitali primarne PDF-ove i HTML tekstove, 2026-11-26).

1. **U školskoj 2026/27. svih osam razreda radi po programima donetim 2017–2019. s kasnijim dopunama.** Prosvetni glasnik 1/2026 od 26.2.2026 (tačke 5, 6 i 7: novi programi za 1. i 5. razred, novi plan za 7–8) primenjuje se od školske 2027/2028. po svom članu 2. Reč „pilot“ ne postoji ni u jednom od tih akata.
2. **Programi su zasebni pravilnici po razredu, a plan (fond časova) je pravilnik po ciklusu.** Prvi ciklus obuhvata 1–4. razred.
3. **Formati se razlikuju po generaciji programa.** Program za 1. razred (2017) ima „ISHODI — po završetku razreda učenik će biti u stanju da…“ kao nebrojanu listu, zatim oblasti, teme i sadržaje, ključne pojmove i uputstvo s predloženim fondom časova po temama. Program za 5. razred (2018) ima pet tema s fondom časova i 39 nerazvrstanih ishoda. Program za 7. razred (2019) ide tabelom „predmetni ishodi za kraj šestog razreda | oblasti i/ili teme | predmetni sadržaji“.
4. **Novi format** (od 2027/28, za 1. i 5. razred) donosi kodirane ishode po nivoima (`МАТ.А.ОО.О.1.1.`, tj. основни / средњи / напредни) u tri oblasti: brojevi i algebra, geometrija i merenje, obrada podataka i slučajnost.
5. **Službeni tekstovi su čitljivi:** API Pravno-informacionog sistema (`slgl.pravno-informacioni-sistem.rs/api/Prins/viewDoc?actId=…`), preuzimanja ZUOV-a (`zuov.gov.rs`) i ogledalo Paragrafa (`demo.paragraf.rs`).
6. **Tekstovi ishoda se čuvaju kao parafraza.** Sajt ZUOV-a, s koga se preuzimaju tekstovi pravilnika, objavljuje sadržaj pod Creative Commons Autorstvo-Nekomercijalno-Bez prerada 3.0 Srbija (CC BY-NC-ND 3.0 RS; https://zuov.gov.rs/uslovi-koriscenja-licenca/), a nije potvrđeno da Zakon o autorskom i srodnim pravima izuzima same akte. Zato `data/` sadrži parafrazu svakog ishoda (isto značenje, sopstvene reči) uz pokazivač na akt i štampanu stranu; bukvalan tekst ne ulazi u repozitorijum, a PDF-ovi se ne distribuiraju. `sources.json` beleži odluku i dokaz. Drugi agent poredi svaku parafrazu s izvornikom po značenju.

**Posledice za dizajn.** Prvih osam izdanja gradi se po važećim programima. Fond časova matematike: 1–4. razred 5 nedeljno / 180 godišnje; 5. i 6. 4 / 144; 7. 4 / 144; 8. 4 / 136 (isti i u novim planovima od 2027/28). Za 1. i 5. razred beleži se i izdanje 2027/28 (ishodi i teme), a teme se mapiraju na oba, da skup ne zastari za godinu dana. Usklađeno 2026-12-17: teme razreda 2–4. i 6–8. navode i ishode kraja ciklusa iz ta dva izdanja, jer programi po razredima za njih nisu objavljeni (vidi `docs/program.md`, §2). Tri oblasti novog formata jesu zajednička podela za sve razrede.

## 4. Raspored repozitorijuma

```
README.md  README.cir.md (generisan)  CHANGELOG.md  CONTRIBUTING.md  AGENTS.md
LICENSE (MIT)  LICENSE-DATA (CC BY 4.0)
docs/
  autorski-vodic.md        kako se pišu teme, grane i zadaci
  format-podataka.md       referenca šeme
  program.md               poreklo programa, izdanja, pokrivenost
  dijagnostika.md          algoritam i pravila presude
  poznata-ogranicenja.md   šta nije provereno i zašto
  superpowers/specs|plans/ procesni dokumenti
data/
  math/meta.json           predmet: oznaka, razredi, oblasti
  math/g1 … g8/            topics.json  edges.json  questions.json
  curriculum/sources.json  akti, brojevi glasnika, URL, pravilo teksta, dokaz
  curriculum/math/gN-YYYY.json   ishodi i teme po izdanju
  curriculum/unmapped.json ishodi bez teme, s razlogom
  registry.json            svaki id teme ikad objavljen (samo se dodaje)
  aliases.json             stari id → današnji id
  review/teachers.json     ljudski pregledi po temi
  lint/notation.json  lint/digraphs.json
zg/                        Python paket (§7)
site/                      izvor sajta (§12)
tests/                     Python i Node testovi, fixtures/
.github/workflows/ci.yml   ISSUE_TEMPLATE/
```

Usklađeno 2026-12-07: `README.en.md` je skinut sa ovog spiska — engleski README ne postoji i nije bio planiran; jedini README je `README.md`, uz generisani `README.cir.md`.

Izgrađeni sajt ide u `_site/` (ne verzionira se). Istražni izvodi i PDF-ovi ostaju van repozitorijuma.

## 5. Šema podataka

### 5.1 Tema (`topics.json`)

```json
{
  "id": "mat-sabiranje-do-20",
  "grade": 1,
  "area": "numbers",
  "unit": "Brojevi",
  "kind": "procedure",
  "name": "Sabiranje do 20",
  "summary": "…",
  "mastery": ["…", "…"],
  "curriculum": [
    {"edition": "g1-2026", "outcome": "g1-2026-012", "match": "exact"}
  ]
}
```

- `id` je nepromenljiv slug `^mat-[a-z0-9]+(-[a-z0-9]+)*$`, do 48 znakova, bez razreda u imenu. Premestanje teme u drugi razred ne menja id.
- `area` ∈ `numbers` (brojevi i algebra), `geometry` (geometrija i merenje), `data` (obrada podataka i slučajnost).
- `unit` je tema programa onako kako se zove u važećem izdanju.
- `kind` ∈ `concept`, `procedure`, `problem`, `reasoning`.
- `mastery` ima 2–3 uočljiva kriterijuma („Učenik može da…“).
- `curriculum` navodi bar jedan ishod; `match` ∈ `exact`, `partial`.
- `root_reason` (tekst) postoji samo ako tema nema nijednu granu.
- Redosled tema u fajlu je redosled iz programa; motor ga koristi kao redosled učenja unutar razreda.

**Pravilo zrnatosti.** Jedna tema je najmanje znanje koje dete može samo da savlada ili samo da promaši, veličine jezgra jednog časa. Novi postupak (prelaz preko desetice, pisano deljenje) je nova tema. Proširenje istog postupka na veće brojeve je nova tema samo ako program za njega ima poseban ishod; inače su veći brojevi nivoi zadataka.

### 5.2 Grana (`edges.json`, po razredu zavisne teme)

```json
{"topic": "mat-…", "requires": "mat-…", "strength": "hard", "reason": "…"}
```

`hard` znači da se bez prethodne teme ne može uraditi nijedan zadatak ove teme; `soft` da pomaže, a nije uslov. Važi `razred(requires) ≤ razred(topic)`. Alat odbacuje suvišne grane (čvrstu ako postoji drugi put od isključivo čvrstih grana; meku ako postoji bilo koji drugi put), pa se graf ne skraćuje ručno.

### 5.3 Ishod (`curriculum/math/gN-YYYY.json`)

```json
{
  "edition": "g1-2027",
  "grade": 1,
  "applies_from": "2027/28",
  "themes": [{"name": "…", "area": "numbers", "hours": 27, "content": ["…"], "page": 14}],
  "outcomes": [
    {"id": "g1-2027-012", "text": "…", "page": 15, "code": "МАТ.А.ОО.О.1.1", "level": "basic", "area": "numbers", "unit": "…"}
  ]
}
```

- Izdanje `gN-YYYY` znači „program koji važi u školskoj YYYY/(YYYY+1)“. `gN-2026` važi sada; `g1-2027` i `g5-2027` važe od 2027/28.
- `code`, `level`, `area`, `unit` su opcioni tamo gde dokument ih nema. `level` ∈ `basic`, `medium`, `advanced`.
- `page` je štampana stranica u izvoru.

### 5.4 Zadatak (`questions.json`)

```json
{
  "id": "mat-sabiranje-do-20-q1",
  "topic": "mat-sabiranje-do-20",
  "level": "standard",
  "type": "numeric",
  "prompt": "Mila ima $8$ kuvanica i kupi još $7$. Koliko kuvanica sada ima?",
  "answer": "15",
  "check": "(+ 8 7)",
  "explanation": "…"
}
```

- `id` je `<id teme>-q<n>`, uzastopno od 1.
- `level` ∈ `basic` (direktna primena), `standard`. Prvi standardni zadatak je direktan; drugi je višekorak ili prenos.
- `type` ∈ `numeric` (upis broja), `choice` (jedan tačan od 3–4).
- Za `choice`: `"choices": [{"id": "a", "text": "…"}, …]`, `answer` je id tačne ponude (ne uvek isti), a opciono `"points_to": {"b": "mat-…"}` za svaku pogrešnu ponudu koja ukazuje na nedostajućeg čvrstog pretka.
- Za `numeric`: `answer` je kanonski broj (tačka kao decimalni separator u podatku, razlomak `3/4`, mešovit `2 3/4`, predznak `-`); `"round_to": 2` je obavezno kad je tačan odgovor iracionalan.
- `figure` je opciona deklarativna slika (§12.3).
- `explanation` je uvek prisutno, jednostavnim jezikom razreda, i pokazuje se tek kad se tema završi.

**Banka.** Svaka tema ima najmanje 2 osnovna i 2 standardna zadatka. Procena za osam razreda: oko 480 tema, 1.000 grana, 1.900 zadataka.

### 5.5 Ostalo

- `aliases.json`: `{"stari-id": ["današnji-id", …]}`; bez lanaca.
- `review/teachers.json`: `{"mat-…": {"name": "…", "role": "…", "date": "YYYY-MM-DD", "note": "…"}}`.
- `lint/notation.json`: pravilo notacije po razredu; svako pravilo navodi ishod koji notaciju uvodi.
- `lint/digraphs.json`: klasifikacija svake reči s `lj`, `nj` ili `dž` (digraf ili granica morfeme).

## 6. Konvencije teksta

### 6.1 Matematika

- Formula ide u `$…$` kao LaTeX podskup koji KaTeX 0.19.1 podržava. Decimalni zarez u formuli piše se `{,}`. Množenje je `\cdot`, deljenje `:`, procenat `15\,\%`.
- `\text{…}` je dozvoljen samo za jedinice. Varijable su latinična kurzivna slova u oba pisma.
- CI parsira svaku formulu kopijom KaTeX-a iz repozitorijuma; pokvarena formula ruši build. U pregledaču greška pada na sirov LaTeX, nikad na prazno.

### 6.2 Brojevi i jedinice u tekstu

Decimalni zarez. Razmak kao separator hiljada (`1 000 000`). Razmak ispred `%` (`15 %`). Jedinice latiničkim slovima u oba pisma (`5 cm`, `3 kg`, `60 km/h`). Novac rečima (`150 dinara`).

### 6.3 Ćirilica

- Transliteracija je deterministička i povratna (latinica → ćirilica → latinica daje izvornik).
- Zaštićeni segmenti koje transliteracija ne dira: `$…$`, oznake jedinica, URL-ovi, kod, HTML oznake.
- Reč s `lj`, `nj` ili `dž` koja nije u `lint/digraphs.json` blokira validaciju dok se ne klasifikuje.
- Zabranjena je reč bez dijakritika koja odgovara reči s dijakritikom iz korpusa (`mnozenje` uz postojeće `množenje`).
- Zlatni korpus od najmanje 300 proverenih parova rečenica je test transliteracije.
- Pretraga na sajtu radi preko ključa bez dijakritika i pisma.
- Sve niske interfejsa, naslovi, opisi slika i README na ćirilici nastaju istom transliteracijom.

### 6.4 Jezik zadataka

Kratke rečenice. Naredbe u drugom licu jednine („Izračunaj.“, „Zaokruži.“). Bez termina iz viših razreda. Dužina teksta zadatka je najviše 200 znakova u 1–2. razredu, 300 u 3–4. i 400 u 5–8.

## 7. Alat `zg`

`python3 -m zg <komanda>` iz korena repozitorijuma. Samo standardna biblioteka.

| Modul | Odgovornost |
|---|---|
| `__main__.py` | argumenti i komande |
| `paths.py` | koren, putanje razreda, izvor i izlaz sajta |
| `jsonio.py` | učitavanje s odbijanjem duplikiranih ključeva, kanonski upis, `sha256` |
| `corpus.py` | učitavanje predmeta: `resolve(id)`, `ancestors(id)`, `descendants(id)`, `topo_rank()`, `bank(topic)` |
| `checks/schema.py` | polja po vrsti zapisa; nepoznato polje je greška |
| `checks/graph.py` | ciklusi, koreni, monotonost razreda, suvišne grane, izolovane teme |
| `checks/coverage.py` | tema ↔ ishod u oba smera |
| `checks/bank.py` | pravila banke, ponude, `points_to` |
| `checks/figure.py` | šema slike i geometrijska doslednost |
| `dsl.py` | parser izraza provere (§8) |
| `mathcheck.py` | tačno računanje i poređenje odgovora |
| `translit/protect.py`, `translit/rules.py` | zaštićeni segmenti; `to_cyrillic`, `to_latin`, `fold`, `collation_key` |
| `lint/notation.py`, `lint/text.py` | notacija po razredu; pravopis, dijakritike, dužina |
| `blind.py` | `make_sheet`, `diff` |
| `ledger.py` | heš sadržaja, prolaz kroz kapiju, zastarelost |
| `build.py` | izlaz sajta u oba pisma; `check_site` |
| `report.py` | statistika, blok za README, `status` |
| `review.py` | list za štampu po razredu; unos ljudskog pregleda |

Komande: `validate`, `verify`, `lint`, `blind sheet|diff`, `ledger`, `build [--check]`, `serve`, `report [--check]`, `review sheet|apply`, `status`, `all`. `all` pokreće sve kapije i jedina je komanda koju pokreće CI. Svaka komanda završava s kodom 1 i porukom `putanja: šta: zašto` za svaku grešku. Ni u jednom modulu nema `eval`.

## 8. Provera odgovora

`check` je S-izraz koji `dsl.py` parsira rekurzivnim spuštanjem s ograničenjem dubine i veličine, a `mathcheck.py` računa u `fractions.Fraction`.

- Atom: ceo broj (`-3`), decimalni zapis u izrazu tačan kao razlomak (`2.5`), `pi`.
- Operatori: `+ - * /` (n-arni), `pow`, `sqrt`, `abs`, `min`, `max`, `floor`, `ceil`, `round`, `mean`, `median`, `mode`, `gcd`, `lcm`, `mod`, `percent` (`(percent 15 200)` = 15 % od 200).
- `sqrt` nad iracionalnim rezultatom vraća broj s 50 cifara; odgovor se poredi zaokružen na `round_to`.

`verify` traži da izračunata vrednost bude jednaka `answer`. Za `choice` tekst tačne ponude daje istu vrednost, a tekst svake pogrešne ponude različitu. Autor piše i `answer` i `check`, pa grešna zamisao prolazi `verify`; zato slepi prolaz (§9) donosi svoj račun.

## 9. Kako sadržaj nastaje i kako se proverava

Sadržaj pišu agenti po `docs/autorski-vodic.md`. Svaka kapija je komanda. Pad bilo koje kapije znači da zadatak ili tema ostaju „neprovereni“.

1. **`validate`** — pravila V1–V11:
   - V1 JSON je valjan, bez duplikiranih ključeva.
   - V2 Nema nepoznatih polja; obavezna polja i tipovi su ispunjeni.
   - V3 Id-jevi odgovaraju šemi, jedinstveni su i upisani u `registry.json`.
   - V4 Razred je 1–8; `area`, `kind`, `level`, `type`, `strength` su iz dozvoljenih skupova.
   - V5 Grane: krajevi postoje; nema petlje, duplikata ni para u oba smera; razred prethodne nije veći; suvišna grana je greška.
   - V6 Graf je acikličan; tema bez grane ima `root_reason`; nema izolovanih tema.
   - V7 Pokrivenost u oba smera; ishod bez teme mora biti u `unmapped.json` s razlogom.
   - V8 Banka: 2 osnovna i 2 standardna; 3–4 ponude, jedan tačan id, ponude različite; `points_to` pokazuje na čvrstog pretka.
   - V9 Slika: vrsta iz zatvorenog skupa, `alt` od 20 znakova, geometrijska doslednost.
   - V10 Svaka formula parsira KaTeX.
   - V11 Aliasi bez lanaca, s ciljem koji postoji.
2. **`verify`** — odgovor je jednak računu iz `check`.
3. **`lint`** — L1 notacija po razredu s pozivom na ishod; L2 reči bez dijakritika; L3 rečnik digrafa; L4 pravopis i jedinice; L5 dužina teksta; L6 skoro-duplikati naziva tema; L7 mešana pisma u ćiriličnom izlazu.
4. **Protivnički pregled grana** — nezavisnom agentu se za svaku čvrstu granu A → B postavlja pitanje: „Može li učenik koji nije savladao B, a zna sve ostale prethodne teme, da reši bar jedan od standardnih zadataka teme A?“ Ako može, grana postaje meka ili se briše. Usklađeno 2026-12-17: u pitanju je stajalo „da reši oba standardna zadatka teme A“; uputstvo za pregled grana (`docs/briefs/edge-review.md`, od 30. novembra 2026.) sudi strože — grana je prejaka ako učenik reši bar jedan standardni zadatak — prve teme s tri standardna zadatka u banci pojavile su se 17. decembra 2026., pa je i ovde rečeno tako. Isti agent, s spiskom tema nižih razreda, navodi očiglednog pretka koji A nema. Grana je prošla kad nezavisni pregledač potvrdi.
5. **Slepi prolaz na ćirilici** — `blind sheet` daje nezavisnom agentu samo tekstove ćirilicom. Za svaki zadatak on vraća: odgovor; svoj `check`; `unique` (da li je tačno jedan odgovor branjiv); `assumptions` (sve što je morao da pretpostavi); ocenu 0–3 branjivosti svake pogrešne ponude. `blind diff` pada ako se odgovor ili račun razlikuju, ako `unique` nije tačno, ako `assumptions` nije prazno ili ako je neka pogrešna ponuda ocenjena 2 ili 3. Nema adjudikacije: suma znači prepravku.
6. **Slepi klasifikator** — vidi samo tekst i ponude, bez etiketa, i imenuje temu, nivo i najniži razred koji razume rečnik. Pad ako označena tema nije tema zadatka, ako se nivo ne slaže ili ako je najniži razred viši od razreda teme.
7. **Test ponuda** — agent vidi samo ponude i pogađa tačnu. Ako je uspeh iznad slučaja (binomni test, `p < 0.05`), ponude odaju odgovor.
8. **`ledger`** — heš svakog zadatka i svake grane po kapiji. Izmena posle prolaza vraća zapis na „neproveren“. `all` evidenciju ne čita: zastarele zapise pokazuje `python3 -m zg status`.
9. **Ljudski pregled** — `review/teachers.json` napaja oznaku „Pregledao nastavnik“ po temi na sajtu. `review sheet` pravi stranicu za štampu po razredu. Svaka tema ima „Prijavi grešku“ s popunjenom oznakom.

## 10. Dijagnostički motor

Motor je skup čistih funkcija bez DOM-a, zajednički pregledaču i Node testovima.

### 10.1 Pojmovi

- **Dnevnik** je niz događaja `{q, correct}` redom kako su se desili. Stanje sesije je preklop (fold) nad dnevnikom; ne čuva se ništa osim dnevnika, opsega i verzija.
- **Redosled učenja** je topološki: razred rastuće, unutar razreda redosled iz `topics.json`.
- **Čvrsti preci** teme su svi predci preko `hard` grana.
- **Izlazne teme** razreda su teme koje nijedna druga tema istog razreda ne zahteva, ni čvrstom ni mekom granom.
- **Jak odgovor** je tačan upis broja čija vrednost nije ceo broj između −10 i 10, jer se ne može pogoditi.
- Stanja teme: `untested`, `mastered`, `shaky`, `weak`, `inferred`.

### 10.2 Presuda za jednu temu (1–2 pitanja)

1. Postavi prvi standardni zadatak. **Pogrešan** → postavi osnovni: pogrešan je `weak`, tačan je `shaky`.
2. **Tačan jak odgovor** → `mastered` odmah.
3. **Tačan odgovor koji nije jak** → postavi drugi standardni: tačan je `mastered`, pogrešan je `shaky`.

„Ne znam“ je pogrešan odgovor bez posebne posledice. Ponude se mešaju pri prikazu. Objašnjenje zadatka pokazuje se tek kad je tema presuđena.

### 10.3 Obilazak

1. Opseg je `topic` (jedna tema), `unit` (sve teme jednog razreda s istom vrednošću `unit`), `grade` (samo izlazne teme razreda) ili `grade-full` (sve teme razreda). Teme iz opsega obilaze se od najteže, suprotno od redosleda učenja; tema koja već ima stanje se preskače.
2. Kad tema postane `mastered`, svi njeni čvrsti preci bez stanja postaju `inferred` (na ekranu „nije direktno provereno“).
3. Kad tema postane `weak`, ulazi u red za obradu. Za svaku `weak` temu u redu pregledaju se njeni čvrsti pretci od najbližeg; svaki bez stanja se presuđuje, a svaki novi `weak` ulazi u red. Ako nijedan čvrsti predak nije `weak`, isto se radi s mekim pretcima.
4. Plafon je 25 pitanja po bloku. Kad se dosegne, sesija nudi „Nastavi“ ili „Vidi rezultat“.

### 10.4 Koreni i put

- **Koren** je `weak` tema kojoj nijedan čvrsti predak nije `weak`. Koren je `confirmed` samo ako su svi njegovi čvrsti pretci presuđeni ili izvedeni; inače je `confirmed: false`.
- **Put popravke** za koren je spisak svih `weak` tema na putevima od korena do cilja, bez ponavljanja, sortiran po razredima rastuće, s `shaky` temama na tim putevima kao koracima za učvršćivanje.
- Rezultat sadrži: korene („najverovatnije ovde je puklo“, s oznakama promašenih zadataka), put popravke, `shaky` teme, broj direktno proverenih i izvedenih, neproverene teme ako je sesija prekinuta, i ishode vezane za korene i put.

### 10.5 Nastavak, deljenje, čuvanje

- Nastavak je ponovno preslikavanje dnevnika. Događaj čije pitanje više ne postoji, ili ne odgovara temi i nivou koje motor traži, odbacuje se od tog mesta; sve pre toga ostaje.
- Deljenje rezultata ide u `#` fragment adrese, nikad u upit koji odlazi u logove servera. Sadržaj je verzionisan i nosi samo opseg i dnevnik.
- Demo veza je `dijagnostika/#<tema>&demo=1`: proba počinje sama, ne čita sačuvanu sesiju i ne upisuje ni jedan ključ; rezultat nudi pravu proveru sa detetom i ponavljanje demoa.
- LocalStorage ključevi: `zg.session.v1`, `zg.history.v1` (rotacija zadataka), `zg.prefs.v1`, `zg.mastery.v1` (poslednja presuda po temi), `zg.notebook.v1` (sveska grešaka), `zg.activity.v1` (dani učenja), `zg.plan.v1` (plan popravke). `setItem` je obavijen u `try/catch` (Safari privatni režim). `storage` događaj iz drugog jezička ponovo učitava sesiju. Postoji vidljivo „Obriši istoriju“ koje briše svih sedam ključeva.
- Izbor zadatka: prvi nekorišćen traženog nivoa; za ponovni test najduže nekorišćen iz istorije.

### 10.6 Petlja učenja: sveska grešaka i boje mape

- Svaki netačan odgovor u dijagnostici (uključujući „Ne znam“) upisuje zadatak u svesku grešaka (`zg.notebook.v1`): `{ questionId, topic, grade, addedAt, dueAt, streak, graduatedAt }`. Zadatak koji je već aktivan ne upisuje se ponovo; savladan zadatak koji je opet promašen počinje ispočetka.
- Rok prvog ponavljanja je sutradan (`dueAt = addedAt + 1 dan`). Tačan odgovor na ponavljanju povećava `streak`; prvi tačan zakazuje sledeće ponavljanje za tri dana, drugi tačan (`streak = 2`) ispisuje zadatak iz sveske (`graduatedAt`). Netačan odgovor poništava `streak` i zakazuje ponavljanje za sutradan.
- Kad sve aktivne stavke jedne teme savladaju, tema koja je bila `weak` ili `shaky` postaje `mastered` u `zg.mastery.v1`.
- Kraj dijagnostike (ne i deljen rezultat) upisuje presude sesije u `zg.mastery.v1` (`{ id: { status, at } }`, novije pobeđuje). Mapa čita te presude: čvorovi i spisak tema nose boju statusa, legenda objašnjava boje, a uz izabrani razred stoji broj savladanih, nesigurnih, nesavladanih i neproverenih tema.
- Sveska (`/greske/`) prikazuje aktivne zadatke, zadatke za danas i savladane, s rokovima i nizom tačnih odgovora; ponavljanje pita iste promašene zadatke iz lokalne banke, uvek s objašnjenjem uz presudu. Štampa lista zadataka s odvojenim ključem odgovora. Zadatak koji više ne postoji u banci uklanja se iz sveske pri učitavanju.
- Netačan izbor kod zadatka s `points_to` uz presudu ispisuje temu na koju odgovor ukazuje, kao vezu ka mapi.
- Sve je lokalno: nema naloga ni servera; „Obriši istoriju“ briše i svesku i presude.

### 10.7 Dani učenja, plan popravke i rezervna kopija

- Svaki odgovor u dijagnostici i svako ponavljanje iz sveske upisuje današnji lokalni dan (`YYYY-MM-DD`) u `zg.activity.v1`: `{ days: [...] }`, bez ponavljanja, najviše 370 dana. Niz uzastopnih dana broji se unazad od danas ili juče, kalendarski (ne po 24 sata), pa prelaz meseca i zimsko vreme ne kidaju niz.
- Početna strana čita samo lokalne podatke: broj zadataka za ponavljanje danas, aktivnih stavki sveske, savladanih tema, uzastopnih dana učenja i spisak slabih i nesigurnih tema iz presuda (najviše šest imenovanih, ostale samo brojem). Teme kojih nema u indeksu se ne prikazuju.
- Plan popravke (`/plan/`, `#razred=N`) pravi se od `weak` i `shaky` tema razreda N i nižih, poređanih po redosledu učenja. Teme se ravnomerno dele na šest dana (najviše pet dnevno i trideset ukupno); sedmi dan je ponavljanje iz sveske. Plan čuva `zg.plan.v1`: `{ grade, startedAt, done }`, gde `done` preslikava id teme u vreme štikliranja. Štikliranje je ručno i ne dira presude; „Napusti plan“ briše ključ. Dok plan ne postoji, strana nudi predlog s brojem tema i dugmetom „Započni plan danas“.
- Rezervna kopija (`/o-projektu/`) izvozi `{ app: "znanjograf", version: 1, exportedAt, data }` u datoteku `znanjograf-data-YYYY-MM-DD.json`; `data` nosi presude, svesku, istoriju zadataka, dane učenja, plan i podešavanja, ali ne sesiju. Uvoz proverava oblik i spaja: novija presuda pobeđuje, dalje ponavljana stavka sveske pobeđuje, istorija uzima veći broj, dani učenja se spajaju, noviji plan pobeđuje, uvezena podešavanja zamenjuju lokalna. Datoteka koja nije kopija Znanjografa se odbija s porukom; posle uvoza sve otvorene strane ponovo čitaju podatke.

## 11. Testovi i CI

- **Python `unittest`:** parser i račun (tačni razlomci, iracionalni slučajevi, granice dubine), parser odgovora, transliteracija (zlatni korpus, digrafi, zaštićeni segmenti, povratnost), svako pravilo V i L na namerno pokvarenom primeru s tačnom porukom, izlaz građenja.
- **Node `node --test`:** motor na simuliranom učeniku koji zna sve, ne zna ništa i ne zna tačno jedan skup (motor mora vratiti očekivane korene); stopa lažnog savladavanja; dužina sesije; nastavak i deljenje; računanje odgovora; `figure.js` i `layout.js` kao čiste funkcije; KaTeX parsira svaku formulu iz izgrađenih paketa.
- **Krajem projekta:** jedan automatizovan prolaz kroz sajt u pravom pregledaču na oba pisma (početna → dijagnostika skriptovanog učenika → rezultat).

CI na svaki push i `pull_request` za `main`: `python3 -m zg all`, `node --test`, izgradnja sajta i `build --check`. Issue šabloni: „Greška u zadatku“, „Greška u temi ili grani“, „Predlog“.

## 12. Sajt

### 12.1 Stranice

`/` (početna), `/mapa/`, `/karta/` (cela karta znanja na jednoj ploči: zum, pomeranje, ose razreda i natpisi koji se pojavljuju kako se kamera približava; stranica se na širokim ekranima širi do 120 rem, a ploča čuva razmeru crteža 1000 : 620; klik ili dodir bira temu, ističe lanac preduslova i puni panel sa detaljima teme, uz spisak svih tema), `/graf/` (pregled celog grafa: filteri, crtež, nosioci, skokovi preko razreda, koreni, izlazi, matrice i upisan sadržaj), `/dijagnostika/`, `/greske/` (sveska grešaka), `/razred/` (pregled jednog razreda: jedinice i teme s opisom, napredak, ulazi u dijagnostiku, mapu i list; bez `#razred=N` nudi razrede), `/plan/` (plan popravke: predlog ili tekući plan od šest dana i ponavljanje sedmog; bez `#razred=N` nudi razrede), `/zavrsni/` (priprema za završni ispit: pet zvaničnih oblasti testa iz `data/math/exam/` s napredkom po oblasti iz sačuvanih presuda, ulaz u dijagnostiku svake oblasti opsegom `exam` i plan do probnog ispita nad slabim temama svih oblasti; broj zadataka oblasti i pilula „na testovima: N puta“ uz temu dolaze iz merenja stvarnih testova 2011–2026 (`examAreaTasks` odnosno `examWeights` u indeksu, podatak u `data/math/exam-tasks/`), izlazne teme oblasti dijagnostika nudi po učestalosti na tim testovima, a dan probnog ispita stranica čita iz polja `dates` mape ispita; provereni termini i bodovanje stoje uz liniju izvora i datum provere, a stranica izričito kaže da se proverava osnovni i srednji nivo, ne napredni), `/o-projektu/` (izvori, licenca, ograničenja, privatnost, izvoz i uvoz rezervne kopije) i `/pregled/gN.html` (list za štampu za nastavnike, generisan). Svi parametri idu u `#` fragment: `mapa/#mat-…`, `dijagnostika/#mat-…`, `dijagnostika/#razred=5`, `dijagnostika/#ispit=1&oblast=<oblast>`, `dijagnostika/#rezultat=…`, `dijagnostika/#mat-…&demo=1`, `razred/#razred=5`, `plan/#razred=5`, uz `pismo=cir|lat`, `demo=1` (proba koja ništa ne čuva), `dubina=1|2|3|sve` i `grane=cvrste|sve` na mapi. Pločice razreda na početnoj vode na pregled razreda, a ne odmah u dijagnostiku.

Mapa, karta i graf su tri pogleda jednog odeljka: sve tri stranice nose istu segmentiranu traku `zg-views` ispod naslova (Karta · Graf · Pretraga — treći segment vodi na `/mapa/`, gde se teme traže po imenu, razredu i oblasti), a glavna navigacija ima jednu stavku „Istraži“ koja vodi na `/mapa/` i označena je kao trenutna na sve tri stranice i na svakoj `/tema/**`. Traka prenosi `tema`, `razred`, `oblast`, `jedinica` i `vrsta` iz fragmenta u oba suseda, uz `pismo` koji veze nose same; `grane`, `dubina`, `q`, `sve`, `rezultat` i `demo` ostaju na stranici kojoj pripadaju, jer `grane` na mapi i na grafu ne znače isto. Graf prima `tema` iz fragmenta kao fokus platna. Segment je pun link od 44 px, a `aria-current="page"` kaže koji je pogled otvoren.

Stranica teme na mapi pored probnog zadatka drži i celu banku zadataka teme (skupljeno, s nivoima `basic` i `standard`; odgovor i objašnjenje svakog zadatka skriveni su iza „Odgovor“). Svaka veza u spiskovima „Treba znati pre“ i „Potrebna je za“ nosi svoj `reason` (indeks ga izvozi kao `edgeReasons`, ključ `topic>requires` kao u evidenciji), a temu bez prethodnih tema, umesto prazne napomene, stoji njen `root_reason` iz paketa razreda. Red „Provera sadržaja“ pokazuje, iz `data/ledger.json`, koliko zadataka i veza teme je prošlo koju kapiju i nije menjano od tada (`passed` u paketu razreda po kapiji, `passedEdges` u indeksu); bez evidencije u korenu nema ga.

Mapa se pomera prevlačenjem i zumira točkićem uz Ctrl, dugmadima +/− i „Cela slika“; na dodir rade prevlačenje i širenje prstiju. Crtež popunjava celu širinu ploče, a visina prati razmeru rasporeda, koju kamera održava pri zumu i pomeranju. Iznad crteža bira se okolina teme (susedi, dva ili tri nivoa, sve povezano) i koje grane se crtaju (samo čvrste ili sve), a izbor stoji u fragmentu. Lanac čvrstih preduslova od korena do izabrane teme je istaknut; čvor na prelaz mišem ili fokus pokazuje karticu s imenom, razredom i presudom, a strelice na tastaturi vode na susedni čvor. Iznad 60 čvorova prikaz je skraćen uz broj izostavljenih, a kad je već prvi nivo veći od toga, umesto crteža stoji spisak.

Početna strana crta kartu celog grafa u ploči („Karta 1:8“): svaka tema je tačka u koloni svog razreda, sa legendom boja i jačine grana; prelaz mišem ili strelice pokazuje karticu s imenom, razredom i jedinicom i posle kratkog predaha — da brzo prelaženje ne trese karticu — puni listu puta pregledom celog lanca od korena, sve prethodne teme kao obična imena bez veza i bez dugmeta, pa se pokazivač ne mora vraćati na ploču; klik ili Enter bira tačku i prikvači istu listu s vezama — na širini od 60rem kao karticu u levoj koloni uz ploču, ispod nje na užim ekranima, gde je otvaranje i skroluje u vidno polje — svaka stavka sa razredom i vezom ka mapi, uz dugme „Otvori na mapi“ za izabranu temu; ponovni klik na istu tačku ili Escape zatvaraju listu, a odlazak pokazivača skriva pregled. Kolone heroja stoje poravnate po vrhu, pa rastuća kartica nikad ne pomera ploču pod pokazivačem. Ploča na širokim ekranima izlazi iz kolone od 70 rem i raste do 120 rem, dok leva kolona staje na 46 rem. Ispod ploče stoji i spisak svih tema za čitače bez pokazivača. Ispod heroja je sadržaj atlasa — po jedna kartica za svaki razred s brojem tema i oblasti, trakom napretka i vezom na pregled razreda — pa pet koraka primera dijagnoze na najdužem lancu, kalendar poslednjih 370 dana učenja; pregled razreda crta po jedinici traku presuda.

Pregled grafa (`/graf/`) čita samo indeks. Filteri razred, oblast, jedinica, vrsta teme i jačina grana stoje u fragmentu (`razred`, `oblast`, `jedinica`, `vrsta`, `grane`); bez filtera crta se najduži lanac s okolinom, sa filterima izbor do 60 tema, a iznad toga spisak. Izbor čvora otvara detalj s preduslovima i zavisnim temama i njihovim obrazloženjima; kolone daju teme koje nose najviše drugih, najduže skokove preko razreda, korene, izlaze razreda, zbir presuda i tabele oblasti, vrsta i upisanih zadataka po razredu. Nijedno stanje nije samo boja. Rezultat prikazuje put popravke kao lanac stanica s rupama i nesigurnim koracima, a uz svako pitanje u dijagnostici i uz promašeni zadatak u rezultatu stoji veza „Prijavi grešku u zadatku“ s oznakom zadatka prema obrascu `pogresan-zadatak.yml`.

### 12.2 Moduli (`site/js`)

| Modul | Izvozi |
|---|---|
| `engine/graph.js` | `buildIndex(topics, edges, aliases, exam, weights)` → `prereqsOf`, `hardAncestorsOf`, `gradeExits`, `examExits` (izlazne teme oblasti, najčešće na stvarnim testovima prve) |
| `engine/verdict.js` | `verdictOf(evidence)` |
| `engine/session.js` | `create(scope, index, budget)` za opsege `topic|unit|grade|grade-full|exam`, `next(state)`, `apply(state, event)`, `reduce(log)` |
| `engine/result.js` | `summarise(state)` |
| `engine/answer.js` | `parseNumeric(text)`, `isCorrect(question, response)` |
| `engine/encode.js` | `encodeSession(events)`, `decodeSession(text)` |
| `figure.js` | `renderFigure(spec)` → SVG niska |
| `layout.js` | `layout(subgraph)` → položaji i veličina |
| `katex.js` | `renderInto(el, tex)` |
| `data.js` | `loadIndex()`, `loadGrades([...])`, `resolveAlias` |
| `graph-view.js` | `toSvg(layout, verdicts)`, `mount(el, onSelect)` |
| `explore.js` | `expand`, `chainToRoot`, `neighbourInDirection`, `fitCamera`, `clampCamera`, `zoomAt`, `panCamera`, `centerCamera` (čista logika istraživača mape) |
| `chain.js` | `chainModel(summary, index)` → stanice puta popravke za lanac u rezultatu |
| `hero.js` | `spineOf(index)`, `heroGraph(index, {limit})`, `chainOf(ids, edges, focus)`, `plateOf(index)` (najduži lanac preduslova, isečak za početnu i ploča svih tema po razredima s rednim brojem u razredu) |
| `plate-labels.js` | `labelLevel(scale)`, `shortName(name, limit)`, `visibleLabels(nodes, {level, scale, camera, priority})` (kada natpis sme da se pojavi i koji se potiskuje zbog gustine) |
| `ui/topic-detail.js` | `detailMarkup(topic, ctx)`, `fillDetail(panel, topic, ctx)`, `edgeList`, `edgeStates`, `questionLevels` (panel teme koji dele mapa i karta; stranica daje svoje linkove, graf i presude) |
| `ui/section-tabs.js` | `sectionTabsMarkup(active, params)`, `syncSectionTabs(root, active)`, `carriedParams(params)` (traka tri pogleda i bela lista parametara koji putuju između njih) |
| `insight.js` | `keyTopics`, `longestLeaps`, `rootsOf`, `exitsOf`, `areaMatrix`, `kindMix`, `shapeOf`, `coverageOf`, `filterTopics`, `edgesAmong` (model pregleda grafa) |
| `ui/hero.js`, `ui/story.js` | crtež heroja s karticom i tastaturom, deljena ploča (`plateSvg`, `plateSelection`, `legendPlateMarkup`), isticanje lanca za kartu i `heroChainMarkup` (lista puta od korena uz ploču, ispod nje na uskim ekranima; `preview` daje istu listu kao imena bez veza za prelaz mišem); pet koraka primera preko lanca stanica |
| `ui/badge.js`, `ui/motion.js` | pilula i metrička kartica; `reveal`, `countUp`, `prefersStill` i `steps` |
| `ui/activity.js` | `calendarMarkup(activity, now)` → kalendar dana učenja |
| `ui/report.js` | `reportHref`, `reportLink` (prijava greške u zadatku) |
| `storage.js` | čuvanje i čitanje sesije, istorije, podešavanja, presuda, sveske grešaka, dana učenja i plana; izvoz i uvoz rezervne kopije (`exportData`, `parseBackup`, `importData`); `clearAll` |
| `learn.js` | `addMiss`, `retest`, `dueEntries`, `mergeMastery`, `promoteOnGraduation`, `dayKey`, `markActivity`, `streakOf`, `activityCalendar`, `masteryCounts`, `buildPlan`, `planDayIndex`, `togglePlanDone`, `mergeBackup` (čista logika petlje učenja, dana učenja, plana i uvoza) |
| `plan.js` | `weakTopics(mastery, topics, grade)` → `weak` i `shaky` teme razreda i nižih, u redosledu indeksa |
| `overview.js` | `overviewOf(index, gradeData, grade)` → jedinice i teme razreda s opisom i brojem zadataka (model pregleda razreda) |
| `common.js` | prekidač pisma, duboke veze, navigacija |
| `stats.js` | `shouldTrack`, `eventName`, `initStats`, `stat` (agregatno brojanje poseta i događaja; ne učitava se pod Do Not Track ni Global Privacy Control, a događaj nosi samo poznatu vrstu i ASCII oznake, nikad odgovor ni tekst) |
| `ui/question.js`, `ui/progress.js`, `ui/result.js`, `ui/mastery.js` | prikaz jedinica interfejsa; `ui/mastery.js` crta presude iz memorije: legendu, napredak razreda, traku jedinice i tačku uz ime teme |
| `pages/home.js`, `pages/map.js`, `pages/karta.js`, `pages/dashboard.js`, `pages/diagnose.js`, `pages/notebook.js`, `pages/grade.js`, `pages/plan.js`, `pages/about.js` | stranice |

### 12.3 Slike, graf, formule, pisma

- **Slike:** zatvoren skup vrsta `numberline`, `fractionbar`, `pie`, `dots`, `bars`, `pictogram`, `grid`, `polygon`, `angle`, `axes`, `clock`, `table`. Obavezan `alt`. Samo opis mora biti dovoljan za rešavanje. Geometrijska tela, konstrukcije i transformacije u prvoj isporoci nemaju slike.
- **Graf:** ručni SVG. `x` je sloj po najdužem lokalnom putu (+1 po grani). `y` je pojas razreda s onoliko redova koliko najšira ćelija pojasa traži, do osam redova, s viškom prikazanim kao „+N“. Mapa crta izabranu okolinu (jedan do tri nivoa ili sve povezane teme) na platnu koje se pomera i zumira; iznad 60 čvorova prikaz je skraćen, a prevelik prvi nivo zamenjuje spisak. Čvrste grane su pune, meke isprekidane.
- **Formule:** KaTeX 0.19.1 (MIT) u `site/vendor/katex/`. `throwOnError: true` u omotaču. MathML izlaz za čitače ekrana. Tri najčešća fonta predučitana. Licenca fontova uz paket.
- **Brojanje poseta:** GoatCounter `count.js` (ISC) u `site/vendor/goatcounter/`, s licencom uz skriptu. Učitava ga samo `stats.js`, posle provere privatnosti; na lokalnom računaru i kad pregledač traži da ga se ne prati skripta se ne preuzima.
- **Pisma:** `zg build` emituje latinično stablo i `cir/` ogledalo s paketima po razredu za svako pismo. Prekidač pamti izbor i prenosi ga u veze.
- **Font:** tri porodice, sve SIL OFL 1.1 i sve vendirane: Inter za telo (`site/vendor/inter/`, varijabilan, latin/latin-ext/ćirilica), Playfair Display za naslove i krupne brojke (`site/vendor/playfair/`, varijabilan 400–900, normal i kurziv, ista tri podskupa) i IBM Plex Mono za labele, legende i potpise ploča (`site/vendor/plexmono/`, težine 400/500/600, ista tri podskupa). `zg build` u svakom drvetu zadržava samo preloadove svog pisma (`data-zg-font="lat|cyr"`); latin-ext se učitava bez preloada. Hero i priča crtaju se iz indeksa u pregledaču, bez ijednog spoljnog zahteva.

## 13. Postupak rada s agentima

- **Jedan fajl, jedan vlasnik.** Kad više agenata radi paralelno, svaki piše samo svoje fajlove. Zajedničke tačke spajanja (komande, indeks testova) povezuje koordinator.
- **Po fazama, s komitom posle svake.** Granice su u §14. Agent nikad ne dobija putanju referentnog repozitorijuma.
- **Katalozi tema u redosledu razreda**, prvo najniži. Agent za razred N vidi spisak tema nižih razreda (id, naziv, opis), da se jedna zamisao ne pojavi pod dva id-ja.
- **Zadaci u paketima** od 40–60, kroz komandu za unos koja pre upisa pokreće `validate` i `verify`.
- **Napredak je u repozitorijumu** (`ledger`, `zg status`), ne u kontekstu agenta. Jedan zadatak, jedna komanda, jedan komit.
- **Paralelno:** osam agenata po razredu i koordinacija. Pitanja za razred N mogu da se pišu dok se piše katalog razreda N+1.

## 14. Faze i kriterijumi „gotovo“

| Faza | Sadržaj | Gotovo kad |
|---|---|---|
| 0 | Repo, licence, `zg`, CI, šablon sajta | `python3 -m zg all` i `node --test` prolaze na oglednim primerima; CI zelen; Pages otvara stranicu |
| 1 | Ishodi za 1. razred | Svaka stranica matematičkog odeljka je parafrazirana ili označena da nema ishod; drugi agent uporedio parafrazu sa značenjem izvora; `sources.json` navodi dokaz za parafrazu |
| 2 | Prvi razred od kraja do kraja | Teme, grane, zadaci i sajt rade na oba pisma; motor na simuliranom učeniku vraća tačne korene; svaka kapija iz §9 zelena za 1. razred |
| 3 | Ishodi za razrede 2–8 | Isto što i faza 1, za svih sedam razreda |
| 4 | Mapa tema za razrede 2–8 | Nema skoro-duplikata; svaka tema mapirana na ishod; `validate` čist |
| 5 | Grane za razrede 2–8 | Svaka čvrsta grana prošla protivnički pregled; nema očiglednog nedostajućeg pretka |
| 6 | Zadaci za razrede 2–8 | Sve kapije iz §9 zelene za svih osam razreda |
| 7 | Sajt kompletan | Sve stranice, graf, slike, prekidač pisma, deljenje, štampa; provera na telefonu |
| 8 | Izdanje | README s generisanim brojevima; Pages uživo; arhiva oba pisma u `releases` |

Unutar razreda redosled je teme → grane → zadaci → slepi prolaz, s komitom posle svakog koraka. Izdanje 2027/28 za 1. i 5. razred upisuje se u fazama 1, 3 i 4 (ishodi i mapa), bez novih zadataka.

## 15. Namerno nije urađeno

Lekcije i vežbe. Nalozi, sinhronizacija i pregledi za nastavnike na mreži. Mobilna aplikacija. Gimnazija i drugi predmeti. Zadaci „naprednog“ nivoa. Slike geometrijskih tela, konstrukcija i transformacija. Service worker i rad bez interneta. Izvoz u CSV ili grafovske baze. Više jezika od srpskog. A/B pokusi, profilisanje i praćenje pojedinca. Ocena ili sertifikat na kraju. Renderovanje formula na serveru. Pretraga po sadržaju zadataka. Backend bilo koje vrste.

## 16. Poznata ograničenja (stajaće na sajtu)

- Sadržaj pišu AI modeli bez nastavnika, dok ga neki nastavnik ne pregleda.
- Nema kalibracije na stvarnoj deci; težina zadataka i jačina grana su pedagoške procene.
- Rezultat dijagnostike je trag, ne ocena.
- Sadržaj prati programe koji važe u 2026/27; za 1. i 5. razred postoji i izdanje 2027/28. Od 2026-12-17. teme ostalih razreda navode i ishode kraja ciklusa iz novih programa.
- Znanjograf nije zvaničan ni povezan sa Ministarstvom prosvete.

## 17. Rizici

| Rizik | Odgovor |
|---|---|
| Limit potrošnje obara agente usred posla | Komit posle svake faze; napredak u `ledger`-u; agenti pišu na disk kako napreduju |
| Jedna zamisao pod dva id-ja | Katalozi po redosledu razreda; lint skoro-duplikata |
| Zadatak meri pogrešnu stvar, a odgovor je tačan | Slepi klasifikator |
| Dvosmislen tekst dođe do deteta | Kapija sumnje u slepom prolazu, bez adjudikacije |
| Ćirilica sa greškom koju niko ne vidi | Rečnik digrafa; zlatni korpus; slepi prolaz na ćirilici |
| Zastarevanje podataka pri promeni programa | Id-jevi bez razreda; izdanja u id-jevima ishoda; mapa za 2027/28 |
| Sajt se pogrešno shvata kao zvaničan | Napomena u `o-projektu` i u README-u |
