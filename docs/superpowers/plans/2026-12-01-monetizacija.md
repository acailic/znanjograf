# Monetizacija Znanjografa: PDF pilot, Matura pas i ponuda za profesore

**Datum:** 1. 12. 2026.

**Status:** sačuvan plan za buduće razmatranje; implementacija trenutno nije cilj. Ovaj dokument nije nalog za pokretanje razvoja, prodaje, prikupljanja kontakata ili oglašavanja.

**Osnova:** odluke vlasnika iz razgovora i postojeći [brief o završnom ispitu 2026/27.](../../briefs/zavrsni-ispit-2026-2027.md). Tržišne pretpostavke, cene i podaci o ispitu nisu nezavisno provereni u okviru ovog plana.

## 1. Polazne odluke i dokumentacija

Prva ponuda je **personalizovana PDF zbirka za 690 RSD**, uz ručnu pripremu i isporuku. Postojeća dijagnostika, mapa, sveska, plan vežbanja, štampanje i izvoz ostaju besplatni.

Pošto još nema firme ili preduzetnika za naplatu, prva faza obuhvata demonstracione zbirke i prikupljanje interesovanja odraslih. Naplata počinje nakon organizovanja prodaje, izdavanja računa i uslova kupovine.

Kada monetizacija postane aktivan cilj, u `docs/superpowers/plans/` pripremiti četiri povezana implementaciona plana: PDF pilot, Matura pas, B2B pilot i predstavljanje ponude. Svaki treba da sadrži ponudu, tok korisnika, troškove, kriterijume uspeha i uslove za sledeću fazu. Za sada je dogovor sačuvan u ovom dokumentu.

Cene i pretpostavke o kupovnim navikama roditelja predstavljaju hipoteze za ispitivanje. Datumi ispita iz postojećeg briefa ostaju neprovereni do pripreme javne ponude.

## 2. Prva ponuda: personalizovana PDF zbirka

**Ponuda:** odabir i obrada zadataka iz postojeće javne banke, sa pregledanim rešenjima korak po korak, prostorom za rad i predlogom redosleda vežbanja.

- Standardna zbirka pokriva tri odabrane teme, sa po četiri zadatka. Roditelj unapred vidi teme i broj zadataka. Ako bira jednu ili dve teme, pre potvrde dobija tačan obim manje zbirke po istoj ceni.
- Zadaci prate redosled preduslova. Već rešeni zadaci mogu se pojaviti ponovo; ponuda to jasno navodi.
- PDF ima deo za samostalan rad, odvojena rešenja, kratka uputstva roditelju i izvor/licencu korišćenih zadataka. Dostupan je u oba pisma i pripremljen za crno-belu A4 štampu.
- Personalizacija znači izbor tema prema proveri i izboru korisnika. Ne traže se ime deteta, škola, ocene ili odgovori.
- Pre prve prodaje nastavnik pregleda predloške objašnjenja i reprezentativne zbirke. Svaka porudžbina prolazi proveru izabranih zadataka, rešenja i preloma stranica.

**Tok:** kratka provera → predlog tema → pregled obima zbirke → roditelj šalje zahtev → potvrda sadržaja i cene → uplata → PDF na imejl roditelja.

Za pilot koristiti namenski poslovni imejl i, kada prodaja bude organizovana, uplatu na poslovni račun. Rok isporuke je dva radna dana od potvrđene uplate i dogovorenih tema. Pilot ograničiti na deset porudžbina istovremeno; po popunjavanju kapaciteta primati prijave na listu čekanja.

Postojeći JSON izvoz sadrži odgovore učenika. Dodati poseban **sažetak za pripremu zbirke**, sa verzijom formata, pismom i izabranim identifikatorima tema. Korisnik vidi sažetak pre nego što ga sam pošalje; odgovori i celokupna sesija ne ulaze u njega.

## 3. Sledeće ponude: Matura pas i B2B

### Matura pas — radna cena 1.990 RSD

Razvijati posle prvih deset plaćenih PDF porudžbina i procene njihove korisnosti i troškova.

Paket uključuje jednu personalizovanu zbirku, dodatni raspored pripreme do ispita i ponovljiva polaganja probnih testova. Kupcu ranije zbirke priznaje se svih 690 RSD, pa doplata iznosi 1.300 RSD.

- Postojeći sedmodnevni plan ostaje besplatan; dodatna vrednost pasa je raspored pripreme kroz duži period i probni ispiti.
- Pre razvoja ispita napraviti pregled pokrivenosti pet oblasti i stručnu specifikaciju raspodele zadataka. Trenutni nivoi `basic` i `standard` ne predstavljaju automatski tri nivoa završnog ispita.
- Format od 20 zadataka i 120 minuta je polazni zahtev iz briefa koji treba potvrditi pre objave. Omogućiti i vežbanje bez tajmera.
- „Neograničeno“ znači neograničen broj pokušaja iz jasno opisane, konačne banke zadataka.
- Prikazivati ostvareni rezultat na konkretnom probnom testu. Prognoza zvaničnih bodova ostaje izvan prve verzije.
- Sezonsko važenje i tačan datum isteka navesti pre kupovine, nakon potvrde kalendara. Nema automatskog obnavljanja.

Automatsku naplatu i proveru prava pristupa razraditi kao zasebnu fazu nakon pilota; naplata se ne može zaštititi samo zastavicom u `localStorage`.

### B2B — pilot sa tri privatna profesora

Radna ponuda je **2.900 RSD za 30 dana**, po profesoru, za najviše deset pripremljenih paketa. Paket obuhvata zbirku i izveštaj za roditelja: proverene teme, zapažene teškoće i predlog sledećih časova.

Profesor koristi lokalne oznake učenika i sam čuva vezu između oznake i imena. Za pilot se ne uvode centralna baza učenika ni školski nalozi. Naplaćuje se priprema materijala i izveštaja; postojeći javni alat ostaje dostupan.

Pro naloge, grupne preglede i godišnje pakete planirati tek ako najmanje dva od tri profesora zatraže nastavak uz plaćanje.

## 4. Predstavljanje i prodajni tok

Predviđeni javni ulaz je **`grafznanja.rs/matura`**, uz proveru raspoloživosti i konfiguracije domena pre objave. Naziv proizvoda ostaje Znanjograf.

Stranica prikazuje kratku proveru, primer rezultata, uzorak PDF-a, sadržaj ponude, cenu, rok isporuke i razliku između besplatnih i plaćenih mogućnosti. Dok prodaja nije spremna, glavni poziv je „Pošaljite mi primer i obavestite me kada zbirka bude dostupna“.

Prve poruke za ispitivanje:

- **„Pre nego što kreneš kroz celu zbirku, proveri šta prvo treba da vežbaš.“**
- **„Gde je zapelo u matematici? Pronađi sledeći korak za malu maturu.“**
- **„Zbirka prema temama koje ti treba da ponoviš — spremna za štampu.“**

Tvrdnju „10 minuta“ koristiti tek nakon merenja trajanja provere. Oglasi ne obećavaju sigurne dodatne bodove, željenu gimnaziju ili tačnu prognozu rezultata.

Prvi kanal su razgovori sa roditeljima i profesorima i demonstracione zbirke. Plaćene oglase planirati nakon prvih porudžbina i poznatog troška isporuke. Evidentirati izvor prijave i kupovinu kroz poslovnu evidenciju, bez praćenja ponašanja deteta.

## 5. Provere i kriterijumi nastavka

Pre pilota proveriti oba pisma, štampu, formule, raspored rešenja i podudarnost kupljenih tema sa PDF-om. Pokriti praznu dijagnostiku, nedovoljno tema, zastareo identifikator teme, ponovljenu porudžbinu i isporuku bez podataka deteta.

Za svaku porudžbinu zabeležiti vreme pripreme i pregleda, troškove naplate, ispravke, povraćaje i kratku povratnu informaciju roditelja.

Prvi poslovni pregled sledi nakon deset plaćenih porudžbina ili četiri nedelje prodaje. Ciljevi pilota su:

- najmanje sedam kupaca potvrđuje da je zbirka korišćena;
- svaka zbirka isporučena je u obećanom roku;
- sve prijavljene greške sadržaja su ispravljene;
- prihod pokriva stvarne troškove, uključujući rad na pripremi i pregledu.

Ako ciljevi nisu ispunjeni, prvo doraditi obim, proces ili cenu PDF-a. Razvoj Matura pasa počinje kada pilot pokaže da korisnici koriste materijal i da se može održivo isporučivati.
