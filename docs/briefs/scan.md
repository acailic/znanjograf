# Uputstvo: sken odgovora vidljivog u tekstu

Ovo je uputstvo za čitaoca koji presuduje kandidatima skena „odgovor u tekstu“. Alat upisani odgovor poredi po vrednosti: zadatak čiji je tačan odgovor broj koji već stoji u tekstu ili u natpisu slike može se proći prepisivanjem, a dijagnostika takav odgovor računa kao jak dokaz znanja i na njemu izvodi da učenik zna temu i sve prethodne. Isto važi i za zadatak s ponudama čija tačna ponuda stoji u samom pitanju. Skener samo nađe kandidate; on ne zna da li je taj broj odgovor koji se vidi na prvi pogled ili samo podatak koji učenik ipak mora da umesti. To sudiš ti — s odgovorom pred sobom, jer ovaj prolaz nije slep.

Radi iz korena repozitorijuma. Ne koristi `git`. Ne menjaj nikakav fajl osim svog fajla s nalazima.

## Šta dobijaš

Naredba

```
python3 -m zg scan --grade <R> --out _work/blind/g<R>-scan.json
```

ispisuje `kandidata: <n>` i upisuje list `_work/blind/g<R>-scan.json`, JSON oblika `{"grade": <R>, "items": [...]}`. Sa `--stale` list nosi samo zadatke promenjene od poslednjeg slepog prolaza (kapija „blind-solve“ u evidenciji); bez `--out` list se ispisuje na standardni izlaz.

Svaka stavka niza `items` je jedan kandidat:

- `id`, `level`, `topic` — oznaka, nivo i tema zadatka;
- `prompt` — tekst zadatka (formula u `$…$`, LaTeX);
- `figure` — `null`, ili opis slike: `alt` je ono što slika pokazuje, a ostala polja su podaci s kojih je slika nacrtana;
- `choices` — ponude `{"id": "a", "text": "…"}`, ili prazan niz kad se upisuje broj;
- `answer`, `check`, `explanation` — odgovor, račun i objašnjenje: vidiš ih, jer sudiš s odgovorom pred sobom;
- `where` — gde je skener našao odgovor: `"prompt"` (u tekstu zadatka), `"figure"` (u nekom natpisu slike, na primer `alt`) ili oboje.

Kod zadataka s ponudama kandidat je onaj čiji tekst tačne ponude, sređen po belinama, stoji u tekstu zadatka; kod zadataka gde se upisuje broj — onaj čija se vrednost računa (`check`) poklapa s nekim brojem iz teksta ili natpisa slike.

Po potrebi čitaj i ostale zadatke iste teme (`data/math/g<R>/questions.json`), temu (`data/math/g<R>/topics.json`) i uputstvo za jezik i zapis (`docs/autorski-vodic.md`), da bi znao šta zadatak zaista ispituje.

## Kako sudiš, zadatak po zadatak

Zamisli učenika koji uopšte ne zna temu. Može li da upiše tačan odgovor tako što će prepisati broj iz teksta ili iz slike, ili da pogodi jer je odgovor očigledan „izbor“ (jedini broj koji zadovoljava neko lakše pravilo, najveći ili srednji od navedenih, ponuda koju pominje samo pitanje)? Za svaki kandidat upiši jednu od tri vrednosti:

- `"copy"` — može: učenik koji ne zna temu dolazi do tačnog odgovora prepisivanjem ili pogađanjem bez znanja teme.
- `"borderline"` — graničan slučaj: odgovor je jedan od dva ili tri broja iz teksta (pogodak 1/2 ili 1/3) i može se prepoznati bez znanja teme, ili je zadatak osnovni i po prirodi „izaberi jedan od navedenih“ (na primer „Koji je od brojeva 7, 4 i 2 neparan?“).
- `"fine"` — broj ili tekst jeste tu, ali učenik ipak mora da zna pravilo da bi znao da je baš to odgovor.

Budi pošten u oba pravca: nemoj da izmišljaš nalaze da bi lista bila duža, ali nemoj ni da ih štediš. Zadatak nižeg razreda često mora da bude kratak i s malim brojevima; „izbor od navedenih“ u osnovnom zadatku je graničan slučaj, a ne ozbiljan nalaz.

## Šta upisuješ

Fajl `_work/blind/g<R>-scan-findings.json` je JSON objekat: ključ je `id` kandidata s lista, vrednost je objekat oblika

```json
{"id": "copy", "note": "jedna do dve rečenice: kako učenik koji ne zna temu dolazi do odgovora"}
```

gde `id` nosi presudu (`"copy"`, `"borderline"` ili `"fine"`), a `note` objašnjava zašto. Za svaki kandidat s lista upiši po jedan unos.

## Red rada

Idi razred po razred, po redosledu `id`-jeva. Prvo presudi, pa tek onda razmišljaj o ispravci. Upiši fajl posle pet-šest zadataka i dopunjuj ga. Na kraju pročitaj fajl i proveri da je ispravan JSON i da ima tačno onoliko ključeva koliko ima stavki na listu.

## Završni izveštaj (kratko)

Broj kandidata po presudi; svi nalazi `"copy"` po jednom redu; za svaki `"copy"` i `"borderline"` u jednoj rečenici šta predlažeš. Najbolja ispravka menja podatke ili pitanje tako da odgovor više ne stoji u tekstu, a da zadatak i dalje ispituje isto, na istom nivou, jezikom tog razreda (na primer: promeni brojeve u tekstu, ili traži drugi deo istog zadatka, pa prilagodi objašnjenje i račun).
