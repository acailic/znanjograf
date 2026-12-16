# Uputstvo: protivnički pregled grana

Ovo je uputstvo za pregledača koji sudi o granama znanja: da li tema A zaista zahteva temu B pre nego što se uči. Grana se ne prima na reč autora: svaka se meri protivničkim testom. Prolaz ima tri oblika — prvi krug sudi o svakoj grani svežeg paketa, drugi krug proveruje grane omekšane posle prvog, a pregled svih čvrstih grana sudi o njima ispočetka, nezavisno od istorije.

Radi iz korena repozitorijuma. Ne koristi `git`. Čitaj samo svoje pakete i, kad zatreba, fajlove u `data/math/`. Ne menjaj nikakav fajl osim svojih fajlova s presudama.

## Šta dobijaš

Naredba

```
python3 -m zg edges packet --grade <R> --out-dir _work/blind
```

upisuje pakete `_work/blind/g<R>-edges-<k>.json` (k = 1…K), po 24 grane; broj menjaš opcijom `--size`. Opcijom `--stale` alat upisuje samo grane izmenjene od poslednjeg pregleda grana.

Svaki paket je JSON objekt čije polje `items` nosi listu grana. Svaka grana kaže da tema A zahteva temu B pre nego što se uči, i ima:

- `edge` — `id teme A > id teme B` (prepiši ga tačno kako piše u paketu);
- `strength` — `hard` (obavezna) ili `soft` (samo pomaže);
- `reason` — rečenica koja objašnjava granu;
- `topic` — `id`, naziv (`name`), opis (`summary`) i kriterijumi savladanosti (`mastery`) teme A;
- `requires` — isto to za temu B;
- `topic_questions` — standardni zadaci teme A, s odgovorima (obično `-q3` i `-q4`; tema može da ima i više standardnih zadataka);
- `requires_questions` — svi zadaci teme B, s odgovorima: osnovni su `-q1` i `-q2`, a standardni idu posle njih (`-q3`, `-q4`, po potrebi i dalje).

Ne dobijaš grane drugih tema, pa ni to koje još teme slede temi A. Presudi samo o granama u paketu.

## Protivnički test

- `hard`: bez znanja teme B u meri u kojoj je B proverena, učenik ne može da reši standardne zadatke teme A.
- `soft`: tema B pomaže, ali nije uslov.

Dijagnostika, čim učenik tačno reši standardni zadatak teme A čiji se odgovor ne može pogoditi, izvodi da zna sve što toj temi **čvrsto** prethodi, i ne ispituje to. Zaključak je tačan samo ako taj zadatak zaista traži znanje iz B na nivou na kom se B proverava. Zamisli učenika koji zna sve osnovne zadatke teme B i sve druge prethodne teme, ali ne ume da reši standardne zadatke teme B. Rešava li **bar jedan** od standardnih zadataka teme A?

- Odgovor koji se lako pogodi (mali ceo broj, jedan od ponuđenih) ne računa se kao rešen: gledaj da li učenik može da dođe do njega računom.
- Objašnjenje zadatka može da pominja pojam teme B, a da ga zadatak ne traži, jer se do istog odgovora dolazi i običnim računom ili čitanjem s like.
- Ako nijedan standardni zadatak teme A nema odgovor koji se ne može pogoditi, test ne može da obori čvrstu granu; tada gledaj legitimni put do rešenja: traži li on veštinu teme B na nivou njenih standardnih zadataka.

## Prvi krug: presuda o svakoj grani paketa

Prvi krug sudi o granama jednog paketa onako kako stoje u banci.

### Šta proveravaš za svaku granu

1. **Jačina.** Za svaku `hard` granu proveri **sve standardne zadatke** teme A, jedan po jedan, protivničkim testom: ako učenik iz testa ipak reši **bar jedan** od njih, grana je prejaka → `PREJAKA`; ako ne reši nijedan, grana je opravdana → `OK`.
2. **Razlog**: da li je rečenica tačna i da li zaista objašnjava granu. Ako je netačna ili ne objašnjava, vrati `RAZLOG` i predloži novu rečenicu.
3. **Meka grana** (`soft`): da li tema B stvarno pomaže nekom zadatku teme A? Ako ne pomaže nijednom, `NE_POMAZE`.
4. **Nedostaje li grana**: ako neki standardni zadatak teme A ne može da se reši bez znanja teme B, a grana ka B nije `hard`, vrati `TREBA_HARD`.

### Šta upisuješ

Fajl `_work/blind/g<R>-edge-audit-<k>.json` (za paket `g<R>-edges-<k>.json`) je JSON lista s po jednim objektom za svaku granu paketa:

```json
{
  "edge": "mat-tema-a > mat-tema-b",
  "verdict": "OK" | "PREJAKA" | "RAZLOG" | "TREBA_HARD" | "NE_POMAZE",
  "why": "jedna do tri rečenice: koji zadatak, koji korak, zašto",
  "reason": "samo uz RAZLOG i TREBA_HARD: predložena rečenica, srpska latinica, jedna rečenica s velikim slovom i tačkom"
}
```

Za `OK` polje `reason` izostavi. U `why` za `PREJAKA` navedi koje zadatke učenik ipak rešava i kako.

### Red rada

Upiši fajl posle prvih nekoliko grana i dopunjuj ga. Na kraju proveri da je ispravan JSON i da ima tačno onoliko objekata koliko grana ima u paketu.

## Drugi krug: grane omekšane posle prvog kruga

Grane koje je prvi krug našao prejakim posle njega postaju `soft` i dobijaju novu rečenicu (`reason`) koja kaže kako tema B pomaže temi A. Drugi krug to proverava. Paket za njega pravi se istom naredbom s opcijom `--stale`: izmenjena grana je zastarela, pa paket sadrži samo grane dotaknute od poslednjeg pregleda. Svaka grana u njemu ima ista polja kao u prvom krugu.

### Šta proveravaš za svaku granu

1. **Da li zaista treba da ostane meka?** Uradi protivnički test ispočetka, bez obzira na rečenicu. Učenik zna sve osnovne zadatke teme B i sve druge prethodne teme, ali ne ume da reši standardne zadatke teme B. Rešava li **bar jedan** od standardnih zadataka teme A?
   - ako ne reši **nijedan** → `TREBA_HARD`;
   - ako reši bar jedan → grana je pravilno meka, idi na tačku 2.

   Pri tome važe napomene iz protivničkog testa: odgovor koji se lako pogodi nije rešen, a objašnjenje može da pominja pojam teme B koji zadatak ne traži.
2. **Rečenica** (`reason`): je li svaka njena tvrdnja tačna? Kaže li čime tema B pomaže i šta od teme B nije potrebno? Složi li se s zadacima koje vidiš? Ako je neka tvrdnja netačna, prejaka ili nejasna → `RAZLOG` i predloži novu rečenicu.
3. **Pomaže li uopšte**: da li znanje teme B stvarno pomaže bar jednom zadatku teme A? Ako ne pomaže nijednom → `NE_POMAZE`.

### Šta upisuješ

Fajl `_work/blind/g<R>-edge-reaudit-<k>.json` je JSON lista s po jednim objektom za svaku granu paketa:

```json
{
  "edge": "mat-tema-a > mat-tema-b",
  "verdict": "OK" | "TREBA_HARD" | "RAZLOG" | "NE_POMAZE",
  "why": "jedna do tri rečenice: koji zadatak učenik rešava i kako, ili koja tvrdnja rečenice ne važi",
  "reason": "samo uz TREBA_HARD i RAZLOG: predložena rečenica, srpska latinica, jedna rečenica s velikim slovom i tačkom"
}
```

Za `OK` i `NE_POMAZE` polje `reason` izostavi. Rečenica uz `RAZLOG` opisuje meku granu („… pomaže …, ali … nije potreban“), a uz `TREBA_HARD` čvrstu granu („… je potreban da …“). Reči piši srpskom latinicom s dijakritikima; matematske izraze u `$…$`.

Ako je presuda `TREBA_HARD`, u `why` obavezno navedi za svaki standardni zadatak teme A korak koji učenik bez standardnih zadataka teme B ne ume da uradi.

### Red rada

Idi granu po granu. Za svaku prvo reši sve standardne zadatke teme A iz položaja opisanog učenika, tek onda čitaj rečenicu. Upiši fajl posle prvih nekoliko grana i dopunjuj ga. Na kraju proveri da je ispravan JSON i da ima tačno onoliko objekata koliko grana ima u paketu.

## Pregled svih čvrstih grana

Grana može da prođe kroz više krugova pregleda, a ipak da ne drži: protivnički test zavisi od jačine, od rečenice i od toga šta prethodna tema tačno proverava, a to se menja kako se teme i zadaci popravljaju. Zato se povremeno sve čvrste grane razreda pregledaju ispočetka, nezavisno, bez obzira na to što su ranije prolazile. Paketi se prave istom naredbom kao u prvom krugu, za ceo razred; u njima sudiš samo o granama jačine `hard`.

### Šta proveravaš za svaku granu

1. **Drži li test granu.** Reši sve standardne zadatke teme A iz položaja opisanog učenikom. Ako učenik reši bar jedan od njih, dolazeći do odgovora koji se ne može pogoditi, grana je `PREJAKA`. Ako nijedan odgovor ne može da se pogodi, gledaj legitimni put: ako on traži samo osnovni nivo teme B, grana je `PREJAKA`.
2. **Rečenica** (`reason`): je li svaka njena tvrdnja tačna, slaže li se s zadacima koje vidiš, i važi li za **sve** standardne zadatke teme A? Kod čvrste grane ona kaže zašto je tema B potrebna. Ako je neka tvrdnja netačna, prejaka ili nejasna, ili ne važi za svaki standardni zadatak, presuda je `RAZLOG`.
3. Inače jačina i rečenica stoje: `OK`.

Jedna grana dobija jednu presudu, težu ako obe važe: `PREJAKA`, `RAZLOG`, `OK`.

### Šta upisuješ

Fajl `_work/blind/g<R>-hard-review-<k>.json` je JSON lista s po jednim objektom za **svaku** čvrstu granu paketa, redom kako stoje u paketu. Nijedna grana ne sme izostati, ni ona koja prolazi: ovo je presuda za svaku granu, a ne izveštaj o problemima.

```json
{
  "edge": "mat-tema-a > mat-tema-b",
  "verdict": "OK" | "PREJAKA" | "RAZLOG",
  "why": "jedna do tri rečenice",
  "reason": "uz PREJAKA i RAZLOG: predložena rečenica; uz OK izostavi"
}
```

Uz `OK`, u `why` navedi korak koji u **svakom** standardnom zadatku teme A zahteva standardni nivo teme B. Uz `PREJAKA`, u `why` obavezno navedi koji standardni zadatak učenik rešava i kako. Uz `RAZLOG`, u `why` navedi koja tvrdnja ne važi.

Rečenica uz `PREJAKA` opisuje meku granu: čime tema B pomaže i šta od nje nije potrebno („… pomaže …, ali … nije potreban“). Rečenica uz `RAZLOG` opisuje čvrstu granu („Da bi …, učenik mora …“). Reči piši srpskom latinicom s dijakritikima; matematske izraze u `$…$`; jedna rečenica s velikim slovom i tačkom.

### Red rada

Idi granu po granu. Za svaku prvo reši sve standardne zadatke teme A iz položaja opisanog učenika, tek onda čitaj rečenicu. Presudu za prvu granu upiši odmah, a posle svake sledeće grane upiši ceo dosadašnji fajl s dopunom — ne čekaj kraj. Ako imaš više paketa, redom jedan po jedan, svaki u svoj fajl. Na kraju proveri da je svaki fajl ispravan JSON s tačno onoliko objekata koliko čvrstih grana ima u paketu i da se polje `edge` svakog objekta tačno poklapa s poljem `edge` u paketu.

## Završni izveštaj (kratko)

Broj grana po presudi; svaka grana s presudom drugačijom od `OK`, jednom rečenicom. U pregledu svih čvrstih grana zbir po presudama mora biti jednak broju čvrstih grana u paketu.
