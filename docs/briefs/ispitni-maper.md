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
- Adresu testa (`source`) daje ti koordinator u zadatku; upisuješ je tačno kakva jeste.

Kopije pod `_work/ispit/` su van repozitorijuma i ne smeju u njega da uđu. Ne prevodi ih, ne
kopiraj ih i ne pokreći nijednu skriptu iz te fascikle.

## Šta odlučuješ za svaki zadatak

1. **Teme, prvo sam.** Pročitaj zadatak i ključ i odluči koju bi temu izabrao pre nego što pogledaš
   bilo šta drugo. Prva tema je ona čiji standardni zadaci traže upravo ono što zadatak testa
   traži: učenik koji savlada tu temu, s njenim prethodnim temama, ume da reši zadatak.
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

## Paralelne forme 2011–2013

Arhiva Zavoda za 2011, 2012. i 2013. nosi po jednu specifikaciju i tri do četiri paralelne forme istog junskog testa („Тест 1“ do „Тест 4“). Forma 1 je `test: "redovni"` i samo ona ulazi u težine na sajtu; ostale forme su `test: "redovni-2"` i dalje, u fajlu `zavrsni-<godina>-<n>.json`. Za njih sve važi isto, osim putanja:

- `_work/ispit/pdf/zi<godina>-test<n>.txt` i `.pdf` — test te forme;
- `_work/ispit/pdf/zi<godina>-kljuc<n>.pdf` — uputstvo za pregledanje te forme (za ključ bez tekstualnog sloja čitaj stranicu PDF-a);
- `_work/ispit/review/spec-<godina>.txt` — tabela specifikacija godine, zajednička svim formama.

Koordinator u zadatku navodi i odredište fajla; ako je ono van `data/`, fajl se upisuje tamo, u istom obliku.

## Obrasci koordinatora

Doneti pri čitanju testova u ulozi nastavnika (10. 12. 2026); važe za mapere, pregledače i čitaoce.

- **Blizanci.** Zadaci s istim brojem nisu isti između formi jedne godine (sadržaj se menja), pa se mapa ne prenosi po broju. Zadatak koji je drugoj formi iste godine ili njenom redovnom testu jednak po obliku i pitanju, a razlikuje se samo u brojevima, nosi isti spisak tema istim redom.
- **Izbor jedinice.** Zadatak koji za datu veličinu traži da se izabere merna jedinica nema svoju temu (zabeležena praznina): glavna je `mat-uporedjivanje-velicina`, uz najviše dve teme o jedinicama koje zadatak stvarno koristi.
- **Funkcija.** Zadatak čije je pitanje o funkciji (vrednost za dato $x$, tabela, formula, nula, znak, grafik) nosi `mat-linearna-funkcija` kao glavnu i `mat-izrazi-sa-promenljivom` kao sporednu.
- **Kurs valute.** Razmena novca po kursu nema svoju temu: glavna je `mat-direktna-proporcionalnost`, uz teme koje ključ stvarno koristi (izbor novčanice `mat-sastavljanje-novca`, pismeno deljenje kad se deli višecifreni broj).
- **Više od dve operacije.** Tekstualni zadatak čije se rešenje ne svodi na izraz s najviše dve operacije pripada `mat-zadaci-izrazom-jednacinom-ili-nejednacinom`, a ne temi o zadacima s dve operacije.
