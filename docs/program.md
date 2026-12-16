# Program: odakle dolazi sadržaj

Znanjograf vezuje svaku temu za nastavni program iz matematike koji važi u osnovnoj školi u Republici Srbiji. Ovaj dokument objašnjava koji akt važi za koji razred, kako se to zapisuje u repozitorijumu i kako se proverava da li je sve pokriveno. Namenjen je nastavnicima i stručnjacima obrazovanja; tehnički detalji oblika zapisa stoje u [formatu podataka](format-podataka.md).

**Znanjograf nije zvaničan ni povezan sa Ministarstvom prosvete.** Programi su javni akti, ali su teme, grane i zadaci pisani za ovaj projekat i nisu deo tih akata.

## 1. Koji akt važi u školskoj 2026/27.

Nastavni program donosi ministar prosvete, i to pravilnikom koji se objavljuje u „Službenom glasniku Republike Srbije – Prosvetni glasnik“. Program je poseban pravilnik za svaki razred, a plan nastave (fond sati) je pravilnik po ciklusu: za 1–4. razred, za 5–6. razred i za 7–8. razred.

U školskoj 2026/27. godini svih osam razreda radi po programima donetim 2017–2019. godine, s kasnijim dopunama.

| Razred | Akt koji važi u 2026/27. | „Sl. glasnik RS – Prosvetni glasnik“ |
|---|---|---|
| 1. | „Pravilnik o planu nastave i učenja za prvi ciklus osnovnog obrazovanja i vaspitanja i programu nastave i učenja za prvi razred osnovnog obrazovanja i vaspitanja“ | 10/2017, 12/2018, 15/2018, 18/2018, 1/2019, 2/2020, 16/2022, 1/2023 – ispravka, 13/2023, 14/2023 i 11/2024 |
| 2. | „…o programu nastave i učenja za drugi razred…“ | 16/2018, 3/2019, 5/2021 i 13/2023 |
| 3. | „…za treći razred…“ | 5/2019, 1/2020, 6/2020, 7/2022 i 13/2023 |
| 4. | „…za četvrti razred…“ | 11/2019, 6/2020, 7/2021, 1/2023 i 13/2023 |
| 5. i 6. | „Pravilnik o planu nastave i učenja za peti i šesti razred osnovnog obrazovanja i vaspitanja i programu nastave i učenja za peti i šesti razred osnovnog obrazovanja i vaspitanja“ | 15/2018, 18/2018, 3/2019, 3/2020, 6/2020, 17/2021, 16/2022, 13/2023, 14/2023, 3/2024 i 6/2025 |
| 7. | plan za 7. i 8. razred, i „…o programu nastave i učenja za sedmi razred…“ | plan: 18/2018 i 13/2023; program: 5/2019, 1/2020, 6/2020, 8/2020, 5/2021, 17/2021, 16/2022, 13/2023, 14/2023 i 6/2025 |
| 8. | isti plan za 7. i 8. razred, i „…za osmi razred…“ | plan: 18/2018 i 13/2023; program: 11/2019, 2/2020, 6/2020, 5/2021, 17/2021, 16/2022, 13/2023, 14/2023, 4/2024 i 6/2025 |

Znak „…“ u tabeli znači da je naziv ili spisak brojeva glasnika ovde skraćen. Puni naziv svakog akta, s brojevima glasnika, adresom teksta i danom preuzimanja, čuva se u `data/curriculum/sources.json`; unosi za svih devet akata su upisani.

## 2. Novi programi od 2027/28.

„Službeni glasnik RS – Prosvetni glasnik“ broj 1/2026 od 26.2.2026. donosi nove programe za 1. i 5. razred (matematika je među njima), novi plan za 7–8. razred i novi plan za 1–4. i 5–6. razred. Član 2 kaže da se sva tri primenjuju od školske 2027/2028. godine. Reč „pilot“ ne stoji ni u jednom od njih.

To znači da se u školskoj 2026/27. novi programi još ne primenjuju. Sadržaj Znanjografa prati programe koji važe u 2026/27, a teme 1. i 5. razreda nose i izdanje po novom programu, da ne zastare za godinu dana (vidi §5).

### Izdanja 2027/28 za 1. i 5. razred (upisana 7. decembra 2026)

Poreklo: pravilnik br. 110-00-13/2026-07 (tačka 5, prvi razred) i pravilnik br. 110-00-14/2026-07 (tačka 6, peti i šesti razred), objavljeni u „Prosvetnom glasniku“ 1/2026 od 26.2.2026, primena od školske 2027/28. ELI zapisi: `…/pravilnik/2026/1/5/reg` i `…/pravilnik/2026/1/6/reg`; unosi su u `data/curriculum/sources.json`, a primenjivo pravilo teksta je i dalje parafraza.

Novi programi imaju dva sloja ishoda, i to je razlog zašto ishodi ovih izdanja nose nova polja:

- **Kodirani ishodi su ishodi ciklusa** (`kind: "cycle"`): opisuju šta učenik zna na kraju prvog ciklusa (kraj 4. razreda), odnosno na kraju osnovnog obrazovanja (kraj 8. razreda), i nose objavljeni ćirilički kod u polju `code` (npr. `МАТ.ОО1.О.2.8`, `МАТ.А.ОО.О.1.1`). Nivo je polje `level`: `basic`, `medium` ili `advanced` (О/С/Н iz akta). Kodovani ishodi 5. razreda (СПК1) imaju i razradu: parafrazirane pod-ishode u polju `sub_outcomes` (157 njih).
- **Razredni ishodi** (`kind: "grade"`, polje se može izostaviti) nemaju kod ni nivo: 1. razred ih drži u starim trima temama (Geometrija, Brojevi, Merenje i mere), a peti razred uvodi oblasti А/Г/С, koje u kodovima nose samo kodovani ishodi.

Obim: `g1-2027` ima 101 ishod (69 ciklusnih, 32 razredna), `g5-2027` 125 (82 ciklusna, 43 razredna, sa 157 pod-ishoda razrade). Tema je u 1. razredu 37 i u 5. razredu 35. Na novo izdanje mapirano je 36 tema 1. razreda — tema „Precrtavanje u kvadratnu mrežu“ nema ishod u novom programu — i svih 35 tema 5. razreda: u 1. razredu 19 unosa `exact` i 63 `partial`, u petom 26 `exact` i 31 `partial`. Ishodi bez teme (53 u 1. i 82 u 5. razredu) stoje u `unmapped.json` s razlogom — pretežno ciklusni ishodi čiji se sadržaj poučava u razredima 2–4, odnosno 6–8, za koje program po razredima za 2027/28. do sada nije objavljen.

Objavljene osobenosti akata zabeležene su u `notes` izdanja: dupli kod `МАТ.ОО1.С.1.4` nose dva različita ishoda, ispred koda `МАТ.ОО1.Н.1.10` akt doslovno nosi „0150“, a formula u ishodu `МАТ.ОО1.О.1.6` nečitava je u objavljenom PDF-u, pa parafraza prenosi samo objavljeno ograničenje $n \leq 10$.

## 3. Fond časova matematike

| Razred | Časova nedeljno | Časova godišnje |
|---|---|---|
| 1–4. | 5 | 180 |
| 5. i 6. | 4 | 144 |
| 7. | 4 | 144 |
| 8. | 4 | 136 |

U izdanju se fond sati zapisuje samo po temi programa (polje `hours`), i to kad ga dokument ima. Nedeljni i godišnji fond ovde su navedeni radi orijentacije; u repozitorijumu ne postoji zasebno polje za njih.

## 4. Tri oblasti

Sav sadržaj je raspoređen u tri oblasti: brojevi i algebra, geometrija i merenje, obrada podataka i slučajnost. Ta podela prati nove programe i pravilnik o standardima postignuća („Sl. glasnik RS“ 104/2024), a u repozitorijumu je zajednička za sve razrede.

## 5. Šta je „izdanje“ u repozitorijumu

Jedno **izdanje** (edition) jeste program nastave i učenja jednog razreda onakav kakav važi u jednoj školskoj godini. Id izdanja glasi `gN-YYYY`: `N` je razred, a `YYYY` je godina u kojoj ta školska godina počinje.

- `g1-2026` je program 1. razreda koji važi u školskoj 2026/27.
- `g1-2027` je program 1. razreda koji važi od 2027/28, po novom programu iz Prosvetnog glasnika 1/2026 (upisan 7. decembra 2026). Isto važi za 5. razred (`g5-2027`).

Za svako izdanje postoji jedan fajl, `data/curriculum/math/<id izdanja>.json`, s temama programa i ishodima. U njemu polje `applies_from` nosi školsku godinu od koje program važi, npr. `2026/27`; za 1. i 5. razred sada postoje po dva fajla, po jedan za svako izdanje.

Svaka tema navodi bar jedan ishod i izdanje kome on pripada. Id teme nema razred u sebi i ne menja se, pa ista tema može stajati u starom i u novom izdanju ako se njeno znanje nije promenilo. Za 1. i 5. razred teme su mapirane na oba izdanja: drugi unosi u listi `curriculum` nose `edition: "g1-2027"`, odnosno `"g5-2027"`.

## 6. Kako se gradi id ishoda

Id ishoda ima tri dela, `gN-YYYY-NNN`: razred, izdanje i trocifreni broj koji razlikuje ishode unutar izdanja. Na primer, `g1-2026-012` je ishod 1. razreda u izdanju koje važi od 2026/27.

- Id nosi godinu izdanja, pa se isti ishod u novom izdanju upisuje pod novim id-om (`g1-2027-…`).
- Alat proverava oblik id-a i to da se u jednom izdanju ne ponovi (`V3-id-format`, `V3-id-duplicate`). Redosled brojeva ne proverava.
- Ishodi izdanja 2026/27 uz `page` nose broj štampane strane u aktu. Ishodi bilo kog izdanja polje `page` nemaju kad štampana strana glasnika nije poznata (kodirani ishodi stoje u obnovljenom delu akta čiji položaj nose pokazivači u `_work/`, ne u repozitorijumu).
- Izdanja 2027/28 ishode dodatno opisuju polja `code` (objavljeni ćirilički identifikator, prenosi se kako je objavljen), `level`, `kind` (`cycle` za ishod kraja ciklusa, `grade` za kraj razreda) i `sub_outcomes` (parafrazirana razrada), koja se kod starijih izdanja ne pojavljuju.

## 7. Parafraza umesto bukvalnog teksta

Tekstovi ishoda u repozitorijumu nisu preneti bukvalno. Za svaki ishod stoji **parafraza**: isto značenje, sopstvene reči, uz broj štampane strane u aktu.

Zašto je to tako:

- ZUOV objavljuje sadržaj svog sajta, s koga se preuzimaju tekstovi pravilnika, pod licencom Creative Commons Autorstvo–Nekomercijalno–Bez prerada 3.0 Srbija (CC BY-NC-ND 3.0 RS).
- Sami pravilnici sastavni su deo akata.
- Kopija člana 6. Zakona o autorskom i srodnim pravima koja je pročitana kaže da zakoni i podzakonski akti nisu autorska dela. Ta kopija nije proverena prema važećem tekstu.

Zato repozitorijum čuva parafrazu svakog ishoda s uputom na akt i stranu, dok vlasnik prava ne odluči drugačije. Bukvalan tekst ne ulazi u repozitorijum.

Odluka je zapisana u `data/curriculum/sources.json` (`rule`, `evidence`, `acts`). Svaku parafrazu je sa značenjem izvora uporedio čitalac koji je nije pisao; to nije nastavnik. Nijedna komanda ne proverava kako je parafraza napisana; alat proverava samo da ishod postoji i da je pokriven temom; strana stoji uz ishod kad je poznata.

## 8. Kako se proverava pokrivenost

Pokrivenost se proverava u oba smera, komandom `python3 -m zg validate`:

- Svaka tema navodi bar jedan ishod koji stvarno postoji u izdanju (`V7-topic-without-outcome`, `V7-outcome-missing`).
- Tematska celina teme (`unit`) jeste tema bar jednog izdanja koje tema navodi (`V7-topic-unit`).
- Svaki ishod svakog izdanja ili pokriva bar jedna tema, ili je upisan u `data/curriculum/unmapped.json` s razlogom (`V7-outcome-unmapped`).
- Unos u `unmapped.json` koji više ne treba je greška (`V7-unmapped-stale`).
- Zaglavlje fajla izdanja mora odgovarati svom imenu (`V7-edition-grade`).

Koliko temu pokriva ishod kaže polje `match`: `exact` znači da tema pokriva ceo ishod, a `partial` da pokriva deo. To je procena autora teme; alat proverava samo da je vrednost jedna od te dve.

`python3 -m zg report` ispisuje po razredu koliko ima tema, grana, zadataka i ishoda. Na stranici teme na sajtu ishodi su grupisani po izdanju koje tema navodi i pokazuju svoj tekst, id i stranu kad je poznata, i da li ga tema pokriva celog ili delimično.

## 9. Zvanična mesta

- ZUOV: `https://zuov.gov.rs/`
- Pravno-informacioni sistem: `https://pravno-informacioni-sistem.rs/`
- Institut za vrednovanje: `https://ceo.edu.rs/`

## Šta još nije upisano

U trenutku pisanja, 7. decembra 2026, u `data/curriculum/math/` stoji deset fajlova: po jedno izdanje za svih osam razreda i po drugo izdanje za 1. i 5. razred (`g1-2027`, `g5-2027`), s temama programa i ishodima upisanim po pravilu parafraze, uz uputu na akt. U `data/curriculum/sources.json` stoje unosi za svih devet akata: sedam programa koji važe u 2026/27 (5. i 6. razred dele isti pravilnik) i dva pravilnika o izmenama iz Prosvetnog glasnika 1/2026.

Trenutno stanje sadržaja stoji u podacima i alat ga proverava pri svakoj gradnji:

<!-- zg:content -->
U podacima: 237 tema, 363 grane i 950 zadataka; teme su upisane za sve razrede.
<!-- /zg:content -->

Svaki ishod izdanja `g1-2026` do `g8-2026` pokriva bar jedna tema. Izdanja `g1-2027` i `g5-2027` upisana su i mapirana (vidi §2): 135 njihovih ishoda — pretežno ciklusnih — ima razlog zašto ih nema tema u `unmapped.json`, jer se realizuju kroz razrede 2–4, odnosno 6–8, za koje program po razredima za 2027/28. do sada nije objavljen. Koje je sadržaj još bez tema, kaže i `python3 -m zg status` (`outcomes_without_topic`).

Svaku parafrazu je alat uporedio s izvornikom i nije našao preuzete nizove reči, a čitalac koji nije pisao izdanje čita značenje naspram izvornika. To nije nastavnik.
