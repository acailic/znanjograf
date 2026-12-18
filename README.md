# Znanjograf

[![CI](https://github.com/acailic/znanjograf/actions/workflows/ci.yml/badge.svg)](https://github.com/acailic/znanjograf/actions/workflows/ci.yml)
[![Sajt](https://img.shields.io/badge/sajt-znanjograf.com-2ea44f)](https://znanjograf.com/)
[![Kod: MIT](https://img.shields.io/badge/kod-MIT-blue)](LICENSE)
[![Podaci: CC BY 4.0](https://img.shields.io/badge/podaci-CC%20BY%204.0-lightgrey)](LICENSE-DATA)
[![Python 3.12+](https://img.shields.io/badge/python-3.12%2B-3776ab)](https://www.python.org/)
[![Citiranje](https://img.shields.io/badge/citiranje-CITATION.cff-orange)](CITATION.cff)

Dijagnostički graf znanja iz matematike za osnovnu školu u Srbiji (1–8. razred): teme, veze koje kažu šta treba znati pre čega, banka zadataka i dijagnostika koja od izabrane teme odlazi unazad dok ne nađe najverovatnije mesto gde je znanje puklo.

**[Otvori sajt →](https://znanjograf.com/)** · [Mapa znanja](https://znanjograf.com/mapa/) · [Dijagnostika](https://znanjograf.com/dijagnostika/) · [Pregled razreda](https://znanjograf.com/razred/) · [O projektu](https://znanjograf.com/o-projektu/) · [Prijavi grešku](https://github.com/acailic/znanjograf/issues/new/choose) · [README na ćirilici](README.cir.md)

[![Početna strana Znanjografa: naslov „Gde je zapelo u matematici?“ iznad ploče sa lancem tema](docs/images/pocetna.png)](https://znanjograf.com/)

Sajt radi u pregledaču, bez naloga i bez instalacije, na latinici i na ćirilici.

> **Status: rana verzija.** Alat, motor dijagnostike i sajt su napravljeni i provereni testovima. Teme s zadacima upisane su za 1–8. razred (tabela ispod). Sadržaj pišu AI modeli i dok ga nastavnik ne pregleda, treba ga čitati kao nacrt.

## Kako radi

1. **Mapa znanja** pokazuje teme i veze među njima. Čvrsta veza znači „ovo treba da znaš pre onoga“; meka veza znači „ovo pomaže“.
2. **Dijagnostika** kreće od teme ili od celog razreda. Za svaku temu prvo pita teže pitanje, a ako ga dete promaši, lakše. Tema koju dete ne reši ni uz lakše pitanje smatra se rupom; tada dijagnostika ide unazad po čvrstim vezama i pita šta je pre nje, dok ne dođe do najdublje teme koju dete ne zna. Šta dete očito zna, ne pita se ponovo.
3. **Rezultat** je trag, a ne ocena: gde je znanje najverovatnije puklo, koje zadatke je dete promašilo i kojim redosledom popravljati, od najnižeg razreda naviše.

Detaljno, s računatim primerom: [Dijagnostika: kako radi](docs/dijagnostika.md).

## Kako izgleda

| Mapa znanja | Dijagnostika |
|---|---|
| [![Mapa znanja: izabrana tema sa svojom okolinom u grafu](docs/images/mapa.png)](https://znanjograf.com/mapa/) | [![Dijagnostika: pitanje demo probe sa poljem za odgovor](docs/images/dijagnostika.png)](https://znanjograf.com/dijagnostika/) |

## Šta je u repozitorijumu

- `data/` — sav sadržaj u običnom JSON-u: nastavni program po razredima, teme, veze, zadaci, pravila provere.
- `zg/` — alat koji čita `data/`, proverava ga, gradi sajt i održava evidenciju pregleda. Samo standardna biblioteka Pythona.
- `site/` — sajt bez frejmvorka: običan HTML, CSS i ES moduli, s KaTeX-om za formule; JavaScript se ne pakuje ni prevodi.
- `docs/` — dokumentacija za nastavnike, autore sadržaja i programere.
- `tests/` — testovi alata (Python) i motora dijagnostike (`node`).

## Stanje sadržaja

Ovu tabelu ispisuje alat (`python3 -m zg report --write`); brojevi u njoj su ono što stvarno stoji u `data/`.

<!-- zg:stats -->
| Razred | Ishodi programa | Teme | Grane | Čvrste | Meke | Zadaci |
|---|---|---|---|---|---|---|
| 1. razred | 123 | 37 | 51 | 0 | 51 | 148 |
| 2. razred | 24 | 25 | 36 | 0 | 36 | 100 |
| 3. razred | 27 | 28 | 43 | 3 | 40 | 112 |
| 4. razred | 23 | 24 | 39 | 2 | 37 | 96 |
| 5. razred | 156 | 35 | 45 | 0 | 45 | 142 |
| 6. razred | 17 | 35 | 63 | 3 | 60 | 140 |
| 7. razred | 19 | 30 | 46 | 3 | 43 | 120 |
| 8. razred | 11 | 23 | 40 | 1 | 39 | 92 |
| Ukupno | 400 | 237 | 363 | 12 | 351 | 950 |
<!-- /zg:stats -->

„Ishodi programa“ su ishodi nastavnog programa upisani u repozitorijum. Tema sme da stoji samo s bar dva osnovna i dva standardna zadatka, a odgovor svakog zadatka alat posebno izračuna i poredi s upisanim; ako se ne poklapa, provera pada.

## Preuzimanje podataka

Svako izdanje podataka je jedan zip na [stranici izdanja](https://github.com/acailic/znanjograf/releases): u njemu su izvor iz `data/`, spremljeni paketi u oba pisma i `PODACI.md` s brojevima i stanjem provera. Verzija ima oblik `vGGGG.MM.DD`, a drugo izdanje istog dana dodaje `.N`. Prvo izdanje se objavljuje kada nijedan zapis u evidenciji provera ne bude zastareo.

Isti sadržaj dostupan je i kroz sajt: svaka tema ima svoju stranicu pod `/tema/` (na latinici i na `/cir/tema/`), a `sitemap.xml` nabraja sve stranice oba pisma.

## Kako se pokreće

Potrebni su Python 3.12 ili noviji i `node` 22 (samo za testove motora); ništa se ne instalira.

```sh
python3 -m zg build            # gradi sajt u _site/, u oba pisma
python3 -m zg serve            # služi ga na http://127.0.0.1:8765/ i gradi nanovo pri svakoj izmeni
python3 -m zg all              # sve provere: sadržaj, odgovore, notaciju, tabelu i ažurnost izgradnje

python3 -m unittest discover -s tests -q     # testovi alata
node --test "tests/node/**/*.test.js"         # testovi motora dijagnostike
```

## Brzi početak za programere

Izvor je u `data/`; sajt ga ne čita, nego pakete koje izgradnja pravi u `_site/podaci/`. Sva polja su opisana u [Formatu podataka](docs/format-podataka.md); poslednja kolona navodi odeljak tog dokumenta.

| Fajl | Šta sadrži | Gde su polja opisana |
|---|---|---|
| `data/math/gN/topics.json` | teme jednog razreda, redom iz programa | odeljak 3 |
| `data/math/gN/edges.json` | grane čija je zavisna tema u tom razredu | odeljak 4 |
| `data/math/gN/questions.json` | zadaci tema tog razreda | odeljak 5, polja u 5.1 |
| `data/curriculum/math/<izdanje>.json` | teme i ishode nastavnog programa jednog razreda | odeljak 9 |
| `_site/podaci/index.lat.json` | `subject`, `name`, `grades`, `areas`, `topics` (niz `{id, grade, area, unit, kind, name}`), `edges` (niz `[topic, requires, strength]`), `aliases`, `units`, `counts` | odeljak 18 |
| `_site/podaci/gN.lat.json` | `topics` po id-u teme (`summary`, `mastery`, `curriculum`, `review`) i `questions` po id-u zadatka (`level`, `type`, `prompt`, `answer`, `explanation`), uz `choices` i `figure` kad ih zadatak ima i `answerRational` za numeričke zadatke | odeljak 18 |
| `_site/podaci/ishodi/<izdanje>.lat.json` | `themes` i `outcomes` nastavnog programa jednog razreda | odeljak 18 |

- `N` u `gN` je razred, a `<izdanje>` je `gN-YYYY`: `g1-2026` je program 1. razreda koji važi u 2026/27.
- Ćirilični pandan svakog paketa ima nastavak `.cyr.json` i stoji u `_site/cir/podaci/`. Tekstovi su u njemu na ćirilici, a id-jevi, vrednosti nabrajanja (`numeric`, `choice`, `basic`, `standard`, `hard`, `soft`) i polja `answer`, `round_to`, `points_to` ista su kao u latinici.
- `answerRational` je odgovor numeričkog zadatka kao skraćen razlomak `[numerator, denominator]`, s oba dela kao tekst (`answer` `"5/10"` postaje `["1", "2"]`); kod odgovora koji se zaokružuje stoji zaokružena vrednost.

Zadatak u paketu nema polje `topic`: id mu je `<id teme>-q<n>`, pa se tema dobija odbacivanjem tog nastavka (u sajtu `topicOfQuestion` iz `site/js/data.js`). Najkraće učitavanje, bez biblioteka, u `<script type="module">` na početnoj stranici koju služi `python3 -m zg serve`:

```html
<script type="module">
  const uzmi = (f) => fetch("podaci/" + f).then((odgovor) => odgovor.json());
  const indeks = await uzmi("index.lat.json");   // topics: niz {id, grade, area, unit, kind, name}
  const paket = await uzmi("g1.lat.json");       // topics, questions: objekti po id-u
  const tema = indeks.topics.find((t) => t.grade === 1);
  const zadaci = Object.entries(paket.questions)  // id zadatka je <id teme>-q<n>
    .filter(([id]) => id.replace(/-q\d+$/, "") === tema.id)
    .map(([id, zadatak]) => ({ id, ...zadatak }));
  console.log(tema.name, paket.topics[tema.id].summary, zadaci.map((z) => z.prompt));
</script>
```

**Šta je upisano.** Tabela „Stanje sadržaja“ gore u ovom README-u daje brojeve po razredu, a `python3 -m zg status` iste brojeve ispisuje kao JSON, uz koliko je zapisa po razredu provereno, a koliko zastarelo.

## Dokumentacija

- [Program: odakle dolazi sadržaj](docs/program.md) — koji akt važi za koji razred i kako se to zapisuje.
- [Format podataka](docs/format-podataka.md) — oblik svakog fajla u `data/`, jezik za proveru odgovora i spisak svih pravila provere.
- [Dijagnostika: kako radi](docs/dijagnostika.md) — motor, redosled pitanja, presuda, rezultat.
- [Poznata ograničenja](docs/poznata-ogranicenja.md) — šta mašina proverava, a šta ne može da vidi.
- [Pristupačnost](docs/pristupacnost.md) — šta je na sajtu provereno za tastaturu i čitača ekrana, a šta nije.
- [Autorski vodič](docs/autorski-vodic.md) — kako se pišu teme, veze i zadaci.
- [Specifikacija dizajna](docs/superpowers/specs/2026-11-26-znanjograf-design.md).

## Šta Znanjograf nije

- **Nije zvaničan** ni povezan sa Ministarstvom prosvete. Ako se sadržaj ne slaže s aktom, važi akt.
- **Nije ocena.** Rezultat dijagnostike je trag za razgovor s detetom; ne zamenjuje nastavnikov uvid.
- **Nije kalibrisan na stvarnoj deci.** Niko nije merio kako deca odgovaraju na ove zadatke.

Ostalo, bez uljepšavanja, stoji u [Poznatim ograničenjima](docs/poznata-ogranicenja.md).

## Kako se učestvuje

Pogrešan zadatak, pogrešna tema ili veza, predlog: počinje se od [obrazaca za prijavu](https://github.com/acailic/znanjograf/issues/new/choose). Pravila za izmene su u [CONTRIBUTING.md](CONTRIBUTING.md).

## Licenca

- Kod (alat i sajt): [MIT](LICENSE).
- Podaci (teme, veze, zadaci, ishodi programa): [CC BY 4.0](LICENSE-DATA).
- Formule prikazuje [KaTeX](https://katex.org/), pod MIT licencom.
- Posete broji [GoatCounter](https://www.goatcounter.com/); njegova skripta je pod ISC licencom i servira se sa sajta.

## Citiranje

Ako koristite Znanjograf u svom radu, podaci za citiranje su u [CITATION.cff](CITATION.cff); GitHub iz njega pravi APA i BibTeX zapis (dugme za citiranje u bočnoj traci repozitorijuma).

## Poreklo

Zamišljeno po uzoru na [`druge adaptivne grafove znanja`](https://github.com/xiaoyang111222/cn-math-taxonomy) i slicne, kao nezavisna implementacija za nastavni program Republike Srbije; ništa iz tog repozitorijuma nije preneto.

Teme su vezane za nastavne programe koji važe u školskoj 2026/27. godini. Tekstovi ishoda u repozitorijumu su parafraza s uputom na akt i stranu, a ne bukvalan tekst akta; zašto, i odakle se tekstovi preuzimaju, objašnjava [Program](docs/program.md).
