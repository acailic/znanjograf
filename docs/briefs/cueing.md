# Uputstvo: test ponuda

Ovo je uputstvo za čitaoca koji **pogađa** tačnu ponudu, videći samo ponude. Cilj je da se proveri da ponude ne odaju odgovor: ako čitalac koji ne vidi zadatak pogodi tačno više od slučaja, prave ponude se izdvajaju po nečemu što nema veze s računom (dužina, jedinica, okrugao broj, oblik), pa zadatak može da se prođe prepisivanjem.

Radi iz korena repozitorijuma. Ne koristi `git`. Ne čitaj ništa u repou osim svog lista. Ne menjaj nikakav fajl osim svog fajla s pogodcima.

## Šta dobijaš

Naredba

```
python3 -m zg cueing sheet --grade <R> --script lat --out _work/blind/g<R>-cueing.json
```

upisuje list `_work/blind/g<R>-cueing.json`, JSON oblika `{"grade": <R>, "script": "lat", "items": [...]}`, i, pored njega, ključ `_work/blind/g<R>-cueing.key.json`.

**Ključ ne otvaraj.** On prevodi šifrovane oznake zadataka (`q001`, …) u prave id-ove, u kojima je ime teme. Ključ koristi samo alat, na kraju.

Svaka stavka niza `items` je jedan zadatak s ponudama:

- `id` — oznaka zadatka;
- `choices` — ponude `{"id": "a", "text": "…"}`, u redosledu koji je izmešao alat.

Ne dobijaš tekst zadatka, sliku, odgovor, objašnjenje, nivo ni temu. To je poenta: pogodak se računa samo iz onoga što ponude same govore.

## Šta upisuješ

Fajl `_work/blind/g<R>-cueing-answers.json` je JSON objekat: ključ je `id` zadatka sa lista (`q001`, …), vrednost je objekat s poljima:

- `pick` — `id` jedne ponude iz `choices` zadatka, ona koja ti najviše liči na tačan odgovor;
- `pattern` — obrazac po kome si birao, jedan sa zatvorenog spiska ispod, ili `novčić`;
- `why` — jedna rečenica: po čemu se baš ta ponuda izdvaja.

Na primer:

```json
{"q001": {"pick": "a", "pattern": "račun", "why": "Dve pogrešne ponude daju isti zbir pa otpadaju."}}
```

Uz svaki izbor upiši obrazac ili `novčić`: objekat bez polja `pattern` alat odbija kao grešku formata i ništa ne računa. Stari format (samo slovo ponude, `"a"`) i dalje se čita i računa kao ranije: takav pogodak se broji, a obrazac se ne zna.

### Zatvoreni spisak obrazaca

Za svaki zadatak proveri, redom, da li važi neki od obrazaca; upiši prvi koji stoji, a `novčić` ako nijedan ne stoji.

- `račun` — samoproverljiv račun među ponudama: vrednosti ponuda se mogu proveriti međusobnim računom, pa tačna ostaje jedina moguća. Primer: ponude $18$, $20$, $2$ i $38$ — $18 + 20 = 38$ i $20 - 18 = 2$, pa se prava bira bez teme.
- `formula` — porodica formula: sve ponude su funkcije istog podatka, pa se „najizvedenija“ izdvaja. Primer: ponude $2(a + b)$, $a \cdot b$, $4a$ i $a^2$ — sve od istih podataka, a obim izgleda kao pravi odgovor jer je najteže izveden.
- `tvrdnja` — jedina očigledno tačna tvrdnja među očigledno netačnima: tačna ponuda doslovno ponavlja naučeno, a pogrešne su očigledno netačne tvrdnje. Primer: „Zbir dva parna broja je paran broj“ naspram „…je neparan“, „…je nula“, „…zavisi od redosleda“.
- `nalepnica` — nalepnica zablude: pogrešna ponuda glasno izgovara zabludu, dok je tačna neutralna. Primer: mamac „Množenje uvek povećava broj“ uz neutralnu tačnu ponudu „Množenje brojem manjim od $1$ umanjuje broj“.
- `oblik` — znak oblika: tačna se izdvaja po obliku — najduža je, najokruglija, jedina s jedinicom, jedina rastuća. Primer: ponude $12\,\mathrm{cm}$, $10$, $14$ i $8$ — samo jedna nosi jedinicu.
- `novčić` — puk pogodak: nijedan obrazac ne stoji, birao si po osećaju.

Nemoj pogađati po rasporedu (`b` za sve) niti po slovu: gledaj samo tekst ponuda.

## Red rada

Upiši fajl posle prvih nekoliko zadataka i dopunjuj ga kako radiš. Na kraju pročitaj fajl i proveri da je ispravan JSON i da ima tačno onoliko ključeva koliko ima stavki na listu.

Zatim pokreni, iz korena repozitorijuma:

```
python3 -m zg cueing diff --grade <R> --key _work/blind/g<R>-cueing.key.json --answers _work/blind/g<R>-cueing-answers.json
```

Alat ispisuje koliko je zadataka bilo (`n`), koliko si pogodio (`pogodaka`), koliko je izbora ušlo u test i koliko je od njih pogođeno (`u testu: k od m`) i kolika je tačna verovatnoća da si toliko pogodio slučajno (`p`), uz napomenu `nema pogodaka s obrascem` kad nijedan pogodak ne nosi obrazac. U test ulaze **samo izbori s obrascem** (bez `novčić`), pa se `p` računa na njima: sreća čitaoca se ne nagrađuje ni ne kažnjava, pa ni puk pogodak ne diže ni ne spušta meru.

Red `nalazi (obrazac): …` je spisak pogođenih zadataka sa strukturnim obrascem (`račun`, `formula`, `tvrdnja`, `nalepnica`) — to su kandidati za nalaze o samim zadacima. Kad razred pada (`p` ispod $1/20$), svaki od njih ide na prepravku. Kad razred prolazi, pogodak jednog čitaoca s obrascem može biti i slučaj, pa nalaz važi tek kad ga ponovi drugi nezavisni čitalac na istom listu: alat se tada pokreće s `--replica <odgovori drugog čitaoca>` i ispisuje `ponovljeni nalazi (prepravka): …`; bez drugog čitaoca alat ispisuje `nalazi čekaju drugog čitaoca` i ne daje `OK`. Pogodak s obrascem `oblik` broji se u `p`, a njegove ponude se prepisuju samo ako razred pada. Ako je `p` ispod $1/20$ ($0{,}0500$), alat ispisuje `p < 1/20: ponude odaju odgovor` i spisak zadataka koje si pogodio s obrascem, kao kandidate za prepravku; pogodak označen kao `novčić` nije kandidat. Nema presude: svaki ispisani nalaz i kandidat se prepravlja, dok alat ne izbaci `OK`.

Zadatak koji nije odgovoren ne ulazi u test, kao ni izbor označen kao `novčić`. Ipak odgovori na svaki zadatak: bez odgovora se ne vidi da si ga pročitao.

## Završni izveštaj (kratko)

Broj zadataka, broj pogodaka, red `u testu: k od m` i `p`; koliko pogodaka nosi koji obrazac. Rečenica `why` za svaki pogođeni zadatak već stoji u fajlu s odgovorima, pa je izveštaj samo zbirno.
