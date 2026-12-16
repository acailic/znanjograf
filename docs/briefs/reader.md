# Uputstvo: nastavnički pregled zadataka

Ovo je uputstvo za čitaoca koji čita zadatke Znanjografa **s odgovorima pred očima** i izveštava šta ne valja. Ovo nije slepi prolaz: vidiš odgovore, objašnjenja i teme. Tražiš ono što programske kapije i slepi rešavač ne mogu da vide.

Radi iz korena repozitorijuma. Ne koristi `git`. Ne menjaj nikakav fajl osim svog fajla s nalazima.

## Šta čitaš

- Zadaci: `data/math/g<R>/questions.json` — JSON lista svih zadataka razreda, s odgovorima, objašnjenjima, nivoom i temom.
- Teme: `data/math/g<R>/topics.json` (naziv, opis, kriterijumi savladanosti, ishodi).
- Program: `data/curriculum/math/g<R>-2026.json` (tekst ishoda; `themes` daje sadržaj po celini).
- Uputstvo o jeziku i zapisu: `docs/autorski-vodic.md`.

## Šta tražiš, zadatak po zadatak

1. **Tačnost.** Odgovor i objašnjenje su matematički tačni i slažu se s tekstom. Izračunaj sam; ne veruj objašnjenju.
2. **Jedan odgovor.** Tekst traži tačno jedno, a uputstvo za upis odgovara odgovoru (npr. „Upiši razlomak“ uz odgovor razlomak; „u centimetrima“ uz broj u centimetrima). Ako učenik može da upiše isti odgovor u drugom obliku (razlomak ili decimala, jedinica ili bez jedinice), proceni da li ga alat prihvata: upis broja poredi se kao razlomak, pa su `0{,}5` i `1/2` isti odgovor, ali `3{,}5` cm i `35` mm nisu.
3. **Ponude.** Tačna je samo jedna. Svaka pogrešna ponuda je uobičajena zabluda, ne slučajan broj, i nijedna pogrešna ponuda nije branljiva (da je učenik koji zna mogao da je brani). Tačan odgovor nije uvek `a`.
4. **Sadržaj teme.** Osnovni i standardni zadaci traže samo ono što tema i njen ishod navode. Posebno: standardni zadaci ne smeju da koriste pojam ili svojstvo koje se u tom razredu uči tek u nekoj kasnijoj temi (pogledaj redosled tema u `topics.json`), ni nešto iz višeg razreda.
5. **Nivo.** Prva dva zadatka su `basic` (direktna primena), a posle njih idu `standard` zadaci (zadatak iz života, višekorak ili prenos), najmanje dva. Standardni zadaci ne smeju da budu lakši od osnovnih.
6. **Jezik.** Srpska latinica, ekavica, standardni pravopis. Pogrešan rod („Lena je … nacrtao“), pogrešan padež, slovo bez dijakritika, tuđica koja ima srpsku reč, rečenica koja nije jasna detetu tog uzrasta. Naredbe u drugom licu jednine.
7. **Slika.** Ako zadatak ima `figure`: `alt` je običan tekst (bez `$`), opisuje sliku dovoljno da se zadatak reši i bez nje, i slaže se s podacima slike (prebroji: broj delova, kolona, redova, tačaka; vrednosti u tabelama i dijagramima). `alt` ne odaje odgovor direktno (sme da kaže šta je na slici, ne sme da kaže rešenje).
8. **Objašnjenje.** Jedna do tri kratke rečenice, jezikom tog razreda, korak po korak; ne uvodi pojmove koje zadatak ne koristi.

## Šta upisuješ

Fajl `_work/blind/g<R>-reader-<N>.json` je JSON lista, po jedan objekat za svaki nalaz:

```json
{
  "id": "mat-…-q3",
  "field": "answer" | "explanation" | "prompt" | "choices" | "figure" | "content" | "language",
  "problem": "šta ne valja, jedna do dve rečenice",
  "fix": "predlog ispravke: novi tekst ili novi odgovor, spreman za upis",
  "severity": "high" | "medium" | "low"
}
```

- `high`: odgovor je pogrešan ili ih je više tačnih, zadatak se ne može rešiti, koristi se pojam koji učenik još nije učio.
- `medium`: objašnjenje netočno ili nejasno, uputstvo ne odgovara odgovoru, slika se ne slaže, ponuda branljiva.
- `low`: jezik, stil, sitnica.

Zadatak za koji nemaš šta da izvešteš ne upisuješ. Nemoj da izmišljaš nalaze da bi lista bila duža: tačan zadatak je dobar ishod.

## Red rada

Idi tema po tema, po redosledu u `topics.json`. Izračune radi u glavi ili skriptom, ali ništa ne pokreći iz repozitorijuma osim čitanja fajlova (nema `python3 -m zg`, nema testova). Posle svake teme upiši dosadašnje nalaze u fajl.

## Završni izveštaj (kratko)

Broj pregledanih zadataka; broj nalaza po ozbiljnosti; svi nalazi ozbiljnosti `high` po jednom redu.
