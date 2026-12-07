# Kako doprineti

Hvala što želite da pomognete. Znanjograf je otvoren: kod je pod [MIT licencom](LICENSE), a podaci pod [CC BY 4.0](LICENSE-DATA).

## Prijavite grešku

Najkorisniji doprinos nastavnika i roditelja je prijava greške. Na svakoj temi na sajtu ima dugme „Prijavi grešku“ koje samo otvori obrazac s popunjenom oznakom. Obrazci: [greška u zadatku](https://github.com/acailic/znanjograf/issues/new?template=pogresan-zadatak.yml), [greška u temi ili grani](https://github.com/acailic/znanjograf/issues/new?template=pogresna-tema.yml).

Prijava greške u zadatku znači da zadatak pada na slepom prolazu dok se ne ispravi.

## Pregled nastavnika

1. Na sajtu otvorite `pregled/`, izaberite razred i odštampajte list. List sadrži teme, prethodne teme, ishode, zadatke i odgovore; uz svaku temu ostavite oznaku i primedbe.
2. Za svaku pregledanu temu upišite zaseban zapis:

```
python3 -m zg review add --topic mat-sabiranje-do-20 --name "Ime ili inicijali" --role "nastavnik matematike" --date 2026-11-30 --note "Primedba, ako je ima."
```

Pregled se javno objavljuje u repozitorijumu. Ime upišite samo uz saglasnost osobe; prihvatljivi su i njeni inicijali. Datum je dan pregleda u obliku `YYYY-MM-DD`. Postojeći zapis alat čuva dok ga izričito ne zamenite opcijom `--replace`.

## Dodajte ili ispravite sadržaj

1. Pročitajte [autorski vodič](docs/autorski-vodic.md) i [format podataka](docs/format-podataka.md).
2. Napravite granu i izmenite fajlove u `data/`.
3. Pokrenite proveru:

```
python3 -m zg validate
python3 -m zg verify
python3 -m zg lint
```

Sve tri komande moraju završiti sa `OK`. Ne slabite proveru da bi sadržaj prošao; ispravite sadržaj.

4. Otvorite povlačenje (`pull request`). Automatska provera pokreće sve kapije.

## Razvijajte alat ili sajt

Potrebni su Python 3.12 ili noviji i Node 22 ili noviji. Bez pip zavisnosti i bez build-a za JavaScript.

```
python3 -m zg all        # sve kapije
node --test "tests/node/**/*.test.js"  # motor, slike, raspored, formule
python3 -m zg serve      # sajt na http://127.0.0.1:8765/
```

## Prolaz kroz sajt u pregledaču

Automatska provera pokreće pravi pregledač (Chromium preko Playwright-a) protiv izgrađenog sajta i živi u `tests/e2e/`; nikad nije deo `zg all` ni kapije posla `check`. Lokalno:

```
cd tests/e2e
npm install                          # jedina razvojna zavisnost; koren nema package.json
npx playwright install chromium
python3 -m zg build                  # svež izgrađen sajt
npx playwright test                  # proba sama podigne server (python3 -m zg serve, port 8791)
```

Provera vodi skriptovanog đaka — istog kakvog koriste Node testovi motora — kroz celu putanju (početna, dijagnostika, rezultat, sveska za vežbanje, plan) na oba pisma, proverava da konzola nema grešaka i da nijedna strana nema horizontalno prelivanje pri širini od 360 px, i drži se privatnih pravila: deljena veza i demo režim ništa ne upisuju u pregledač, a „Obriši istoriju“ briše svih sedam ključeva. U CI-u to je poseban posao `e2e`; objava sa maina ne kreće dok on ne prođe.

Pravila za rad u repozitorijumu su u [AGENTS.md](AGENTS.md).

## Dnevnik promena i dokaz za izmenu

Svaka izmena sadržaja dobija unos u [dnevniku promena](CHANGELOG.md): šta je promenjeno, koliko, i kako je provereno. Ukupna stanja ne upisujte ručno; tabelu u README-u piše alat.

Uz izmenu recite odakle znate ono što ste upisali:

- **zadatak** — račun koji se može proveriti, ili ukazanje na mesto gde tekst ostavlja dva odgovora;
- **ishod programa** — akt, stranu i datum provere (pravilo je u `data/curriculum/sources.json`);
- **grana** — rečenica razloga i jačina: protivni test iz [autorskog vodiča](docs/autorski-vodic.md), odeljak 3.

Ako ne možete da nađete izvor, nemojte da ga izmišljate: to napišite u prijavi.

## Izdanja podataka

Izdanje se pravi tagom `vGGGG.MM.DD` (drugo izdanje istog dana `vGGGG.MM.DD.1`). Tag sme da ide samo kad `python3 -m zg status` ne pokazuje nijedan zastareo zapis i kad je `python3 -m zg all` zelen. Radni tok na tag gradi sajt, pravi zip i objavljuje ga; `CITATION.cff` ne nosi verziju, jer je nosi ime izdanja.

## Pomoć veštačke inteligencije

Sadržaj i alat ovog projekta do sada su pisali AI modeli. Ako je i vaš doprinos nastao uz pomoć modela, napišite to u opisu povlačenja, zajedno s time kako ste proverili ono što je model napisao. To nije mana doprinosa; skrivanje jeste.

## Licenca doprinosa

Slanjem izmene pristajete da vaš kod bude pod MIT licencom, a podaci koje ste napisali pod CC BY 4.0.

## Šta ne možemo da primimo

- Sadržaj preuzet iz udžbenika, zbirki zadataka ili tuđih baza. Pišite svoje zadatke.
- Tekst programa koji nije prošao pravilo zabeleženo u `data/curriculum/sources.json`.
