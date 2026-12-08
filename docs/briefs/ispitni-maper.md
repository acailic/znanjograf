# Uputstvo: mapiranje završnog ispita na teme Znanjografa

Ovo je uputstvo za mapera koji za jednu godinu završnog ispita iz matematike (redovni junski rok)
pravi fajl `data/math/exam-tasks/zavrsni-<godina>.json`: za svaki od 20 zadataka beleži broj,
zvaničnu oblast, nivo i jednu do tri teme Znanjografa, od kojih je prva glavna. Radi iz korena
repozitorijuma, ne koristi `git` i ne menja nijedan fajl osim svog.

## Šta dobijaš

- `_work/ispit/pdf/zi<godina>-test.txt` i `zi<godina>-test.pdf` — test. Tekstualni sloj nosi
  rečenice, ali crteži su slike: za svaki zadatak s crtežom otvori tu stranicu PDF-a alatom za
  čitanje (jedna stranica po pozivu) i čitaj crtež, uključujući brojeve na njemu.
- `_work/ispit/pdf/zi<godina>-kljuc.txt` — uputstvo za pregledanje: tačni odgovori i na šta se
  poena daje; po njemu vidiš šta rešenje stvarno koristi.
- `_work/ispit/review/spec-<godina>.txt` — tabela zvanične specifikacije preneta red po red:
  broj zadatka, oblast (`brojevi`, `algebra`, `geometrija`, `merenje`, `podaci`), nivo i šifra
  standarda. To je prenos zvanične tablice, red po red; možeš je proveriti na stranici `zi<godina>-spec.pdf`.
  Oblast i nivo se u fajl prepisuju s ove tabele, bez rasprave.
- `data/math/g1/topics.json` … `data/math/g8/topics.json` — teme banke: `id`, `name`, `summary`,
  `mastery`. Temu ocenjuješ po `summary` i `mastery`, ne po imenu.
- Adresu testa (`source`) daje ti koordinator u zadatku; upisuješ je tačno kakva jest.

Kopije pod `_work/ispit/` su van rezpositorijuma i ne smeju u njega da uđu. Ne prevodi ih, ne
kopira ih i ne pokreće nijednu skriptu iz te fascikle.

## Šta odlučuješ za svaki zadatak

1. **Teme, prvo sam.** Pročitaj zadatak i ključ i odluči koju bi temu izabrao pre nego što pogledaš
   bilo šta drugo. Prva tema je ona čiji standardni zadaci traže upravo ono što zadatak testa
   traži: učenik koji je savlada tu temu, s njenim prethodnim temama, ume da reši zadatak.
2. **Sporedne teme.** Svaka sporedna tema mora stvarno da se koristi u rešenju; tema koja se samo
   pominje u tekstu ne ide u spisak. Najviše tri teme ukupno, bez ponavljanja.
3. **Obrasci nivoa i teme** (autorski vodič, odeljak 4; važe od 8. 12. 2026): prevođenje teksta u
   račun ne podiže nivo; u temama čija je građa tekstualni zadatak glavna tema je tema o tom
   problemu (ne „zadaci s dve operacije“ i slično), a u temama o konstrukciji opisanoj rečima
   glavna tema je tema o toj konstrukciji.
4. **Staro gradivo.** Ako zadatak ne može pošteno da se veže ni za jednu postojeću temu, ne
   izmišljaj temu: u završnom izveštaju napiši broj zadatka i jednu rečenicu zašto.

**Ne prepisuj tekst zadatka ni rešenje** ni u fajl ni u izveštaj; ne navodi brojeve iz zadataka.
Test je delo Zavoda za vrednovanje kvaliteta obrazovanja i vaspitanja, a repozitorijum čuva samo
pokazivač (odluka O3).

## Oblik fajla

Tačno ovaj oblik, jedan zadatak po liniji, id-jevi na engleskom, sve ostalo ASCII (fajl ne sme
imati ni jedan znak van ASCII):

```json
{
  "exam": "zavrsni-2027",
  "year": 2014,
  "test": "redovni",
  "source": "https://ceo.edu.rs/…",
  "tasks": [
    {"task": 1, "area": "brojevi", "level": "basic", "topics": ["mat-…", "mat-…"]}
  ]
}
```

Brojevi zadataka 1–20 jedinstveni, `area` i `level` tačno onakvi kakve daje tabela
specifikacije, `topics` jedan do tri postojeća id-ja.

## Završni izveštaj (kratko)

- Potvrda da je fajl validan JSON sa 20 zadataka redom 1–20 i da nema znakova van ASCII.
- Koliko zadataka mapiraš sigurno, a koliko uz dvoumljenje (brojevi zadataka).
- Spisak zadataka bez teme, s razlogom, ako ih ima.
