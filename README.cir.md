# Знањограф

[![CI](https://github.com/acailic/znanjograf/actions/workflows/ci.yml/badge.svg)](https://github.com/acailic/znanjograf/actions/workflows/ci.yml)
[![Сајт](https://img.shields.io/badge/sajt-acailic.github.io%2Fznanjograf-2ea44f)](https://acailic.github.io/znanjograf/)
[![Код: MIT](https://img.shields.io/badge/kod-MIT-blue)](LICENSE)
[![Подаци: CC BY 4.0](https://img.shields.io/badge/podaci-CC%20BY%204.0-lightgrey)](LICENSE-DATA)
[![Python 3.12+](https://img.shields.io/badge/python-3.12%2B-3776ab)](https://www.python.org/)
[![Цитирање](https://img.shields.io/badge/citiranje-CITATION.cff-orange)](CITATION.cff)

Дијагностички граф знања из математике за основну школу у Србији (1–8. разред): теме, везе које кажу шта треба знати пре чега, банка задатака и дијагностика која од изабране теме одлази уназад док не нађе највероватније место где је знање пукло.

**[Отвори сајт →](https://acailic.github.io/znanjograf/)** · [Мапа знања](https://acailic.github.io/znanjograf/mapa/) · [Дијагностика](https://acailic.github.io/znanjograf/dijagnostika/) · [Преглед разреда](https://acailic.github.io/znanjograf/razred/) · [О пројекту](https://acailic.github.io/znanjograf/o-projektu/) · [Пријави грешку](https://github.com/acailic/znanjograf/issues/new/choose) · [README на ћирилици](README.cir.md)

Сајт ради у прегледачу, без налога и без инсталације, на латиници и на ћирилици.

> **Статус: рана верзија.** Алат, мотор дијагностике и сајт су направљени и проверени тестовима. Теме с задацима уписане су за 1–8. разред (табела испод). Садржај пишу AI модели и док га наставник не прегледа, треба га читати као нацрт.

## Како ради

1. **Мапа знања** показује теме и везе међу њима. Чврста веза значи „ово треба да знаш пре онога“; мека веза значи „ово помаже“.
2. **Дијагностика** креће од теме или од целог разреда. За сваку тему прво пита теже питање, а ако га дете промаши, лакше. Тема коју дете не реши ни уз лакше питање сматра се рупом; тада дијагностика иде уназад по чврстим везама и пита шта је пре ње, док не дође до најдубље теме коју дете не зна. Шта дете очито зна, не пита се поново.
3. **Резултат** је траг, а не оцена: где је знање највероватније пукло, које задатке је дете промашило и којим редоследом поправљати, од најнижег разреда навише.

Детаљно, с рачунатим примером: [Дијагностика: како ради](docs/dijagnostika.md).

## Шта је у репозиторијуму

- `data/` — сав садржај у обичном JSON-у: наставни програм по разредима, теме, везе, задаци, правила провере.
- `zg/` — алат који чита `data/`, проверава га, гради сајт и одржава евиденцију прегледа. Само стандардна библиотека Pythona.
- `site/` — сајт без фрејмворка: обичан HTML, CSS и ES модули, с KaTeX-ом за формуле; JavaScript се не пакује ни преводи.
- `docs/` — документација за наставнике, ауторе садржаја и програмере.
- `tests/` — тестови алата (Python) и мотора дијагностике (`node`).

## Стање садржаја

Ову табелу исписује алат (`python3 -m zg report --write`); бројеви у њој су оно што стварно стоји у `data/`.

<!-- zg:stats -->
| Разред | Исходи програма | Теме | Гране | Чврсте | Меке | Задаци |
|---|---|---|---|---|---|---|
| 1. разред | 22 | 37 | 52 | 3 | 49 | 148 |
| 2. разред | 24 | 25 | 36 | 1 | 35 | 100 |
| 3. разред | 27 | 28 | 45 | 1 | 44 | 112 |
| 4. разред | 23 | 22 | 35 | 3 | 32 | 88 |
| 5. разред | 31 | 33 | 41 | 0 | 41 | 132 |
| 6. разред | 17 | 35 | 63 | 3 | 60 | 140 |
| 7. разред | 19 | 30 | 46 | 5 | 41 | 120 |
| 8. разред | 11 | 23 | 41 | 1 | 40 | 92 |
| Укупно | 174 | 233 | 359 | 17 | 342 | 932 |
<!-- /zg:stats -->

„Исходи програма“ су исходи наставног програма уписани у репозиторијум. Тема сме да стоји само с бар два основна и два стандардна задатка, а одговор сваког задатка алат посебно израчуна и пореди с уписаним; ако се не поклапа, провера пада.

## Преузимање података

Свако издање података је један зип на [страници издања](https://github.com/acailic/znanjograf/releases/latest): у њему су извор из `data/`, спремљени пакети у оба писма и `PODACI.md` с бројевима и стањем провера. Верзија има облик `vGGGG.MM.DD`, а друго издање истог дана додаје `.N`.

Исти садржај доступан је и кроз сајт: свака тема има своју страницу под `/tema/` (на латиници и на `/cir/tema/`), а `sitemap.xml` набраја све странице оба писма.

## Како се покреће

Потребни су Python 3.12 или новији и `node` 22 (само за тестове мотора); ништа се не инсталира.

```sh
python3 -m zg build            # gradi sajt u _site/, u oba pisma
python3 -m zg serve            # služi ga na http://127.0.0.1:8765/ i gradi nanovo pri svakoj izmeni
python3 -m zg all              # sve provere: sadržaj, odgovore, notaciju, tabelu i ažurnost izgradnje

python3 -m unittest discover -s tests -q     # testovi alata
node --test "tests/node/**/*.test.js"         # testovi motora dijagnostike
```

## Брзи почетак за програмере

Извор је у `data/`; сајт га не чита, него пакете које изградња прави у `_site/podaci/`. Сва поља су описана у [Формату података](docs/format-podataka.md); последња колона наводи одељак тог документа.

| Фајл | Шта садржи | Где су поља описана |
|---|---|---|
| `data/math/gN/topics.json` | теме једног разреда, редом из програма | одељак 3 |
| `data/math/gN/edges.json` | гране чија је зависна тема у том разреду | одељак 4 |
| `data/math/gN/questions.json` | задаци тема тог разреда | одељак 5, поља у 5.1 |
| `data/curriculum/math/<izdanje>.json` | теме и исходе наставног програма једног разреда | одељак 9 |
| `_site/podaci/index.lat.json` | `subject`, `name`, `grades`, `areas`, `topics` (низ `{id, grade, area, unit, kind, name}`), `edges` (низ `[topic, requires, strength]`), `aliases`, `units`, `counts` | одељак 18 |
| `_site/podaci/gN.lat.json` | `topics` по ид-у теме (`summary`, `mastery`, `curriculum`, `review`) и `questions` по ид-у задатка (`level`, `type`, `prompt`, `answer`, `explanation`), уз `choices` и `figure` кад их задатак има и `answerRational` за нумеричке задатке | одељак 18 |
| `_site/podaci/ishodi/<izdanje>.lat.json` | `themes` и `outcomes` наставног програма једног разреда | одељак 18 |

- `N` у `gN` је разред, а `<izdanje>` је `gN-YYYY`: `g1-2026` је програм 1. разреда који важи у 2026/27.
- Ћирилични пандан сваког пакета има наставак `.cyr.json` и стоји у `_site/cir/podaci/`. Текстови су у њему на ћирилици, а ид-јеви, вредности набрајања (`numeric`, `choice`, `basic`, `standard`, `hard`, `soft`) и поља `answer`, `round_to`, `points_to` иста су као у латиници.
- `answerRational` је одговор нумеричког задатка као скраћен разломак `[numerator, denominator]`, с оба дела као текст (`answer` `"5/10"` постаје `["1", "2"]`); код одговора који се заокружује стоји заокружена вредност.

Задатак у пакету нема поље `topic`: ид му је `<id teme>-q<n>`, па се тема добија одбацивањем тог наставка (у сајту `topicOfQuestion` из `site/js/data.js`). Најкраће учитавање, без библиотека, у `<script type="module">` на почетној страници коју служи `python3 -m zg serve`:

```html
<script type="module">
  const uzmi = (f) => fetch("podaci/" + f).then((odgovor) => odgovor.json());
  const indeks = await uzmi("index.lat.json");   // topics: niz {id, grade, area, unit, kind, name}
  const paket = await uzmi("g1.lat.json");       // topics, questions: objekti po id-u
  const tema = indeks.topics.find((t) => t.grade === 1);
  const zadaci = Object.entries(paket.questions)  // id zadatka je <id teme>-q<n>
    .filter(([id]) => id.replace(/-q\d+$/, "") === tema.id)
    .map(([id, zadatak]) => ({ id, ...zadatak }));
  console.log(tema.name, paket.topics[tema.id].summary, zadaci.map((z) => z.prompt));
</script>
```

**Шта је уписано.** Табела „Стање садржаја“ горе у овом README-у даје бројеве по разреду, а `python3 -m zg status` исте бројеве исписује као JSON, уз колико је записа по разреду проверено, а колико застарело.

## Документација

- [Програм: одакле долази садржај](docs/program.md) — који акт важи за који разред и како се то записује.
- [Формат података](docs/format-podataka.md) — облик сваког фајла у `data/`, језик за проверу одговора и списак свих правила провере.
- [Дијагностика: како ради](docs/dijagnostika.md) — мотор, редослед питања, пресуда, резултат.
- [Позната ограничења](docs/poznata-ogranicenja.md) — шта машина проверава, а шта не може да види.
- [Приступачност](docs/pristupacnost.md) — шта је на сајту проверено за тастатуру и читача екрана, а шта није.
- [Ауторски водич](docs/autorski-vodic.md) — како се пишу теме, везе и задаци.
- [Спецификација дизајна](docs/superpowers/specs/2026-11-26-znanjograf-design.md).

## Шта Знањограф није

- **Није званичан** ни повезан са Министарством просвете. Ако се садржај не слаже с актом, важи акт.
- **Није оцена.** Резултат дијагностике је траг за разговор с дететом; не замењује наставников увид.
- **Није калибрисан на стварној деци.** Нико није мерио како деца одговарају на ове задатке.

Остало, без уљепшавања, стоји у [Познатим ограничењима](docs/poznata-ogranicenja.md).

## Како се учествује

Погрешан задатак, погрешна тема или веза, предлог: почиње се од [образаца за пријаву](https://github.com/acailic/znanjograf/issues/new/choose). Правила за измене су у [CONTRIBUTING.мд](CONTRIBUTING.md).

## Лиценца

- Код (алат и сајт): [MIT](LICENSE).
- Подаци (теме, везе, задаци, исходи програма): [CC BY 4.0](LICENSE-DATA).
- Формуле приказује [KaTeX](https://katex.org/), под MIT лиценцом.

## Цитирање

Ако користите Знањограф у свом раду, подаци за цитирање су у [CITATION.цфф](CITATION.cff); GitHub из њега прави APA и BibTeX запис (дугме за цитирање у бочној траци репозиторијума).

## Порекло

Замишљено по узору на [`xiaoyang111222/cn-math-taxonomy`](https://github.com/xiaoyang111222/cn-math-taxonomy), као независна имплементација за наставни програм Републике Србије; ништа из тог репозиторијума није пренето.

Теме су везане за наставне програме који важе у школској 2026/27. години. Текстови исхода у репозиторијуму су парафраза с упутом на акт и страну, а не буквалан текст акта; зашто, и одакле се текстови преузимају, објашњава [Програм](docs/program.md).
