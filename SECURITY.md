# Bezbednost

Znanjograf je statičan sajt: nema naloga, nema servera koji čuva podatke i nema baze. Rizik je zato u kodu koji se izvršava u pregledaču i u alatu koji gradi sajt i proverava sadržaj.

## Kako prijaviti ranjivost

Ranjivost ne prijavljujte javnim zapisom. Na GitHub-u otvorite **Security → Report a vulnerability** u repozitorijumu ([privatna prijava](https://github.com/acailic/znanjograf/security/advisories/new)).

U prijavi navedite šta je pogođeno, korake za reprodukciju i šta napadač može da uradi. Ako je greška već javna, recite i to.

## Šta pokrivamo

- sajt i JavaScript koji se izvršava u pregledaču (`site/`),
- alat i izgradnju (`zg/`),
- podatke i njihovu proveru (`data/`).

Greška u sadržaju — pogrešan zadatak, tema ili veza — nije bezbednosni problem; za nju postoji [obrazac za prijavu greške](https://github.com/acailic/znanjograf/issues/new/choose).

## Odgovor

Cilj je da prijava bude potvrđena u roku od sedam dana. Popravka ide u `main` i u sledeće izdanje kada je gotova; o roku popravke ne obećavamo više nego što znamo.