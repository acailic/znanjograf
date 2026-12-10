# Uputstvo: protivnički pregled mapiranja ispitnih zadataka

Ovo je uputstvo za pregledača koji proverava kako su zadaci ranijih završnih ispita iz matematike vezani za teme Znanjografa. Fajlovi `data/math/exam-tasks/zavrsni-<godina>.json` za svaki zadatak testa beleže broj, zvaničnu oblast, nivo i jednu do tri teme, od kojih je prva glavna. Od tih tema sajt računa koliko se puta tema javila na pravim testovima i kojim redom ispituje teme oblasti. Mapiranje je autorska presuda: ovde se ne prima na reč, nego se proverava zadatak po zadatak.

Radi iz korena repozitorijuma. Ne koristi `git`. Čitaj samo fajlove navedene ispod. Ne menjaj nikakav fajl osim svog fajla s presudama.

## Šta dobijaš

- `data/math/exam-tasks/zavrsni-<godina>.json` — mapiranje koje proveravaš: `task` (broj zadatka), `area` (oblast), `level` (`basic`, `medium` ili `advanced`) i `topics` (id-jevi tema, prva je glavna).
- `data/math/exam/zavrsni-2027.json` — pet oblasti testa i teme koje im pripadaju.
- `data/math/g<R>/topics.json` — teme svih razreda: `id`, `name`, `summary` i `mastery`.
- Lokalne kopije testa i ključa: `_work/ispit/pdf/zi<godina>-test.txt` i `zi<godina>-kljuc.txt`; ako tekst nije čitljiv, odgovarajući PDF u istoj fascikli. Kopije su izvan repozitorijuma i ne smeju u njega da uđu.

**Ne prepisuj tekst zadatka ni rešenje** ni u svoj fajl ni u izveštaj. Testovi su delo Zavoda za vrednovanje kvaliteta obrazovanja i vaspitanja, koji od 2020. na svakoj strani testa zabranjuje umnožavanje testa i njegovih delova; stariji testovi tu napomenu nemaju, a pravilo je isto. Kad opisuješ zadatak, piši sopstvenim rečima šta se traži, bez brojeva iz zadatka.

## Šta proveravaš za svaki zadatak

1. **Oblast i nivo.** Da li se `area` i `level` slažu sa onim što za taj zadatak kažu test i ključ (zvanična oblast i nivo)?
2. **Glavna tema.** Prva tema je ona čiji standardni zadaci traže upravo ono što zadatak testa traži. Ako učenik koji savlada tu temu, sa njenim prethodnim temama, ne bi umeo da reši zadatak, ili ako zadatak više traži neku drugu temu, glavna tema je pogrešna.
3. **Sporedne teme.** Svaka sporedna tema mora stvarno da se koristi u rešenju. Tema koja se samo pominje u tekstu, a ne koristi se, ne ide u spisak.
4. **Mapa oblasti.** Glavna tema treba da stoji u oblasti zadatka u `zavrsni-2027.json`. Ako ne stoji, a glavna tema je tačna, to je nalaz za mapu, a ne za zadatak: napiši ga kao `MAPA`.

## Šta upisuješ

Fajl `_work/ispit/pregled-<godina>.json` je JSON lista s po jednim objektom za svaki zadatak fajla, redom:

```json
{
  "task": 7,
  "verdict": "OK" | "OBLAST" | "NIVO" | "TEMA" | "SPOREDNE" | "MAPA",
  "why": "jedna do dve rečenice sopstvenim rečima, bez teksta zadatka i bez brojeva iz njega",
  "area": "samo uz OBLAST: tačna oblast",
  "level": "samo uz NIVO: tačan nivo",
  "topics": ["samo uz TEMA ili SPOREDNE: predloženi spisak, prva glavna"]
}
```

Jedan zadatak dobija jednu presudu, i to prvu koja važi ovim redom: `OBLAST`, `NIVO`, `TEMA`, `SPOREDNE`, `MAPA`, `OK`. Polja koja presuda ne traži izostavi. Id-jevi tema moraju postojati u `data/math/g<R>/topics.json`.

## Paralelne forme 2011–2013

Za 2011–2013. arhiva nosi po tri do četiri paralelne forme istog junskog testa. Forma 1 stoji u `zavrsni-<godina>.json`; ostale su u `zavrsni-<godina>-<n>.json` s `test: "redovni-<n>"`, a u težine na sajtu ne ulaze. Za oblik `<n>` čitaš `_work/ispit/pdf/zi<godina>-test<n>.txt` i ključ `zi<godina>-kljuc<n>` (za ključ bez tekstualnog sloja čitaš stranicu PDF-a), a presude upisuješ u `_work/ispit/pregled-<godina>-<n>.json`. Tabela specifikacije je zajednička svim formama godine.

Obrasci koordinatora (blizanci, izbor jedinice, funkcija, kurs, više od dve operacije) stoje na kraju uputstva za mapere; presuda `NIVO` na formama ne menja nivo, jer je on prenet iz zajedničke tabele specifikacije.

## Red rada

Idi zadatak po zadatak. Prvo pročitaj zadatak i ključ, pa sam odluči koju bi temu izabrao, i tek onda pogledaj mapiranje. Upiši fajl posle prvih nekoliko zadataka i dopunjuj ga. Na kraju proveri da je ispravan JSON i da ima tačno onoliko objekata koliko zadataka ima u fajlu godine.

## Završni izveštaj (kratko)

Broj zadataka po presudi, za svaku godinu. Za svaku presudu drugačiju od `OK`, jedna rečenica i predlog.
