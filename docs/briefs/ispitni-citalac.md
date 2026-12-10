# Uputstvo: čitalac u ulozi nastavnika za mapiranje ispitnih zadataka

Ovo je uputstvo za čitaoca koji proverava vezu zadataka ranijih završnih ispita iz matematike i tema Znanjografa **s odgovorima pred očima**: vidi mapiranje i pita da li bi ga prihvatio nastavnik. Ne bira temu unapred i ne ispituje mapiranje kao protivnički pregledač po uputstvu `ispitni-zadaci.md`; njegov posao je da nađe vezu koja se može braniti, a koju bi nastavnik ipak presudio drugačije, i onu koja po definiciji teme u banci ne važi. Čitalac je AI model, a ne nastavnik; njegove presude evidencija vodi kao njegove.

Radi iz korena repozitorijuma. Ne koristi `git`. Čitaj samo fajlove navedene ispod. Ne menjaj nikakav fajl osim svog fajla s presudama.

## Šta dobijaš

Za paralelnu formu godine (2011–2013.) mesto `<godina>` stoji `<godina>-<n>`: čitaš `data/math/exam-tasks/zavrsni-<godina>-<n>.json`, a presude upisuješ u `_work/ispit/citalac-<godina>-<n>.json`. Obrasci koordinatora (blizanci, izbor jedinice, funkcija, kurs valute, više od dve operacije) stoje na kraju [uputstva za mapere](ispitni-maper.md).

- `data/math/exam-tasks/zavrsni-<godina>.json` za svoje godine — mapiranje koje čitaš: `task` (broj zadatka), `area` (oblast), `level` (`basic`, `medium` ili `advanced`) i `topics` (id-jevi tema, prva je glavna).
- `data/math/exam/zavrsni-2027.json` — pet oblasti testa i teme koje im pripadaju.
- `data/math/g<R>/topics.json` — teme svih razreda: `id`, `grade`, `name`, `summary` i `mastery`. Temu sudite po `summary` i `mastery`, ne po imenu.
- `data/math/g<R>/questions.json` — kad hoćete da vidite šta standardni zadaci jedne teme zaista traže.
- Lokalne kopije testa i ključa: putanje daje koordinator. Kad tekstualni sloj nije čitljiv, čitajte stranicu PDF-a (jedna stranica po pozivu). Kopije su izvan repozitorijuma i ne smeju u njega da uđu.

**Ne prepisujte tekst zadatka ni rešenje** ni u svoj fajl ni u izveštaj. Testovi su delo Zavoda za vrednovanje kvaliteta obrazovanja i vaspitanja; repozitorijum čuva samo pokazivač na test (odluka O3). Kad opisujete zadatak, pišite sopstvenim rečima šta se traži, bez brojeva iz zadatka.

## Šta pitate za svaki zadatak

1. **Glavna tema.** Da li je ona čiji standardni zadaci traže upravo ono što zadatak testa traži? Učenik koji savlada tu temu, s njenim prethodnim temama, ume da reši zadatak; i nijedna druga tema banke nije bliža onome što zadatak pre svega meri.
2. **Sporedne teme.** Svaka sporedna tema stvarno se koristi u rešenju. Ima li u rešenju koraka koji pripada nekoj temi banke, a nije u spisku (najviše tri teme)?
3. **Nastavnički pogled.** Da li bi nastavnik prihvatio vezu? Glavna tema iz 1–4. razreda na završnom ispitu može biti tačna po sadržaju, a nastavnik može da kaže da zadatak meri nešto složenije; dve susedne teme mogu obe da pokrivaju zadatak.
4. **Oblast i nivo** su preneti iz zvanične specifikacije i ne sude se ponovo. Prijavite samo ako zadatak očigledno ne može da stoji u toj oblasti.

## Šta upisujete

Fajl `_work/ispit/citalac-<godina>.json` je JSON lista s po jednim objektom za svaki zadatak fajla, redom:

```json
{
  "task": 7,
  "verdict": "OK" | "NALAZ" | "SPORNO",
  "why": "jedna do dve rečenice sopstvenim rečima, bez teksta zadatka i bez brojeva iz njega",
  "kind": "samo uz NALAZ: TEMA | SPOREDNE | MAPA",
  "topics": ["samo uz NALAZ: predloženi spisak, prva glavna"]
}
```

- `NALAZ`: veza ne važi po definiciji teme u banci. Predlog je obavezan, a uz promenu glavne teme i rečenica zašto postojeća ne važi. `MAPA` je kad je glavna tema tačna, a ne stoji u oblasti zadatka u mapi ispita.
- `SPORNO`: veza se može braniti, ali bi nastavnik mogao drugačije da presudi. Ništa se ne menja; spisak spornih veza ide na ljudski pregled.
- Zadatak za koji nemate šta da kažete dobija `OK` s jednom rečenicom šta zadatak meri.

Nemoj da izmišljate nalaze da bi lista bila duža: tačna veza je dobar ishod i očekuje se za većinu zadataka. Polja koja presuda ne traži izostavite. Id-jevi tema moraju postojati u `data/math/g<R>/topics.json`.

## Red rada

Idite zadatak po zadatak: pročitajte zadatak i ključ, pa mapiranje, pa definicije tema koje su navedene i onih koje bi ste vi izabrali. Upišite fajl posle prvih nekoliko zadataka i dopunjujte ga. Na kraju proverite da je ispravan JSON i da ima tačno onoliko objekata koliko zadataka ima u fajlu godine.

## Završni izveštaj (kratko)

Broj zadataka po presudi za svaku godinu. Za svaki `NALAZ` jedna rečenica i predlog; za svako `SPORNO` jedna rečenica.
