# Uputstvo: mapiranje tema na ishode kraja ciklusa

Ovo je uputstvo za dva čitaoca koji rade nezavisno: za mapera, koji vezuje teme jednog razreda za ishode kraja ciklusa iz novog programa, i za pregledača, koji to mapiranje proverava. Novi programi („Prosvetni glasnik“ 1/2026) objavljeni su po razredima samo za 1. i 5. razred; za razrede 2–4. i 6–8. objavljeni su, u ta dva pravilnika, samo ishodi kraja ciklusa. Zato se teme tih razreda za program 2027/28. vezuju za ishode kraja ciklusa: svaka tema za onaj ishod čijem se sadržaju doprinosi njenim učenjem.

Radi iz korena repozitorijuma. Ne koristi `git`. Čitaj samo svoj list i, kad zatreba, fajlove u `data/math/` i `data/curriculum/math/`. Ne menjaj nikakav fajl osim svog fajla s mapiranjem. Ne čitaj fajl drugog čitaoca.

## Šta dobijaš

List `_work/program2/g<R>-map-sheet.json` (pravi ga koordinator) je JSON objekat čiji su glavni delovi:

- `edition` — id izdanja čiji se ishodi navode: `g1-2027` za razrede 2–4. (ishodi kraja prvog ciklusa, kraj 4. razreda), `g5-2027` za razrede 6–8. (ishodi kraja osnovnog obrazovanja, kraj 8. razreda);
- `catalog` — sadržajni ishodi kraja ciklusa: `id`, `code` (objavljeni kod), `level` (`basic`, `medium`, `advanced`), `area`, `text` (parafraza) i `sub_outcomes` (parafrazirana razrada, gde je ima); `cited_by_start_grade` kaže koje teme 1. odnosno 5. razreda ishod već navode i s kojim `match`;
- `topics` — teme razreda: `id`, `name`, `kind`, `summary`, `mastery` (kriterijumi savladanosti) i `program_2026_27` — ishode programa 2026/27. koje tema već navodi, s tekstom.

Opšti ishodi (oni bez oblasti: „služe se softverom“, „razvijaju urednost“ i slični) nisu u katalogu: njih ne prati jedna tema.

## Pravilo

1. **Šta se vezuje.** Tema se vezuje za svaki ishod iz kataloga čiji tekst ili pod-ishodi opisuju sadržaj koji ova tema poučava: učenik koji je savladao temu stekao je deo tog ishoda. Sudi po sadržaju, ne po srodnim rečima: naziv teme i rečenica ishoda mogu biti slični, a sadržaj različit.
2. **Nivoi.** Isti sadržaj se često javlja u više ishoda — osnovnom, srednjem i naprednom. Navedi osnovni ishod kad mu tema doprinosi. Viši nivo navedi samo za ono što on dodaje iznad nižeg, a tema to zaista poučava; ne navodi viši nivo samo zato što je „istog tipa“.
3. **`match`.** `exact` znači da sve što ishod traži tema poučava; `partial` da poučava deo. Ishodi kraja ciklusa su široki, pa će većina stavki biti `partial`.
4. **Koliko.** Najčešće jedan ili dva ishoda po temi; više od četiri ne navodi. Ako nijedan ishod iz kataloga ne odgovara sadržaju teme, ostavi prazan spisak i upiši `none_reason`.
5. **Zašto.** Uz svaku stavku jednom rečenicom kaži koji deo sadržaja teme odgovara ishodu (`why`); osloni se na `summary`, `mastery` i `program_2026_27`.

## Šta upisuje maper

Fajl `_work/program2/g<R>-map.json` je JSON lista s po jednim objektom za **svaku** temu razreda, redom kao u listu:

```json
{
  "topic": "mat-…",
  "outcomes": [
    {"outcome": "g1-2027-031", "match": "partial", "why": "jedna rečenica"}
  ],
  "none_reason": "samo kad je spisak prazan: zašto nijedan ishod ne odgovara"
}
```

`outcome` je tačan `id` iz kataloga. Reči piši srpskom latinicom s dijakritikama; matematičke izraze u `$…$`.

## Šta radi pregledač

1. **Prvo sam.** Čitaj samo list (bez predloga mapera) i upiši svoje mapiranje za svaku temu u `_work/program2/g<R>-review-independent.json`, u istom obliku kao maper. Ne gledaj predlog mapera dok ne upišeš svoj za sve teme.
2. **Zatim uporedi.** Pročitaj predlog mapera i za svaku temu presudi u `_work/program2/g<R>-review.json`:

```json
{
  "topic": "mat-…",
  "agreed": ["g1-2027-031"],
  "rejected": [{"outcome": "g1-2027-050", "why": "zašto ishod ne odgovara sadržaju teme"}],
  "added": [{"outcome": "g1-2027-045", "match": "partial", "why": "koji sadržaj teme ishod pokriva"}],
  "match_changes": [{"outcome": "g1-2027-028", "match": "exact", "why": "zašto"}],
  "notes": "po želji: šta je nejasno u listu ili u pravilu"
}
```

U `agreed` navodi ishode na koje ste se obojica složili; u `rejected` one koje je maper naveo, a po tebi ishod ne odgovara sadržaju teme; u `added` one koje maper nije naveo, a tema ih poučava. Presudi po pravilu gore, protivnički: traži stavke koje su „srodne reči“, a ne sadržaj, više nivoe navedene bez razloga i ishode koji su nedostali.

## Završni izveštaj (kratko)

Broj tema, broj stavki, teme s praznim spiskom; razlozi zbog kojih su se maper i pregledač razšli, s po jednim primerom za svaki.
