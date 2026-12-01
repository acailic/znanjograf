# Dnevnik promena

Dnevnik beleži šta je promenjeno, koliko i kako je provereno, po danima, najnovije prvo. Ukupna stanja ovde ne stoje: tabela u [README-u](README.md) se generiše iz podataka i proverava u svakoj automatskoj proveri, a šta je od sadržaja prošlo koju proveru kaže [evidencija](docs/poznata-ogranicenja.md).

Sadržaj pišu AI modeli po [autorskom vodiču](docs/autorski-vodic.md), a provode ga programske kapije, slepi prolaz i protivnički pregled grana. Nijedan nastavnik ga do sada nije pregledao. „Čitalac u ulozi nastavnika“ u dnevniku je AI model kojem su dati odgovori i objašnjenja, ne nastavnik.

## 2026-12-01

- **Grane G8:** tri obrazloženja mekih grana precizirana su prema aktuelnim standardnim zadacima; preostala 23 zastarela zapisa čekaju svež pregled. Programske kapije i Node testovi prolaze.

## 2026-11-30

**Pregled pristupačnosti sajta**

- Pregled od 30. novembra 2026 (alat axe-core 4.10.2 na svim vrstama stranica u Chromiumu, a na gradnji s popravkama i u Firefoxu i WebKitu; pa ručno u Chromiumu: tastatura, širine 320 i 640 piksela, veličine meta, vidljivost fokusa, imena kontrola; širine, veličine meta, prelazak fokusa i vidljivost fokusa ponovljeni su skriptom u Firefoxu i WebKitu (vidljivost fokusa u WebKitu samo na kontrolama na kojima se Tab zaustavio), a redosled fokusa i u Firefoxu; razmak u tekstu (Chromium, Firefox, WebKit) i zamka fokusa (Chromium, Firefox, u WebKitu na dva ekrana) provereni su skriptom, bez naliza; uveče su provere ponovljene skriptom u sva tri pregledača na gradnji s izmenama unetim tokom dana i na sedamnaest ekrana, svesku grešaka i mapu u bojama uključivo, a dodata su preklapanje teksta i uvećanje teksta na 200 % — bez klizanja na 1280 piksela, bez sečenog teksta i bez preklapanja) našao je pet nedostataka, svi popravljeni: traka napretka u dijagnostici nije imala pristupačno ime; u detalju teme na mapi bile su dve ugnježđene orijentacione tačke istog imena; list za pregled je preskakao nivoe naslova (33 mesta) i, dok se učitavao, nije imao naslov prvog nivoa; link „Preskoči na sadržaj“ virio je preko zaglavlja kad se tekst udvostruči na 320 piksela, jer je bio skriven fiksnih sto piksela iznad stranice; legende na mapi su imale ime bez uloge.
- Šta stoji: jezik stranice u oba pisma, veza za preskakanje, vidljiva ivica fokusa, prelazak fokusa na novi sadržaj, imena svih kontrola, opisi slika, nema horizontalnog klizanja na uskim širinama, veličina meta, smanjeno kretanje i štampa. Šta nije provereno i ograničenja stoje u [Pristupačnosti](docs/pristupacnost.md).
- Test `tests/node/a11y.test.js` drži popravke: bez njih pada na sva šest mesta (pet popravaka).
- Pojačani kontrast u pregledaču posmatran je na slici, u Chromiumu, na sedam ekrana: tekst, veze, dugmad, polja, kartice i brojevi koraka čitki su i oivičeni. Kućice legende na mapi, osim isprekidane, u tom se režimu postaju iste, a boja je na mapi i inače jedini znak stanja; to je upisano među ograničenja i nije popravljeno.

**Popravke po odlukama vlasnika (od 5.30 do 8 h)**

- Odluke o nivou zadataka, šavovima kataloga, testu ponuda i zadacima konstrukcije zapisane su u [planu etiketa i ponuda](docs/superpowers/plans/2026-11-30-labels-and-offers.md) (odeljak 7). Šta je izvršeno, šta čeka i šta sledi stoji u odeljku 8.
- **Šavovi kataloga:** sažeci 34 teme prepisani su tako da kažu šta pripada kojoj od dve susedne teme (1. razred 8, 3. razred 1, 6. razred 9, 7. razred 12, 8. razred 4). Klasifikator 7. razreda je posle toga ponovljen i upisan u evidenciju.
- **Zadaci prema ulozi u presudi:** po jedan agent po razredu izmenio je 144 zadatka (po razredu 40, 25, 9, 10, 12, 26, 14, 8). Drugi standardni zadatak koji je čitalac video kao jedan korak prepisan je u višekorak ili prenos; osnovni zadatak koji je video kao složen sveden je na jedan korak; prvi standardni zadatak bez situacije dobio je situaciju. U istom prolazu popravljeni su nalazi skena (odgovor u tekstu ili natpisu slike) i zadaci čiji tekst nije kazivao šta ispituju. Nijednom zadatku nisu promenjeni nivo ni tip.
- **Zadaci konstrukcije** 5. i 6. razreda: ponude više nisu celi postupci, od kojih je samo tačan unutrašnje dosledan, nego po jedan sledeći korak.
- **Test ponuda:** čitalac uz svaki izbor upisuje obrazac po kome je birao (`račun`, `formula`, `tvrdnja`, `nalepnica`, `oblik`) ili `novčić`. `cueing diff` računa $p$ samo na pogotke s obrascem, a svaki pogodak sa strukturnim obrascem prijavljuje kao nalaz o zadatku, bez obzira na $p$ razreda.
- **Provera:** slepi prolaz izmenjenih zadataka upisan je za 2–4. i 6–8. razred; `blind diff` od tada poredi odgovor rešavača po vrednosti, kao sajt. Pregled grana 1. razreda omekšao je dve grane, prepisao jednu rečenicu i ukinuo jednu suvišnu granu; u 3. razredu prepisane su dve rečenice. Drugi krug klasifikatora, testa ponuda i pregleda grana za ostale razrede je u toku i još nije upisan u evidenciju.

**Alat i sajt: postupak pregleda u repozitorijumu**

- Četiri paralelna agenta, svaki u svom worktree-u svedenom na jedan zadatak plana kapija pregleda, implementirala su ono što je do juče stajalo van repozitorijuma, u ignorisanom `_work/`: uputstva za rešavača, čitaoca u ulozi nastavnika i pregledača grana sada su u `docs/briefs/` (uz ona za klasifikator, test ponuda i sken: šest uputstava, bez apsolutnih putanja, datuma i brojeva krugova); `blind sheet --stale` daje samo zadatke promenjene od poslednjeg slepog prolaza, `--out-dir --slices K` deli list na delove, a `blind diff` prima više fajlova odgovora, prihvata račun drugačije napisan a iste vrednosti (samo kroz `dsl.parse` i `mathcheck.evaluate`, nikad `eval`) i račun koji je čovek prihvatio ručno (`--accept`), te prijavljuje id koji nije zadatak razreda kao `unknown` umesto da ga prećutkuje; `edges packet --grade R` piše pakete grana za protivnički pregled (`g<R>-edges-<k>.json`, po oblasti i redosledu u fajlu, sa standardnim zadacima teme i svim zadacima prethodne teme, bez objašnjenja i računa), a `scan --grade R` izlistava zadatke čiji je odgovor vidljiv u tekstu, u opisu slike, ili kao tekst tačne ponude u pitanju (u trenutku pisanja: 60 kandidata, po razredu 15, 8, 6, 4, 7, 12, 7, 1; sken nije kapija u evidenciji dok vlasnik ne odluči).
**Popravke sadržaja po nalazima (30. 11. ujutro)**

- **Sken odgovora u tekstu, 3. i 4. razred:** šest zadataka je rekonstruisano tako da odgovor više ne stoji u tekstu ni u natpisu slike (brojevne prave s natpisima samo uz okrugle brojeve i tačkom na crtici bez natpisa; razlomci s različitim imeniocima i „polovina“ rečju; ugao od $100$ stepeni u tekstu umesto „širi od pravog“ u natpisu; mreža kocke čiji treći oblik nije razlikovan brojem kvadrata). Rešavač je u jednom od njih našao branjivu pogrešnu ponudu i nemoguću priču (9/8 čokolade), pa je zadatak ponovo prepravljen (Mila $\frac{1}{8}$, desni oblik traka od šest kvadrata, „sklopiti“ umesto „slepiti“) i ponovo dat rešavačima: sada čisto. Ključ listova je učen da nastaje u istom mezovanju kao i list (bez toga je ključ imenovao pogrešne zadatke), a prijem istog računa čita i razlomak napisan u LaTeX-u (`\frac{1}{2}` = `(/ 1 2)`), jer je `check` kod ponuda doslovan tekst tačne ponude.
- **Ponude koje odaju odgovor, pilot:** u 3. razredu je prepisano 12 zadataka (sve ponude sada paralelnog oblika, mamci su zablude o temi, bez računa koji se može proveriti među ponudama); novi čitalac pogađa 16 od 34 ($p = 0{,}049$; pre 19 od 34) — bolje, ali i dalje pada. U 6. razredu je prepisano 18 zadataka; novi čitalac pogađa 19 od 34 ($p = 0{,}0004$) — bez promene, jer su zadaci konstrukcije po konstrukciji takvi da je tačan postupak jedini dosledan. Slepi prolaz izmenjenih ponuda: 3. razred 12 od 12, 6. razred 17 od 18 (oba rešavača ocenila su jednu ponudu branjivom; zadatak čeka prepravku). Ocene branjivosti koje su se razlikovale među rešavačima rešene su drugim nezavisnim rešavačem, ne presuđivanjem.
- **Evidencija po zadatku:** `ledger mark --only-ids` zabeležava samo zadatke koje je kapija prošla, pa `zg status` za klasifikator pokazuje koliko je potvrđeno, a koliko ne, umesto `never_run`; `classify sheet --stale` daje samo zadatke promenjene od poslednjeg prolaza. Stanje posle noći: `verify`, `blind-solve` i `edges` potpuno važeći za 1–8. razred osim jednog zadatka 6. razreda; `classify` 747 od 932 potvrđeno bar jednim čitaocem (drugi prolaz za 3. i 6. razred dodao je dvadeset); `cueing` 1. i 7. razred (4. razred je prvi čitalac prošao s 9 od 24, a drugi, koji je sistematski tražio račun među ponudama i porodice formula, pao s 13 od 24, $p = 0{,}018$; oznake 4. razreda su zato uklonjene iz evidencije, a nalaz o zavisnosti od čitaoca upisan u plan).

**Test ponuda, prvi prolaz na svih osam razreda**

- Jedan čitalac je video samo ponude (šifrovane oznake, izmešan redosled) i pogađao tačnu: prošlo je u 1. (22 od 52, $p = 0{,}077$), 4. (9 od 24, $p = 0{,}335$) i 7. razredu (17 od 41, $p = 0{,}067$); palo je u 2. (11 od 21, $p = 0{,}047$), 3. (19 od 34, $p = 0{,}005$), 5. (17 od 38, $p = 0{,}031$), 6. (20 od 34, $p = 0{,}0003$) i 8. (9 od 19, $p = 0{,}039$). Za svaki pogodak čitalac je zapisao šta je tačnu ponudu izdvojilo: u 6. razredu šest od šest zadataka konstrukcije, jer je tačan postupak jedini unutrašnje dosledan; zatim samoproverljiv račun među ponudama, prepisana definicija, očigledno netačne pogrešne ponude, i znaci oblika (najokruglija, najduža). Evidencija beleži 1, 4. i 7. razred; spisak pogodaka i trijaža stoje u planu `docs/superpowers/plans/2026-11-30-labels-and-offers.md`.

**Slepi klasifikator, prvi prolaz na svih osam razreda**

- Po jedan nezavisni čitalac po razredu dobio je zadatke bez odgovora, objašnjenja, nivoa i teme, sa šifrovanim oznakama, i katalog tema do tog razreda; imenovao je temu, nivo i najniži razred koji razume tekst. Od 932 zadatka potvrđeno je 727 (1. razred 102 od 148, 2. 81 od 100, 3. 92 od 112, 4. 73 od 88, 5. 123 od 132, 6. 96 od 140, 7. 90 od 120, 8. 70 od 92); evidencija za kapiju `classify` beleži upravo te zadatke, a 205 nezabeleženih su nalaz. Od toga: 37 definicionih (prvi standardni zadatak, direktan iz života, u uputstvu je bio opisan kao „više koraka“, pa je ispravljen), 65 neslaganja o nivou (čitalac u „standardnom“ četvrtom zadatku vidi jedan korak) i 103 o temi, od čega većina na šavovima kataloga gde se sažeci dve tema preklapaju (Proporcija i Direktna proporcionalnost, Kvadratni koren i Realni brojevi, Stavovi podudarnosti i Podudarnost trouglova…). Nijedan zadatak nije pročitan kao da zahteva viši razred od svog. Šest jezičkih grešaka pronađenih u napomenama čitalaca popravljeno je odmah (komit `169d9e6`) i dato novim rešavačima. Ceo spisak, podeljen po tome ko odlučuje i šta se menja, stoji u planu `docs/superpowers/plans/2026-11-30-labels-and-offers.md`.
- Sken odgovora u tekstu (`python3 -m zg scan`) izlistao je 60 kandidata (po razredu 15, 8, 6, 4, 7, 12, 7, 1); čitalac s odgovorom na vidiku presudio je: 5 zadatka se rešava prepisivanjem (`copy`), 39 je graničnih (odgovor je jedan od dva ili tri broja iz teksta ili natpisa slike), 16 je u redu. Za svaki `copy` i `borderline` dat je predlog ispravke koji menja podatke ili pitanje, a ne temu ni nivo.

- Listovi klasifikatora i testa ponuda šifruju oznaku zadatka (`q001`…): prava oznaka (`mat-obim-po-obrascu-q3`) nosi ime teme, pa je prvi probni prolaz klasifikatora bio slep samo nominalno. Ključ koji prevodi oznake upisuje se pored lista (`<list>.key.json`), a čitalac ga ne otvara. Zbog toga su probni prolazi 3. i 4. razreda izvedeni pre popravke odbačeni i ponovljeni.

**CI**

- Akcije u automatskoj proveri prebačene su na verzije koje rade na Node 24 (`checkout` v6, `setup-python` v6, `setup-node` v6, `upload-pages-artifact` v5, `deploy-pages` v5). Do sada je GitHub uz svako pokretanje javljao da su stare verzije na Node 20 zastarele i da ih prisilno pokreće na Node 24; ista zamena vredi za korak koji pakuje sajt, jer stara verzija te akcije zove još stariju akciju za otpremanje.

## 2026-11-29

**Alat i sajt**

- Dve kapije koje su do sada imale samo mesto u evidenciji dobile su komande. `python3 -m zg classify sheet` daje čitaocu zadatke bez etiketa i katalog tema do tog razreda, a `classify diff` poredi temu, nivo i najniži razred koje je čitalac iščitao s bankom (`topic`, `level`, `grade`, `missing`, `unknown`). `python3 -m zg cueing sheet` daje samo ponude, u izmešanom redosledu, a `cueing diff` računa tačnu verovatnoću (u razlomku, dinamičkim programiranjem) da je toliko pogodaka postignuto slučajno; ispod $1/20$ ponude odaju odgovor, a pogođeni zadaci se ispisuju kao kandidati za prepravku. Oba lista se pišu na ćirilici po defaultu, kao i list slepog prolaza. Uputstva za čitaoce su u `docs/briefs/classifier.md` i `docs/briefs/cueing.md`. Prolazi još nisu sprovedeni: `python3 -m zg status` za `classify` i `cueing` i dalje pokazuje `never_run` za svih osam razreda.
- Novo pravilo provere `V5-forward-in-grade`: prethodna tema iz istog razreda mora da stoji u `topics.json` pre teme koja je zahteva, jer je redosled tema ujedno i redosled učenja unutar razreda. Do sada se takva grana mogla naći samo pomoćnom skriptom; njome je u objavljenim podacima nađeno pet, a sve su do prethodnog komita uklonjene, pa provera odmah prolazi. Suprotni par grana u istom razredu sada nosi i ovaj kod pored `V5-reverse-pair` i `V6-cycle`, jer obrnuta grana nužno vodi unapred.
- U autorskom vodiču ispravljena je rečenica koja je govorila da alat sam odbacuje suvišnu granu: on je prijavljuje kao grešku, kako već stoji u opisu formata.

**Grane 5–8. razreda: protivnički pregled čvrstih grana nezavisnim čitaocem i evidencija po paketu**

- Protivnički pregled nezavisnog čitaoca, koji nije pisao ni grane ni zadatke i video je zadatke obeju tema, obuhvatio je sedamnaest čvrstih grana 5–8. razreda: prošlo je osam, četiri čvrste grane ocenjene su prejakim i omekšane, a pet rečenica netačnim. Omekšane su grane „Aritmetička sredina“ prema „Pismeno deljenje“ u 5. razredu, „Sabiranje i oduzimanje duži“ prema „Merenje dužine lenjirom“ u 5. razredu, „Linearna jednačina i nejednačina s jednom nepoznatom“ prema „Jednačina i nejednačina u skupu racionalnih brojeva“ u 8. razredu i „Zapremina piramide“ prema „Piramida: pojam, vrste i elementi“ u 8. razredu. Netačna rečenica je prepisana na pet granama: „Razmera“ prema „Tablično deljenje“ u 5. razredu, „Stepen s prirodnim izložiocem“ prema „Kvadrat racionalnog broja“ u 7. razredu, „Pitagorina teorema“ prema „Kvadratni koren“ u 7. razredu, „Centralni i periferijski ugao“ prema „Uglovi trougla i zbir uglova“ u 7. razredu i „Rotacija“ prema „Centralna simetrija i translacija“ u 7. razredu.
- Rezultat: 5. razred 46 → 45 grana (čvrstih 3 → 0); 6. razred 67 → 67 grana (čvrstih 1 → 1); 7. razred 47 → 47 grana (čvrstih 9 → 9); 8. razred 42 → 42 grana (čvrstih 4 → 2). Čvrstih grana u celom grafu ostalo je 34 (bilo ih je 39). Ukinuta je grana „Sabiranje i oduzimanje duži“ prema „Merenje dužine lenjirom“ u 5. razredu, jer posle omekšanja do iste teme već vodi drugi put. U 5. razredu tako nema nijedne čvrste grane: dijagnostika u njem iz rešenih zadataka ne izvodi znanje prethodne teme, nego ga ispituje.
- Zadaci prethodnih tema iz 1–4. razreda menjani su u prethodnim komitima, pa je 21 grana 5–8. razreda imala paket drugačiji od onoga koji je čitalac video kad ih je poslednji put presudio; pregledano ih je ponovo: prošlo je šesnaest, četiri rečenice su prepisane, a za jednu granu je traženo da bude čvrsta („Tabela i kružni dijagram“ prema „Prikaz podataka tabelom i dijagramom“ u 5. razredu), ali je posle ponovnog pregleda ostala meka; rečenica joj je prepisana.
- Svaka grana čija se jačina ili rečenica tog dana promenila data je ponovo novim čitaocima, u dva kruga: u prvom krugu, na trinaest grana, prošlo je deset, jedna čvrsta grana ocenjena je prejakom i omekšana („Razmera“ prema „Tablično deljenje“), a dve rečenice netačnim; u drugom krugu, na tri grane, prošle su tri.
- Evidencija: presuda za granu 5–8. razreda sada se računa samo dok njen paket odgovara grani i zadacima obeju tema, kao i za 1–4. razred. `python3 -m zg status` pokazuje, za kapiju `edges`, 201 važeću granu i nijednu zastarelu u 5–8. razredu.

**Zadaci 1–4. razreda posle skena odgovora u tekstu i čitalaca u ulozi nastavnika**

- Sken odgovora u tekstu: 39 nalaza na isto toliko zadataka 1–4. razreda (1. razred 15, 2. 10, 3. 8, 4. 6): kod 28 je odgovor doslovno u pitanju, kod 9 je graničan slučaj, kod 1 je odgovor na slici i kod 1 je deo odgovora u tekstu. Popravljeno je 30 zadataka s ozbiljnim i srednjim nalazom (1. razred 12, 2. 9, 3. 4, 4. 5): svaki sada traži deo odgovora koji tekst ne imenuje ili nudi izbor. 9 sitnih nalaza nije menjano.
- Čitaoci u ulozi nastavnika pregledali su svih 448 zadataka 1–4. razreda (1. razred: četiri čitaoca, 2. i 3.: po tri čitaoca, 4.: dva čitaoca): 106 nalaza (3 ozbiljna, 32 srednja, 71 sitan), bez pogrešnog odgovora. Najteži nalazi: osam standardnih zadataka geometrije 1. razreda, u sedam tema, tražilo je upis brojeva pre teme o brojevima; uputstvo jednog zadatka 2. razreda koristilo je reč „brojilac“, koju nijedna tema tog razreda ne uvodi; broj $35$ trebalo je zaokružiti na najbližu deseticu, a on je jednako udaljen od obe; standardni zadatak teme „Izrazi s promenljivom“ (4. razred) rešavao se jednačinom s dvema operacijama, koja se uči u kasnijoj temi.
- Promenjeno je 95 zadataka u tekstu, ponudama ili slici. Četiri grane koje su vodile unapred u okviru svog razreda ukinute su, jer im standardni zadaci više ne opravdavaju (tri su bile čvrste): u 1. razredu od „Grupisanja predmeta“ ka „Brojevima do 10“, u 2. od „Dužine izlomljene linije“ ka „Merenju dužine lenjirom“, u 3. od „Paralelnih i normalnih pravih“ ka „Uglu i vrstama uglova“ i od „Decimalnog zapisa s jednom decimalom“ ka „Milimetru i kilometru“.
- Slepi prolaz: svi zadaci kojima je promenjen tekst, slika ili ponuda dati su novim rešavačima (1. razred 43 zadatka u šest krugova, 2. 23 zadatka u dva kruga, 3. 16 zadataka u jednom krugu, 4. 13 zadataka u dva kruga); odgovori novih rešavača slažu se s bankom, bez dva branjiva odgovora. Uz zapisan razlog odbačene su pretpostavke koje su znanje teme ili odčitanje sa slike, a 37 ocena pogrešne ponude svedeno je na „nije branjiva“ jer je ponuda zabluda koju zadatak namerno lovi. Broj računa drugačije napisanih, a prihvaćenih uz razlog, sada se broji po razredu zadatka (ranije je odgovor na zadatak drugog razreda brojan u razredu u čijem je fajlu stajao): 1. razred 18, 2. 12, 3. 34, 4. 40.

**Grane 1–4. razreda pod strogim testom**

- Protivnički test (autorski vodič, odeljak 3) ponovo je proveden pod strogim čitanjem na 180 grana: na 140 grana kojih su se izmene ticale (u 1. razredu na svih 73, jer je od pregleda 27. novembra standardne zadatke promenilo 21 od 37 tema; u 2. razredu na 23 grane, u 3. na 28 grana, u 4. na 16 grana) i na 40 grana 2. i 3. razreda koje raniji krugovi nisu obuhvatili strogim čitanjem (2. razred 18, 3. 22). Prošlo je 87, 68 čvrstih grana ocenjeno je prejakim, 11 mekih beskorisnim, a 14 rečenica netačnim.
- Rezultat po razredima: 1. razred 73 → 53 grana (čvrstih 39 → 6), 2. 42 → 38 (28 → 5), 3. 52 → 46 (25 → 2), 4. 36 → 35 (21 → 9). U 1. razredu nije ostala nijedna čvrsta grana ka „Brojevima do 10“: jedna je ukinuta jer je vodila unapred, a 11 je omekšano, jer standardni zadaci te teme traže brojanje unazad sa preskočenim brojem i ispravku pogrešnog brojanja, a učenik koji to ne ume ipak sabira, oduzima, poredi i čita dijagram običnim brojanjem unapred.
- Od objave do ovog komita: omekšano 88 grana (14 posle skena i čitalaca, pre strogog pregleda, i 74 u njemu); uklonjeno 35 (4 koje su vodile unapred, 13 beskorisnih i 18 kojima je posle omekšanja drugi put vodio do iste teme); dodate su četiri meke grane. Tri su dodate da tema ne ostane bez ijedne grane: „Merenje dužine lenjirom“ (2. razred) dobilo je meku granu ka brojevnoj pravoj, jer njegovi zadaci samo čitaju brojeve na lenjiru; „Podudarne figure“ (2. razred) meku granu ka geometrijskim figurama; „Krug i kružnica“ (3. razred) meku granu ka geometrijskim figurama, jer nijedan njen zadatak ne crta šestarom niti meri lenjirom. Četvrta vodi od novca ka oduzimanju do 100 bez prelaska (1. razred), za standardni zadatak koji pita koliko dinara novčanica vredi više od kovanice. Tema „Prava, kriva i izlomljena linija“ (1. razred) ostala je bez prethodne teme, jer nijedan njen zadatak ne koristi figure, pa je sada koren s napisanim razlogom.
- Grane izmenjene posle svakog kruga date su ponovo novim čitaocima, u šest krugova, na 105 presuda: 93 prošlo, 1 ocenjena prejakom, 10 dobilo netačnu rečenicu, jedan čitalac je tražio da grana bude čvrsta. Jedna je grana 4. razreda omekšana u ponovnom pregledu (upoređivanje razlomaka jednakih brojilaca prema upoređivanju razlomaka istih imenilaca); za drugu su se dva čitaoca razšli (mesna vrednost cifre prema brojevima do milion), pa je ostala meka, jer prejaka čvrsta grana preskače pravi uzrok.
- Nezavisni pregled komita (čitalac koji nije pisao ni grane ni zadatke, sa zadacima obeju tema) pročitao je svih 42 tadašnjih čvrstih grana 1–4. razreda i uzorak od 125 mekih: našao je 5 čvrstih grana koje test ne drži (na primer zadatak kojem dostači da kocka ima šest strana) i 17 rečenica koje su bile netačne ili loše sročene (najčešće jer je „nije potrebno“ važilo za jedan od dva standardna zadatka). Sve te grane sređene su i dato ih je na ponovni pregled.
- Evidencija grana za 1–4. razred sada sadrži samo presudu čiji paket odgovara grani i zadacima obeju tema; ranije su četiri grane 1. razreda stajale u njoj kao zastarele. Sadržaj je time na 233 teme, 374 grana i 932 zadatka.

**Sadržaj 8. razreda**

- Dodato: 23 teme, 42 grane (4 čvrste, 38 mekih) i 92 zadatka. Sadržaj je time narastao na 233 teme, 406 grana i 932 zadatka (razredi 1–8). Svih 11 ishoda izdanja `g8-2026` pokriva po jedna tema. Napomena „sadržaj se još upisuje“ više se ne ispisuje na stranicama sajta: gradnja je sama sklanja kad svaki razred dobije teme s zadacima.
- Slepi prolaz: tri rešavača (31, 31 i 30 zadataka); nijedan odgovor se nije razlikovao od banke i nijedan zadatak nije imao dva branjiva odgovora. Petnaest zadataka naložilo je pretpostavku, a četiri imala branjivu pogrešnu ponudu; osam je preformulisano, a kod deset je zapisan razlog zbog koga tekst ostaje. Posle pregleda grana, skena i čitalaca menjano je ukupno 33 zadatka i dato novim rešavačima u sedam krugova.
- Pregled grana protivnim testom u šest krugova: od 45 grana 8 je prošlo, 34 su ocenjene prejakima, 2 beskorisnima i 1 razlog netačnim; 36 grana je omekšano, 4 uklonjene i 1 meka grana dodata. Drugi krug na 33 izmenjene grane: 26 prošlo, 7 razloga prepisano. Treći krug na 20 grana posle izmena: 17 prošlo, 2 čvrste grane ocenjene prejakima i omekšane, 1 razlog prepisan. Četvrti krug na 12 i peti na 7 grana: sve prošle. Šesti krug na 2 grane čije je rečenice ispravio nezavisni pregled komita: 1 prošla, 1 razlog prepisan. Od 40 čvrstih grana pre pregleda ostale su 4.
- Pregled tri čitaoca u ulozi nastavnika (svih 92 zadatka): 27 nalaza (1 ozbiljan, 4 srednja, 22 sitna); nijedan pogrešan odgovor. Tema „Problemi linearnom jednačinom, nejednačinom ili sistemom“ premeštena je iza tema o sistemima, u celinu kojoj njen ishod pripada: stajala je pre njih, a objašnjenja njenih zadataka rešavala su sistemom. Dva standardna zadatka teme „Prizma“ nisu testirala prizmu (rešavali su se Ojlerovom formulom); zamenjena su zadatkom o broju stranica prizme i zadatkom o prostornoj dijagonali, pa je grana ka poliedru omekšana, a dodata je meka grana ka Pitagorinoj teoremi. Ostali nalazi tiču se objašnjenja (visina i apotema piramide nisu normale jedna na drugu; rešavanje sistemom u temi koja sistemu prethodi; duž koju ni tekst ni slika ne daju), naziva osnove piramide („osnova“, ne „osnovica“) i jezika.
- Sken odgovora u tekstu: četiri zadatka kod kojih je odgovor mogao da se prepisuje iz pitanja sada imaju druge brojeve.

**Mera ugla sada stoji u tekstu** (5. i 7. razred; ispravka posledice `a6361fd`)

- Šest zadataka pokazivalo je ugao i tražilo da se izmeri transporterom, a mera je bila upisana samo u opisu slike. Kad je sajt prestao da ispisuje opis ispod slike, učenik koji vidi sliku više nije mogao da dođe do mere: krakovi su na ekranu dugi dva do tri centimetra, a broja na slici nema. Pronašao je to čitalac u ulozi nastavnika u 5. razredu; pregled po vrsti slike našao je još dva zadatka u 7. razredu.
- U 5. razredu su dva zadatka o sabiranju uglova dobila meru u tekstu (bez slike), a tri zadatka teme „Merenje ugla i crtanje ugla“ zamenjena su zadacima o dveju skalama transportera, jer se merenje na ekranu ne može proveriti. U 7. razredu su dva zadatka o rotaciji dobila meru u tekstu, a slika je ostala kao ilustracija.
- Grana 5. razreda od merenja ugla ka uglu i vrstama uglova ocenjena je prejakom i omekšana, pa taj razred sada ima tri čvrste grane od 46. Grana 7. razreda od rotacije ka merenju ugla uklonjena je, jer nijedan zadatak rotacije više ne meri ni crta ugao transporterom (47 grana, 9 čvrstih). Posle izmena pregledano je ponovo šest grana 5. razreda i sedam grana 7. razreda; tri rečenice razloga su prepisane.

**Zadaci 5. i 7. razreda po čitaocima u ulozi nastavnika**

- 5. razred, zadaci geometrije, merenja i podataka (60 zadataka, dva čitaoca u ulozi nastavnika): 16 nalaza, bez pogrešnog odgovora. Sva četiri ozbiljna nalaza tiču se zadataka 5. razreda u kojima je mera ugla bila upisana samo u opisu slike (od šest takvih zadataka u 5. i 7. razredu). Ostalo: pogrešne ponude koje su se mogle prepoznati po dužini i po tome što samo tačna pominje lenjir; „ispružen ugao“, koji nijedna tema ne uvodi; naredba „dopuni srce“ uz upis broja; polje srca čiji je par bio u poslednjoj koloni, pa je odgovor bio jednak i broju kolona. Pet nalaza o jedinici van formule („$45$ cm“) nije uzeto, jer vodič dozvoljava taj oblik.
- 7. razred, svih 120 zadataka (tri čitaoca u ulozi nastavnika): 16 nalaza (2 ozbiljna, 3 srednja i 11 sitnih), bez pogrešnog odgovora. Oba ozbiljna nalaza tiču se kuba u standardnim zadacima teme „Računanje izraza s korenima i stepenima“, dok je tema „Stepen s prirodnim izložiocem“ stajala posle nje i grana joj je vodila unapred. Tema je premeštena ispred teme izraza i u celinu „Realne brojeve“, a zadaci nisu menjani: ishod koji ta tema navodi (`g7-2026-001`, „izračunava stepen realnog broja i koren potpunog kvadrata“) pripada celini „Realni brojevi“, dok spisak sadržaja izdanja svrstava stepen u „Celi algebarski izrazi“. Standardni zadatak teže duži, ortocentra i težišta nije koristio ortocentar i ponavljao je zadatak 6. razreda; zamenjen je zadatkom o uglu pod kojim se seku dve visine tupouglog trougla. Dve pogrešne ponude jednog zadatka bile su brojevi koje nijedna zabluda ne daje; objašnjenje je nekonveksan četvorougao delilo dijagonalom koja leži u udubljenju.
- Svi zadaci kojima je promenjen tekst, slika ili ponuda dati su novim rešavačima: u 5. razredu devet zadataka u četiri kruga, u 7. razredu sedam zadataka u dva kruga. U 5. razredu novi rešavači nisu imali pretpostavki. Uz zapisan razlog odbačene su tri pretpostavke 7. razreda (da su duži nadovezane u istom smeru, da je dati ugao od $56^\circ$ zaokružen, da „pre pomeranja“ znači pre translacije), a pet ocena pogrešne ponude svedeno je na „nije branjiva“ jer su zablude koje zadatak namerno lovi.

**Drugi talas skena odgovora u tekstu** (5–7. razred) (`0968832`)

- Još jedanaest zadataka popravljeno je zato što je odgovor bio jedan od dva ili tri broja iz teksta, najveći navedeni broj ili srednji: sada traže zbir, razliku, rast ili drugi korak koji tekst ne imenuje. Svi su dati novim rešavačima.
- Osam grana čija se tema promenila pregledano je ponovo: dve rečenice razloga su prepisane, a grana 6. razreda od racionalnih brojeva ka celim brojevima ocenjena je prejakom i omekšana, pa taj razred sada ima jednu čvrstu granu.
- U objašnjenju jednog zadatka 7. razreda ostao je račun s oznakama lenjira koje tekst više ne navodi; ispravljen je.

## 2026-11-28

**Zadaci čiji je odgovor već u tekstu** (`042c3c6`)

- Alat poredi odgovor po vrednosti, pa je zadatak čiji je tačan odgovor broj koji već stoji u tekstu mogao da se prođe prepisivanjem. Sken 5–8. razreda našao je 20 ozbiljnih slučajeva (5. razred: 7, 6. razred: 11, 7. i 8. po jedan) i još 37 srednjih i sitnih.
- Trinaest ih je u 5. i 6. razredu popravljeno (pojam čuva vrednost, pa zadatak sada traži jedan korak više istog nivoa: zbir, obim, drugi ugao) i dato novim rešavačima. U zadatku o krovu nastambe uklonjene su i stranice koje nisu davale dati ugao. Pet mekih grana 6. razreda pregledano je ponovo posle tih izmena; jedna rečenica razloga je prepisana.
- Ostalih sedam ozbiljnih slučajeva bili su opisi slika, koje sajt više ne ispisuje ispod slike (`a6361fd`).
- Sken 1–4. razreda i srednji i sitni nalazi za 5–8. razred još nisu obrađeni.

**Sadržaj 7. razreda** (`816d232`)

- Dodato: 30 tema, 48 grana (9 čvrstih, 39 mekih) i 120 zadataka. Sadržaj je time narastao na 210 tema, 364 grane i 840 zadataka (razredi 1–7). Svih 19 ishoda izdanja `g7-2026` pokriva po jedna tema.
- Slepi prolaz: četiri rešavača po 30 zadataka; nijedan odgovor se nije razlikovao od banke. Jedan zadatak imao je dva branjiva odgovora, deset pretpostavku i četrnaest branjivu pogrešnu ponudu, pa je 22 zadatka preformulisano; šest ih je menjano posle primedbi novog rešavača (kolika se duž nanela s lenjirom, nedostajuće slovo, dvosmisleno „na drugoj strani“) i ponovo dato. Ukupno je 23 zadatka menjano posle prve provere i dato novim rešavačima.
- Pregled grana protivnim testom u dva kruga: od 50 grana 11 je prošlo, 36 je prejakih, jedna beskorisna i dva razloga netačna; 35 grana je omekšano, dve uklonjene. Drugi krug na 37 izmenjenih grana: 24 prošle, 11 razloga prepisano rečenicom čitaoca, a dve grane vraćene među čvrste, jer oba standardna zadatka njihovih tema ponavljaju strukturu standardnih zadataka prethodne teme. Od 44 čvrste grane pre pregleda ostalo ih je 9.
- Zadatke 7. razreda čitalac u ulozi nastavnika još nije pregledao.

**Sadržaj 6. razreda** (`f261314`)

- Dodato: 35 tema, 67 grana (2 čvrste, 65 mekih) i 140 zadataka. Sadržaj je time narastao na 180 tema, 316 grana i 720 zadataka (razredi 1–6). Svih 17 ishoda izdanja `g6-2026` pokriva po jedna tema.
- Slepi prolaz: četiri rešavača (35, 35, 43 i 35 zadataka); nijedan odgovor se nije razlikovao od banke. Jedan zadatak imao je dva branjiva odgovora, deset pretpostavku i četrnaest branjivu pogrešnu ponudu, pa je devet zadataka preformulisano. Ukupno je 34 zadatka menjano posle prve provere i dato novim rešavačima.
- Pregled dva čitaoca u ulozi nastavnika (zadaci s brojevima i zadaci s geometrijom): 31 nalaz (1 ozbiljan, 6 srednjih, 24 sitna). Čitalac je iz teksta zadatka prepoznao i grešku crtača: oznake na osama koordinatnog sistema nisu se slagale s tekstom (ispravljeno u `7131b0e`). Dva standardna zadatka oslanjala su se na svojstvo koje tekst nije dao, a jedan se rešavao bez ijedne osobine trapeza; sada ih koriste. Jedan rešavač je uvideo da je zadatak o podudarnosti trouglova tačan samo za nivo razreda, pa su date stranice zamenjene.
- Pregled grana protivnim testom u tri kruga: od 75 grana 19 je prošlo, 50 je prejakih, 5 beskorisnih i 1 razlog netačan; 51 grana je omekšana, 8 uklonjeno. Drugi krug na 49 izmenjenih grana: 40 prošlo, 9 razloga prepisano. Treći krug na 6 grana čija se tema posle pregleda menjala: 4 prošle, 1 omekšana, 1 uklonjena. Od 53 čvrste grane pre pregleda ostale su 2.

**Sadržaj 5. razreda** (`1222250`)

- Dodato: 33 teme, 46 grana (4 čvrste, 42 meke) i 132 zadatka. Sadržaj je time narastao na 145 tema, 249 grana i 580 zadataka (razredi 1–5). Svih 31 ishod izdanja `g5-2026` pokriva po jedna tema.
- Slepi prolaz: četiri rešavača po 33 zadatka; nijedan odgovor se nije razlikovao od banke. Tri zadatka su imala dva branjiva odgovora, jedanaest pretpostavku i četrnaest branjivu pogrešnu ponudu, pa je 26 zadataka preformulisano. Ukupno je 35 zadataka menjano posle prve provere i dato novim rešavačima.
- Prvi pregled čitaoca u ulozi nastavnika 18 nalaza u zadacima s brojevima (1 ozbiljan, 8 srednjih, 9 sitnih). Najvažniji je bio osam zadataka gde je alat prihvatao broj iz teksta kao odgovor („Pretvori 11/4 u mešoviti broj“), jer upis poredi po vrednosti; ti zadaci sada traže deo odgovora ili nude izbor. Jedan zadatak je koristio reč „stepen“, koju učenik uči tek u 7. razredu.
- Pregled grana protivnim testom u dva kruga: od 50 grana 13 je prošlo, 35 je prejakih, 2 beskorisne; 35 je omekšano, 4 uklonjene. Drugi krug na 33 izmenjene grane: 26 prošlo, 7 razloga prepisano. Od 39 čvrstih grana pre pregleda ostale su 4.
- Uz to: podeoci na lenjiru na dva zadatka 3. i 4. razreda, a pravilo o rečima bez dijakritika ne prijavljuje više „kraci“ naspram „kraći“, „reci“ naspram „reči“ i „niza“ naspram „niža“.

**Sadržaj 4. razreda** (`3136580`)

- Dodato: 22 teme, 36 grana (21 čvrsta, 15 mekih) i 88 zadataka. Sadržaj je time narastao sa 90 tema, 167 grana i 360 zadataka na 112 tema, 203 grane i 448 zadataka (razredi 1–4). Sva 23 ishoda izdanja `g4-2026` pokriva po jedna tema.
- Slepi prolaz: tri rešavača su rešila 30, 30 i 28 zadataka; nijedan odgovor se nije razlikovao od banke; jedna pogrešna ponuda ocenjena je branjivom i sedam zadataka je preformulisano, pa dati novom rešavaču.
- Pregled grana protivnim testom u četiri kruga: od 38 grana 17 je prošlo u prvom krugu; 12 ih je pretvoreno u meke, 2 uklonjene, 19 razloga ispravljeno.
- Strogo čitanje testa grane (učenik koji „nije savladao“ prethodnu temu ne ume njene standardne zadatke, a osnovne zna) upisano je u autorski vodič i objašnjeno u poznatim ograničenjima.
- Pregled koda pre objave: četiri teme o merenju prebačene su iz celine „Geometrija“ u „Merenje i mere“, ispravljene su brojke u poznatim ograničenjima, test pravila o rečima bez dijakritika sada proverava svaku reč posebno.

**Alat i sajt**

- Slika `numberline` dobija parametar `subticks`: razmak između dve oznake deli se na 2 do 12 jednakih delova, crtići između su kraći i bez natpisa (`0999c55`). Do tada slika nije mogla da pokaže ono što tekst zadatka kaže („podeljen na četiri jednaka dela“).
- Novo pravilo provere `V7-topic-unit`: tematska celina teme mora biti naziv teme bar jednog izdanja koje tema navodi (`55bef75`). Pregled je našao četiri teme u pogrešnoj celini, a kapija to nije mogla da vidi.
- Slika `axes` dobija parametar `lines`: najviše dve prave `y = kx + n` u polju koordinatnog sistema, a druga je isprekidana (`dc7e5ee`). Do sada je slika znala samo ose, mrežu i tačke, a teme o linearnoj funkciji i o sistemu dve linearne jednačine (7. i 8. razred) govore o pravoj.
- Oznake na osama koordinatnog sistema idu na svaki ceo broj dok ih ima najviše 15 i dok se ne dodiruju, a inače na svaka 2, 5, 10 …; nula je uvek označena (`7131b0e`). Do tada je crtač od −6 do 6 ispisivao svaki drugi broj, a od −7 do 7 samo neparne, bez nule, dok su tekstovi zadataka govorili da je razmak između susednih oznaka 1. To je našao čitalac u ulozi nastavnika u zadacima 6. razreda, pre nego što su objavljeni. Novo pravilo provere `V9-figure-spacing` javlja kad tekst zadatka ili `alt` navodi razmak koji slika ne crta.
- Dnevnik promena, fajl za citiranje i pravila o dokazu u priručniku za doprinos, po uzoru na način rada projekta [cn-math-taxonomy](https://github.com/xiaoyang111222/cn-math-taxonomy) (samo ideje, bez sadržaja).
- Opis slike (`alt`) više se ne ispisuje ispod nacrtane slike: čita ga samo čitač ekrana, a prikazuje se samo kad slika ne može da se nacrta. Sken banke je našao da je u dvadesetak zadataka opis rečima kazivao upravo ono što zadatak traži da učenik očita sa slike („Tačka A ima koordinate (3, -4)“ ispod slike uz pitanje o drugoj koordinati). Uz to je autoru onemogućen i oblačić s opisom pri prelasku miša preko slike.

## 2026-11-27

**Sadržaj 3. razreda** (`76209f2`)

- Dodato: 28 tema, 52 grane (25 čvrstih, 27 mekih) i 112 zadataka; sadržaj je narastao na 90 tema, 167 grana i 360 zadataka (razredi 1–3).
- Slepi prolaz: tri rešavača (38, 38 i 36 zadataka); jedna branjiva ponuda preformulisana.
- Pregled grana u četiri kruga: od 52 grane 27 prošlo u prvom krugu; 20 ih je omekšano, 3 uklonjene, 5 razloga ispravljeno, 3 dodate. Od ovog razreda pregledači primenjuju test strogo.

**Sadržaj 2. razreda** (`8bcef8c`, `0ee90d0`)

- Dodato: 25 tema, 42 grane i 100 zadataka.
- Slepi prolaz: dva rešavača po 50 zadataka; sedam zadataka označeno je zbog onoga što je rešavač morao da pretpostavi. Svaki zadatak čiji se tekst posle toga menjao dat je rešavaču koji ga pre toga nije video: devet, zatim tri, pa osam koje je izmenio pregled grana.
- Pregled grana u pet krugova: od 46 grana 28 prošlo u prvom krugu; devet uklonjeno, četiri omekšano, pet dodato.

**Sadržaj 1. razreda** (`2a94929`, `0f23745`, `7646d1a`, `c7cb657`, `88ee12e`)

- Dodato: 37 tema, 73 grane i 148 zadataka, uz izdanje nastavnog programa za 1. razred.
- Slepi prolaz: tri rešavača, svih 148 zadataka; trinaest dorađeno zbog pretpostavki, jedan zbog dva branjiva odgovora, sedamnaest dato novom rešavaču.
- Protivnički pregled grana: čitalac koji nije pisao ni grane ni zadatke primenio je test na svih tadašnjih 72 grane; devet primedbi razrešeno. Četiri nove ili izmenjene grane niko posle toga nije pregledao i u evidenciji stoje kao zastarele.

**Program**

- Upisana izdanja nastavnog programa matematike za 2–8. razred za 2026/27. (`74afb5c`, `563b5b2`, `518867b`), 174 ishoda u osam izdanja.

**Alat i sajt**

- Paket sajta za objavu nastaje u poslu provere, a posao objave ga samo objavljuje (`b38794f`): pre toga su se dva posla mogla preteći i objaviti stari sajt.
- Pravilo o rečima bez dijakritika ne prijavljuje „sto“ i „mesa“ (`27e0a87`).

## 2026-11-26

**Početak projekta**

- Odluke: kod pod [MIT](LICENSE), podaci pod [CC BY 4.0](LICENSE-DATA); prvi obim je matematika 1–8. razred; bez naloga, bez pozadinskog sistema, odgovori ne napuštaju pregledač.
- Alat `zg`: učitavanje korpusa, provere šeme i grafa, provera odgovora tačnim računom, provera notacije po razredu, lint teksta u oba pisma, gradnja sajta u latinici i ćirilici, evidencija provera, slepi list.
- Sajt: mapa znanja, stranica teme, dijagnostika koja od izabrane teme ide unazad po čvrstim granama, deklarativne slike, ispis formula.
- Automatska provera pri svakom slanju: sve kapije, testovi, gradnja i objava na GitHub Pages.
- Izdanje nastavnog programa za 1. razred (`98130c0`) i dokumenta: program, format podataka, dijagnostika, poznata ograničenja, autorski vodič, priručnik za doprinos.
