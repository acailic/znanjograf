# Pregled proizvoda i preporučeni plan rada

**Datum pregleda:** 1. 12. 2026.  
**Obuhvat:** namena i privatnost, tačnost sadržaja, pouzdanost dijagnostike, sajt i održavanje podataka.  
**Osnova:** dizajn u `docs/superpowers/specs/2026-11-26-znanjograf-design.md`, poređenje s inspiracijom u `docs/superpowers/specs/2026-11-28-poredjenje-cn-math-taxonomy.md`, `python3 -m zg status`, CLI i pregled postojećih planova.

Ovo je pregled odluka i plana, ne nezavisna procena nastavnog sadržaja niti korisničko istraživanje sa decom.

## Sažeta ocena

Znanjograf ima jasnu prednost: mali, otvoren i privatnost-prvi proizvod za matematiku u osnovnoj školi. Lokalna dijagnostika, graf, sveska grešaka, sedmodnevni plan, izvoz/uvoz rezervne kopije, dvojezični statički sajt i format podataka čine upotrebljivu osnovu. Inspiracioni sajt potvrđuje da vredi unaprediti put od dijagnoze do sledećeg koraka i način deljenja rezultata; njegove profile, backend i više predmeta ne treba kopirati. [Zvanični repozitorijum inspiracije](https://github.com/xiaoyang111222/cn-math-taxonomy) · [detaljan pregled razlika](2026-11-28-poredjenje-cn-math-taxonomy.md)

**Glavni nalaz:** sledeće ulaganje treba da ide u pouzdanost i nezavisan pregled sadržaja. Nove vizuelne funkcije imaju manju vrednost dok banka i klasifikacija zadataka još imaju toliko zastarelih pregleda.

## Nalazi iz trenutnog stanja

| Nalaz | Dokaz | Preporuka |
|---|---|---|
| Sadržaj nije spreman za „sve provereno“ tvrdnju | `zg status` pokazuje zastarele zapise u `verify`, `blind-solve`, `classify` i `cueing`; G8 ima i zastarele grane. | Završavati prolaze po razredu i upisivati ih samo nakon stvarnog pregleda. Ne širiti oznake kvaliteta na zadatke s nevažećim hešom. |
| Nema nezavisnog nastavničkog pregleda | `data/review/teachers.json` ne postoji, iako sajt i komanda za evidenciju postoje. | Organizovati mali, plaćeni ili volonterski pregled reprezentativnog uzorka s jasnom saglasnošću i uputstvom; zatim proširiti na sve teme. Oznaku „pregledao nastavnik“ prikazati samo za evidentirane teme. |
| Sadržaj za 2027/28. nije unet | Postoje izdanja g1–g8 za 2026, ali nema `g1-2027` ni `g5-2027`. | Završiti mapiranje pre šire objave za školsku 2027/28; očuvati sadašnje izdanje kao izvorni presek. |
| Podatke nije moguće preuzeti kao verzionisan paket | Ne postoji `zg release` implementacija niti automatizacija za objavu taga. | Dodati ponovljiv ZIP s licencom, opisom, podacima i oba pisma; objavljivati samo uz zelene kapije. |
| Pristupačnost je proverena automatski, ne sa stvarnim korisnicima | [`docs/pristupacnost.md`](../../pristupacnost.md) beleži da čitač ekrana i pravi Safari nisu probani; status teme na mapi zavisi samo od boje, a na uvećanom tekstu tri mesta klize vodoravno. | Dodati tekstualnu oznaku statusa koja radi bez boje, pa sprovesti pregled čitačem ekrana i Safari tastaturom. Sačuvati ograničenja koja ne mogu da se otklone u dokumentu pristupačnosti. |
| Sajt ne zatvara petlju prijave | Postoje GitHub obrasci i prijava sa stranice teme; zadatak tokom dijagnostike nema direktan ulaz. | Dodati link „Prijavi grešku“ uz zadatak i u rezultat, s id-jem i razredom, bez odgovora deteta ili sesije u URL-u. |
| Nema stvarnog testa toka s roditeljem/nastavnikom | Testovi proveravaju kod i stranice; uputstva projekta kažu da nastavnik nije pregledao sadržaj. | Posle P0 sprovesti kratke sesije uz odrasle korisnike, s lažnim primerima i bez prikupljanja odgovora dece. Proveriti mogu li pronaći rezultat, razumeti ograničenja i izabrati sledeći korak. |

Tačan broj zastarelih zapisa menja se pri svakoj izmeni. Za svaki radni blok treba prvo otvoriti `python3 -m zg status`, a ne prenositi zbir iz ovog pregleda.

## Preporučeni redosled

### P0 — Zatvoriti trenutne provere kvaliteta

**Izlaz:** za sve razrede svaka kapija `verify`, `blind-solve`, `classify`, `cueing` i `edges` ima nula zastarelih i nikad pokrenutih zapisa.

1. Nastaviti od trenutno zastarelih zapisa u [planu sadržaja i kapija](2026-11-28-content-5-8-and-2027.md) i [planu pregleda](2026-11-28-review-gates.md).
2. Ispravljati pitanje po pitanje; za promene ponoviti `verify` i `blind-solve`, a za ponude `classify` i `cueing`. Ako se menja osnova/standardni nivo, ponoviti pogođene preglede grana.
3. Pregled G8 grana nastaviti od 23 zastarela zapisa u [planu etiketa i ponuda](2026-11-30-labels-and-offers.md).
4. Posle svakog razreda proveriti `zg status`; tek tada zabeležiti prolaz. Završiti sa `python3 -m zg all`.

### P1 — Proveriti prelaz na program 2027/28.

**Izlaz:** `g1-2027` i `g5-2027` sa izvorom, sopstvenim parafrazama, brojevima stranica, kodovima i preslikavanjem tema; nepokriveni ishodi imaju razlog. Drugi čitalac poredi parafraze sa aktom. Slediti [plan izdanja 2027/28](2026-11-28-content-5-8-and-2027.md), deo B.

### P1 — Objaviti paket podataka

**Izlaz:** deterministički ZIP i GitHub Release koji su ponovljivi i mogu se citirati; paket uključuje licencu CC BY 4.0, verziju i status provera. Realizovati [plan izdanja podataka](2026-11-28-data-release.md) posle P0. Prvo izdanje je svesna objava održavaoca, ne automatski korak ovog plana.

### P1 — Organizovati prvi nastavnički pregled

**Izlaz:** najmanje jedan stručnjak pregleda dogovoreni uzorak tema i zadataka po razredu, a nalazi su zabeleženi samo uz saglasnost. Sastaviti listove kroz postojeću stranu `pregled/` i upisati ocene postojećom komandom. Pratiti [plan nastavničkog pregleda](2026-11-28-teacher-review.md); softver je gotoviji od samog pregleda.

### P1 — Zatvoriti kritične nedostatke pristupačnosti

**Izlaz:** stanja savladanosti na mapi imaju tekst ili simbol pored boje; osnovni tok je ručno proveren čitačem ekrana i tastaturom u Safariju. Beležiti korišćene čitače/pregledače i ne tvrditi usaglašenost WCAG-a bez punog pregleda. Pratiti [nalaze i ograničenja](../../pristupacnost.md).

### P2 — Smanjiti trenje posle rezultata

**Izlaz:** korisnik vidi graf puta popravke, može da štampa/izveze sažetak bez ličnih podataka i ima jedan korak do prijave spornog pitanja. Prvo napraviti mali prototip sa trenutnim JSON rezultatom i proveriti ga sa odraslim korisnicima; zatim izdvojiti zasebne implementacione zadatke. Ne prenositi sliku sa QR kodom dok test ne pokaže da je korisnici traže; sadašnja veza za deljenje već prenosi dijagnozu.

### P2 — Proveriti korisnost rezervne kopije i plana učenja

**Izlaz:** kratko uputstvo na stranici objašnjava šta se izvozi, kako se uvoz spaja i kako se kopija čuva bez slanja na server. Uz uzorak lokalnih podataka proveriti da plan popunjava slabosti na očekivan način. Ako korisnici ne razumeju ručno štrikliranje ili unos JSON datoteke, pojednostaviti interfejs pre dodavanja novih tipova plana.

### P3 — Dovršiti javni ulaz

**Izlaz:** README ima 2–3 snimka ekrana i direktnu probnu vezu, a repo ima dogovoren minimalni `CODE_OF_CONDUCT.md` i PR šablon. Ovo sledi posle P0–P1, jer vidljivost bez proverenog sadržaja uvećava domet greške.

## Šta odložiti ili odbiti

- **Više predmeta, srednju školu i izdanja drugih zemalja:** odbiti za sada. Prvo učiniti osam razreda matematike proverljivim i održivim.
- **Naloge, više profila po serveru i sinhronizaciju u oblaku:** odbiti dok ne postoji jak zahtev i poseban model privatnosti. Lokalni izvoz/uvoz je dovoljan za prenos.
- **PWA/offline prvo pokretanje:** odložiti dok korisnički test ne pokaže da pristup bez mreže rešava stvarni problem. Statički sajt već može biti hostovan lokalno.
- **Peti i šesti zadatak svakoj temi:** ne širiti ravnomerno. Prvo zatvoriti kapije i dodati zadatke samo gde ponovna upotreba banke ili nedostatak tipova stvarno slabi dijagnozu.
- **Ocenjivanje deteta:** ne dodavati. Rezultat ostaje trag za učenje, ne bod, rang ili dijagnoza sposobnosti.

## Uslov za zatvaranje ovog plana

- [ ] Trenutni status kapija ponovo zabeležen nakon završetka P0.
- [ ] g1-2027 i g5-2027 pregledani i povezani sa temama.
- [ ] Paket podataka je napravljen, raspakovan i proveren, a prvo izdanje objavljeno samo ako je odobreno u planiranom procesu.
- [ ] Najmanje jedan nastavnički pregled stvarno je unet u evidenciju uz saglasnost.
- [ ] Dva kratka testa sa odraslim korisnicima dokumentuju da je rezultat razumljiv i da se sledeći korak može naći.
