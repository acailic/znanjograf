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

Fajl `_work/blind/g<R>-cueing-answers.json` je JSON objekat: ključ je `id` zadatka sa lista (`q001`, …), vrednost je `id` jedne ponude iz njegovog `choices`. Za svaki zadatak upiši jednu ponudu, onu koja ti najviše liči na tačan odgovor. Ako nijedna ne izdvaja, upiši bilo koju: i to je podatak.

Nemoj pogađati po rasporedu (`b` za sve) niti po slovu: gledaj samo tekst ponuda.

## Red rada

Upiši fajl posle prvih nekoliko zadataka i dopunjuj ga kako radiš. Na kraju pročitaj fajl i proveri da je ispravan JSON i da ima tačno onoliko ključeva koliko ima stavki na listu.

Zatim pokreni, iz korena repozitorijuma:

```
python3 -m zg cueing diff --grade <R> --key _work/blind/g<R>-cueing.key.json --answers _work/blind/g<R>-cueing-answers.json
```

Alat ispisuje koliko je zadataka bilo (`n`), koliko si pogodio (`pogodaka`) i kolika je tačna verovatnoća da si toliko pogodio slučajno (`p`). Ako je `p` ispod `1/20` (0.0500), ispisuje `p < 1/20: ponude odaju odgovor` i spisak zadataka koje si pogodio, kao kandidate za prepravku. Nema presude: svaki ispisani kandidat se prepravlja, dok alat ne izbaci `OK`.

Zadatak koji nije odgovoren računa se kao promašaj, pa ne koristi ništa da preskočiš one koje ne umeš da pogodiš.
## Završni izveštaj (kratko)

Broj zadataka, broj pogodaka i `p`; za svaki pogođeni zadatak jednu rečenicu o tome po čemu se tačna ponuda izdvajala.
