# Poređenje sa cn-math-taxonomy: šta Znanjografu nedostaje

**Datum:** 2026-11-28 · **Izvor:** javni repozitorijum `xiaoyang111222/cn-math-taxonomy` na dan 28. 11. 2026 (podaci v2026.11.27): README, `docs/questions.md`, `docs/site-features.md`, `docs/edition-mappings.md`, `docs/standards-mapping.md`, CI i `package.json`. Pročitana su samo ta dokumenta i spisak fajlova; podaci nisu preuzimani.

Ovaj dokument beleži samo ideje i zapažanja. Iz tog repozitorijuma se ne prenosi ni tekst, ni podaci, ni kod (AGENTS.md).

## 1. Šta je cn-math-taxonomy danas

- **Obim:** 11 predmeta, 4 231 tema, 6 700 grana, 17 092 zadatka i 1 039 stavki standarda. Samo matematika ima 880 tema za 1–12. razred (osnovna škola, srednja škola i gimnazija) i 3 667 zadataka.
- **Od 25. 11. 2026. repozitorijum sadrži samo podatke i alat.** Sajt (math.pansgo.com: mapa, dijagnostika, profili dece, sveska grešaka, PWA, backend) prešao je u privatni repozitorijum. Licenca je CC BY-NC 4.0, a komercijalna upotreba se plaća.
- **Podaci:** ravni fajlovi `topics.json`, `dependencies.json` i `questions.json` (uz isti sadržaj podeljen po predmetima). Uz njih idu stavke standarda sa ocenom pouzdanosti mapiranja (`exact`/`inferred`) i `data/mappings/`, gde su teme preslikane na udžbenike drugih izdavača.
- **Provere:** `validate.py`; `verify_questions.py`, koji odgovore računa Python izrazom kroz `ast` beli spisak, sa tolerancijom za float; `check_figures.py`; `check_doc_numbers.py`, koji proverava da li brojevi u dokumentima odgovaraju podacima; „drugi prolaz“, odnosno slepo rešavanje. Odgovori slepih rešavača čuvaju se u `data/_second_pass/` kao dokaz.
- **Izdanja:** GitHub Releases. Verzija je datum, a uz nju ide zip paket podataka i opis podataka.

## 2. Gde je Znanjograf već jači

| Oblast | Znanjograf | cn-math-taxonomy |
|---|---|---|
| Provera odgovora | S-izraz računat u `Fraction`, bez `eval` | Python izraz kroz `ast` beli spisak, float s tolerancijom |
| Slepi prolaz | svaki zadatak 1–6. razreda, s kapijom sumnje (`unique`, `assumptions`, branjive ponude) | samo deo zadataka; srednja škola nema slepi prolaz |
| Grane | protivnički pregled u krugovima, strogi test | „hard/soft je AI procena, nepregledano“ |
| Evidencija | `ledger.json` s hešom: izmena posle prolaza čini zapis zastarelim | statičan `verification_report.json` |
| Pokrivenost programa | kapija V7 u oba smera, `unmapped.json` s razlogom | samo upozorenje (`STRICT_STANDARDS` opcija) |
| Pisma i sajt | latinica i ćirilica; sajt je otvoren (MIT) | sajt zatvoren |
| Licenca podataka | CC BY 4.0, dozvoljena i komercijalna upotreba | CC BY-NC 4.0 |

## 3. Šta nedostaje i vredi uraditi

Stanje „kod nas“ je izmereno `python3 -m zg status` 28. 11. 2026.

| # | Nedostatak | Kod cn | Kod nas | Prioritet | Plan |
|---|---|---|---|---|---|
| 1 | **Sadržaj 5–8. razreda nije prošao kapije.** 8. razred nema nijedan zadatak; u evidenciji su zastareli `verify` za 5–7. razred (132, 140 i 120), `blind-solve` (22, 20 i 120) i svih 209 grana 5–8. razreda; 1. razred ima 4 zastarele grane, a 3. i 4. razred po jedan zastareo `verify` | pun obim | 1–4. razred završen | P0 | [sadržaj](../plans/2026-11-28-content-5-8-and-2027.md) |
| 2 | **Brojevi u dokumentima kucani ručno, i već netačni.** `docs/program.md:103` i `docs/poznata-ogranicenja.md:5` kažu „112 tema, 448 zadataka“, a u podacima je 233 i 840 | `check_doc_numbers.py` | proverava se samo tabela u README-u | P0 | [brojevi](../plans/2026-11-28-doc-counts.md) |
| 3 | **Postupak pregleda živi van repozitorijuma.** Uputstva rešavačima i čitaocima grana (`SOLVER-`, `READER-`, `EDGE-REVIEW-BRIEF.md`) i skripte (`accept.py`, `partial-diff.py`, `edge_packet.py`) su u `_work/`, koji git ignoriše; odgovori rešavača se ne čuvaju | `scripts/second_pass.py`, odgovori u `data/_second_pass/` | nova sesija ne može da ponovi pregled | P0 | [kapije](../plans/2026-11-28-review-gates.md) |
| 4 | **Slepi klasifikator i test ponuda nemaju komande** (`classify`, `cueing`: `never_run` u svakom razredu) | dnevnik izmena ometača | spec §9.6–9.7 propisuje, nije urađeno | P1 | [kapije](../plans/2026-11-28-review-gates.md) |
| 5 | **Izdanja programa 2027/28. za 1. i 5. razred** (spec §3, faze 1, 3 i 4). Ti programi važe od septembra 2027. | usklađivanje s revizijom standarda 2025 (`moe2025-alignment.md`) | nije upisano | P1 | [sadržaj](../plans/2026-11-28-content-5-8-and-2027.md), deo B |
| 6 | **Nastavnički pregled:** nema lista za štampu ni komande za upis pregleda. Provera i prikaz za `review/teachers.json` postoje, ali fajl ne postoji | nema ni oni | spec §7, §9.9, §12.1 | P1 | [pregled](../plans/2026-11-28-teacher-review.md) |
| 7 | **Verzionisano izdanje podataka:** zip s oba pisma i opisom podataka, verzija je datum | Releases `v2026.11.27` + zip + opis | nema taga ni izdanja (spec faza 8) | P1 | [izdanje](../plans/2026-11-28-data-release.md) |
| 8 | **Preslikavanje na udžbenike izdavača.** Tema ostaje jedna, a preslikavanje kaže gde je u udžbeniku izdavača X | `data/mappings/` i `docs/edition-mappings.md` | teme su vezane za program, ne za udžbenik | P2 | posle odluke (§5) |
| 9 | **Sajt, rezultat:** put popravke kao graf s označenim rupama; slika za deljenje; izbor dubine okoline na mapi (1, 2, 3 nivoa ili svi preci); demo veza „probaj odmah“ | sve postoji | put je lista, deljenje je veza | P2 | posle odluke (§5) |
| 10 | **README:** snimci ekrana i demo veza; `README.en.md` (spec §4 ga navodi) | 7 snimaka, demo veza | nema | P2 | posle sadržaja |
| 11 | **Zajednica:** `CODE_OF_CONDUCT.md`, šablon za PR, `ISSUE_TEMPLATE/config.yml` | sve postoji | samo issue šabloni | P3 | sitno, jedan komit |
| 12 | **Tabela u README-u:** broj čvrstih i mekih grana po razredu | čvrste i meke po nivou | samo ukupan broj grana | P3 | [brojevi](../plans/2026-11-28-doc-counts.md), zadatak 3 |

## 4. Kod cn postoji, a Znanjograf to namerno nema (spec §15)

| Stavka | Preporuka |
|---|---|
| Drugi predmeti, srednja škola | Ostaje van obima. `--subject` već postoji, pa put ostaje otvoren. |
| Napredni nivo (`advanced`, `challenge`) | Ostaje van obima: dijagnostika traži osnovni i standardni nivo. |
| Kratak tekstualni odgovor i samoprocena (`short`, `self`) | Ostaje van obima: mašinska provera svakog odgovora je prednost. |
| Profili dece, sveska grešaka, PWA, backend, nalozi | Ostaje van obima: odgovori ne napuštaju pregledač. |
| Ravan izvoz u jednom fajlu | `_site/podaci/index.lat.json` to već daje; izdanje (plan 7) ga pakuje. |
| **4–5 zadataka po temi (kod nas tačno 4)** | **Razmotriti.** Sa 4 zadatka ponovni test brzo vraća iste zadatke. Peti i šesti zadatak dodati posle plana za sadržaj. |
| **Višestruki numerički odgovor (`unordered`)** | **Za 8. razred pitati jednu nepoznatu** (npr. „koliko je $x$“). Polje dodati tek ako slepi prolaz pokaže potrebu. |
| **Slike ponuda i slike tela** | 8. razred su većinom tela, a spec isključuje njihove slike. Zadaci se pišu tekstom (dozvoljeno); slike tela su posebna odluka posle 8. razreda. |

Jedna rupa nije iz cn nego naša: `points_to` se proverava, ali ga motor ne koristi. Pogrešna ponuda mogla bi da odvede dijagnostiku pravo na pretka na koga pokazuje. To je kandidat za posle plana za sadržaj.

## 5. Odluke koje čekaju vlasnika

1. **Udžbenici (#8):** kojih izdavača (Klett, Novi Logos, Zavod za udžbenike, BIGZ, Eduka, Gerundijum…) i šta se upisuje. Predlog: samo naziv poglavlja i strana, kao činjenica s uputom na izdanje, bez ikakvog teksta iz udžbenika.
2. **Slika za deljenje (#9):** sa QR kodom ili bez njega. QR traži sopstveni koder (nijedan CDN, samo standardna biblioteka), a bez QR-a slika nosi samo adresu sajta.
3. **Odgovori rešavača kao dokaz (#3):** da li se čuvaju u repozitorijumu (`evidence/`). Kod cn su javni, ali uvećavaju repozitorijum.

## 6. Redosled

1. [Brojevi u dokumentima](../plans/2026-11-28-doc-counts.md): mali posao, odmah ispravlja netačne dokumente.
2. [Postupak i kapije pregleda](../plans/2026-11-28-review-gates.md): bez njih se 5–8. razred ne može pregledati ponovljivo.
3. [Sadržaj 5–8. razreda i izdanja 2027/28](../plans/2026-11-28-content-5-8-and-2027.md): najveći deo posla.
4. [Nastavnički pregled](../plans/2026-11-28-teacher-review.md).
5. [Izdanje podataka](../plans/2026-11-28-data-release.md): kad je 1–8. razred zelen; to je faza 8 iz spec-a.
6. Stavke 8–11 iz §3, posle odluka iz §5.
