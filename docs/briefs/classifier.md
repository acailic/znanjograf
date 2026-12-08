# Uputstvo: slepi klasifikator

Ovo je uputstvo za čitaoca koji ocenjuje zadatke Znanjografa **bez etiketa**. Cilj je da se proveri da li se iz samog teksta zadatka vidi kojoj temi pripada, kog je nivoa i koji je najniži razred koji ga razume. Ako se to ne vidi, etiketa počiva na reči autora, a ne na zadatku.

Radi iz korena repozitorijuma. Ne koristi `git`. Ne čitaj ništa u repou osim svog lista i kataloga koji je u njemu. Ne menjaj nikakav fajl osim svog fajla s etiketama.

## Šta dobijaš

Naredba

```
python3 -m zg classify sheet --grade <R> --script lat --out _work/blind/g<R>-classify.json
```

upisuje list `_work/blind/g<R>-classify.json`, JSON oblika `{"grade": <R>, "script": "lat", "catalog": [...], "items": [...]}`, i, pored njega, ključ `_work/blind/g<R>-classify.key.json`.

**Ključ ne otvaraj.** On prevodi šifrovane oznake zadataka (`q001`, `q002`, …) u prave id-ove, u kojima je ime teme. Zato su oznake na listu šifrovane: ni iz oznake ne sme da se vidi tema. Ključ koristi samo alat, na kraju.

`catalog` je katalog tema: za svaku temu do tog razreda (`id`, `grade`, `name`, `summary`). Temu imenuješ njenim `id`-om iz kataloga.

Svaka stavka niza `items` je jedan zadatak:

- `id` — oznaka zadatka;
- `prompt` — tekst zadatka (formula u `$…$`, LaTeX);
- `figure` — `null`, ili opis slike: `alt` je ono što slika pokazuje, a ostala polja su podaci s kojih je slika nacrtana;
- `choices` — prazan niz (upisuje se broj), ili ponude `{"id": "a", "text": "…"}`.

Ne dobijaš odgovor, objašnjenje, nivo ni temu. Poenta je upravo to: etiketa mora da se može iščitati iz onoga što si dobio.

## Šta upisuješ

Fajl `_work/blind/g<R>-classify-answers.json` je JSON objekat: ključ je `id` zadatka sa lista (`q001`, …), vrednost je objekat sa poljima:

- `topic` — `id` teme iz kataloga koju zadatak, po tvom čitanju, ispituje. Ako se dvoumiš između dve teme, upiši onu koju zadatak pre svega ispituje, a drugu pominji u `notes`.
- `level` — `"basic"` ili `"standard"`, po definiciji iz [autorskog vodiča](../autorski-vodic.md): osnovni zadatak je gola primena („Koliko je $9 + 5$?“); standardni zadatak ima sastavni deo koji osnovni nema — prevođenje teksta iz života u račun („Mila ima $8$ kuvanica i kupi još $7$…“), više koraka, prenos ili tumačenje. Zadatak iz života s jednim računskim korakom je standardni, ne osnovni: korak prevođenja jeste ono što ga razlikuje od golog računa. Izuzetak su teme čija je građa sam tekstualni zadatak („Zadaci sa …“, „Zadaci izrazom …“, „Zadaci jednačinom …“) ili konstrukcija opisana rečima („Konstrukcija …“): ako upišeš takvu temu, prevođenje teksta ne podiže nivo, jer bez teksta zadatak toj temi ne bi pripadao. U njima je osnovni zadatak onaj čiji se tekst prevodi pravo u jedan poznat račun, formulu ili izraz, ili u dva koraka koja tekst navodi redom kojim se računaju, sa podacima u jedinicama u kojima se računa; standardni traži još nešto: međuveličinu koju tekst ne daje, podatke iz tabele ili slike, pretvaranje jedinica, rešavanje jednačine ili nejednačine, zaokruživanje po smislu ili zbir više delova. Pravilo je u odeljku 4 autorskog vodiča.
- `grade` — najniži razred (ceo broj od 1 do 8) čiji učenik razume reči i način postavljanja zadatka, makar još nije radio građu. Nije razred teme: meri samo razumljivost teksta.
- `notes` — po želji, jedna rečenica o svemu što na zadataku ne valja (tema se ne vidi iz teksta, nivo nije jasan, reč koje ciljani razred još ne zna, gramatička greška).

Odgovori na svaki zadatak s lista.

## Red rada

Upiši fajl posle prvih nekoliko zadataka i dopunjuj ga kako radiš. Ne čekaj kraj. Na kraju pročitaj fajl i proveri da je ispravan JSON i da ima tačno onoliko ključeva koliko ima stavki na listu.

Zatim pokreni, iz korena repozitorijuma:

```
python3 -m zg classify diff --grade <R> --key _work/blind/g<R>-classify.key.json --answers _work/blind/g<R>-classify-answers.json
```

Alat prevodi šifrovane oznake ključem i ispisuje svaki zadatak koji nije prošao, s pravim id-om i razlogom: `topic` (druka tema), `level` (druka nivo), `grade` (najniži razred viši od razreda teme, ili nije broj od 1 do 8), `missing` (nema odgovora) ili `unknown` (id koji nije zadatak ovog razreda). Nema presude: svaki ispisani zadatak se prepravlja, dok alat ne izbaci `OK`.

## Završni izveštaj (kratko)

Broj označenih zadataka; zadaci kojima si dao drugu temu od one u banci; zadaci čiji je najniži razred viši od razreda teme; i pogreške u jeziku koje si primetio.
