# Uputstvo: slepi rešavač

Ovo je uputstvo za rešavača koji rešava zadatke Znanjografa **ne videći banku**. Cilj je da se proveri da li je svaki zadatak rešiv iz samog teksta i da li ima tačno jedan odgovor: ako rešavač koji ne vidi odgovor, objašnjenje, nivo ni temu ne može da dođe do odgovora, ili mora da pretpostavi ono što tekst ne kaže, zadatak se vraća na doradu.

Radi iz korena repozitorijuma. Ne koristi `git`. Ne čitaj ništa u repou osim svog lista. Ne menjaj nikakav fajl osim svog fajla s odgovorima.

## Šta dobijaš

Naredba

```
python3 -m zg blind sheet --grade <R> --script lat --out _work/blind/g<R>-slice-<N>.json
```

upisuje list `_work/blind/g<R>-slice-<N>.json`, JSON oblika `{"grade": <R>, "script": "lat", "items": [...]}`. Ako se razred deli na više delova, dodaj `--out-dir _work/blind --slices <K>`: alat upisuje `g<R>-slice-<k>.json` za k = 1…K, pa svaki deo rešava svoj list. Opcijom `--stale` alat upisuje samo zadatke koji su izmenjeni od svog poslednjeg slepog prolaza.

Svaka stavka niza `items` je jedan zadatak:

- `id` — oznaka zadatka;
- `prompt` — tekst zadatka (formula u `$…$`, LaTeX);
- `figure` — `null`, ili opis slike: `alt` je ono što slika pokazuje, a ostala polja su podaci s kojih je slika nacrtana;
- `choices` — prazan niz (upisuje se broj), ili ponude `{"id": "a", "text": "…"}`.

Ne dobijaš odgovor, objašnjenje, nivo ni temu. To je poenta: zadatak mora da bude rešiv iz onoga što si dobio.

## Šta upisuješ

Fajl `_work/blind/g<R>-answers-<N>.json` je JSON objekat: ključ je `id` zadatka, vrednost je objekat sa poljima:

- `answer` — tvoj odgovor. Za upis broja: ceo broj `15`, decimala s tačkom `3.5`, razlomak `3/4`, mešovit broj `2 3/4`, negativan `-7`. Za ponude: id ponude, npr. `"b"`.
- `check` — tvoj račun u obliku koji mašina tačno računa: S-izraz s operatorima `+ - * /` (primaju više argumenata), `pow sqrt abs min max floor ceil round mean median mode gcd lcm mod percent`; zagrade i razmaci, bez imena operacija. Na primer `(+ 8 7)`, `(/ (- 36 (* 2 11)) 2)`, `(percent 15 200)`. Deljenje je `/`. Za ponudu čiji tekst nije broj: `check` je doslovan tekst ponude.
- `unique` — `true` ako je tačno jedan odgovor branjiv, `false` ako neki drugi odgovor isto tako može da bude tačan.
- `assumptions` — niz svega što si morao da pretpostaviš da bi odgovorio (smer, jedinicu, razmeru slike, da su dve stvari jednake…). Prazan niz ako ništa. Nemoj tu stavljati znanje koje zadatak ispituje, niti ono što piše u opisu slike.
- `distractors` — samo kod ponuda: objekat `{id pogrešne ponude: ocena}`. Ocena je `2` ako bi i tačan učenik mogao da izabere tu ponudu, `1` ako je na granici, `0` ako nije branjiva.
- `notes` — po želji, jedna rečenica o svemu što na zadataku ne valja (slika se ne slaže s tekstom, tekst ne kaže nešto što treba, gramatička greška).

Odgovori na svaki zadatak s lista. Ako ti se čini da zadatak ima dva odgovora, svejedno upiši jedan, postavi `unique` na `false` i objasni u `notes`.

## Red rada

Upiši fajl posle prvih nekoliko zadataka i dopunjuj ga kako rešavaš. Ne čekaj kraj. Na kraju pročitaj fajl i proveri da je ispravan JSON i da ima tačno onoliko ključeva koliko ima stavki na listu.

Zatim pokreni, iz korena repozitorijuma:

```
python3 -m zg blind diff --grade <R> --answers _work/blind/g<R>-answers-<N>.json
```

Alat poredi tvoj fajl s bankom i ispisuje svaki zadatak koji nije prošao i razlog: `answer` (drugi odgovor), `check` (drugi račun), `unique` (više tačnih odgovora), `assumptions` (zadatak traži pretpostavku), `distractor` (neka pogrešna ponuda nema ocenu ili je ocenjena branjivom), `missing` (nema odgovora) ili `unknown` (id koji nije zadatak ovog razreda).

Račun napisan drugačije, koji računa istu vrednost, alat prima sam. Ako je neki račun čovek pregledao i prihvatio rukom, upiši `id` tog zadatka u JSON listu i prosledi je opcijom `--accept _work/blind/g<R>-hand.json`. Imaš li više fajlova s odgovorima, navedi ih jedan za drugim: alat ih stapa redom kojim su navedeni. Opcijom `--stale` alat poredi samo zadatke izmenjene od poslednjeg slepog prolaza.

Svaki ispisani zadatak se vraća na doradu, dok alat ne izbaci `OK`.

## Završni izveštaj (kratko)

Broj odgovorenih zadataka; zadaci za koje si postavio `unique` na `false`; zadaci s pretpostavkama; svaka pogrešna ponuda ocenjena s `2`; i pogreške u jeziku ili u slaganju slike i teksta koje si primetio.
