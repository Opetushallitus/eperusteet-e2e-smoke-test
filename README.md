# eperusteet-e2e-smoke-test

Ulkoa ajettavat savutestit ePerusteet-palveluille.

[![Playwright Tests - qa environment](https://github.com/Opetushallitus/eperusteet-e2e-smoke-test/actions/workflows/playwright.yml/badge.svg)](https://github.com/Opetushallitus/eperusteet-e2e-smoke-test/actions/workflows/playwright.yml)

[![Playwright Tests - untuva environment](https://github.com/Opetushallitus/eperusteet-e2e-smoke-test/actions/workflows/playwright-untuva.yml/badge.svg)](https://github.com/Opetushallitus/eperusteet-e2e-smoke-test/actions/workflows/playwright-untuva.yml)

# Asennus ja ajaminen

Riippuvuudet asennetaan Yarn 4:llä (corepack). Playwrightin selain asennetaan erikseen.

```
corepack enable
yarn install
yarn playwright install
```

| Komento | Kohde |
| --- | --- |
| `yarn test` | `playwright test`. Ympäristö tulee `CI`-muuttujasta. |
| `yarn test:regression` | Riippuvuuspäivitysten regressiotestit. Ympäristö tulee `CI`-muuttujasta. |
| `yarn test:dev` | Playwright UI. Ympäristö tulee `CI`-muuttujasta. |
| `yarn test:dev:local` | Playwright UI lokaalia ympäristöä vasten (`CI` tyhjä). |
| `yarn test:dev:qa` | Playwright UI qa-ympäristöä vasten. |
| `yarn test:dev:untuva` | Playwright UI untuva-ympäristöä vasten. |
| `yarn test:dev:hahtuva` | Playwright UI hahtuva-ympäristöä vasten. |

# Ympäristö

`CI` on ympäristön domain-osa, ei pelkkä on/off-lippu. Osoitteet kootaan tiedostossa `utils/defaultvalues.ts`.

* Tyhjä tai asettamaton: lokaali.
  * perusteet `http://test:test@localhost:9001`
  * amosaa `http://test:test@localhost:9002`
  * ylops `http://test:test@localhost:9040`
  * julkinen `http://localhost:9020`
  * Lokaalissa kirjautuminen on basic auth URL:ssa (`test:test`).
* `testiopintopolku`: qa (`https://virkailija.testiopintopolku.fi`, `https://eperusteet.testiopintopolku.fi`).
* `untuvaopintopolku`: untuva (`https://virkailija.untuvaopintopolku.fi`, `https://eperusteet.untuvaopintopolku.fi`).

Pilvessä kirjautuminen käyttää ympäristömuuttujia `TEST_AUTOMATION_USERNAME` ja `TEST_AUTOMATION_PASSWORD`.

## Lokaali kanta

Ennen lokaalia ajoa (`yarn test:dev:local` tai tyhjä `CI`) lataa palveluiden mukana tuleva tietokantadump. Aja `db-load.sh` palvelun `db`-hakemistossa. Dockerin on oltava käynnissä. Skripti käynnistää Postgres-kontin, jos se ei ole jo käynnissä, ja korvaa kannan hakemiston zip-dumpilla. Jos sovellus pitää kantaan yhteyksiä, pysäytä sovellus ja aja skripti uudelleen.

* eperusteet-service: `eperusteet/eperusteet/eperusteet-service/db/db-load.sh`. Dump on `eperusteet.zip`, kanta on `eperusteet`.
* amosaa-service: `eperusteet-amosaa/eperusteet-amosaa-service/db/db-load.sh`. Dump on `amosaa.zip`, kanta on `amosaa`. Lokaalit koulutustoimija-id:t `8` ja `4` tulevat tästä dumpista.
* ylops-service: `eperusteet-ylops/eperusteet-ylops-service/db/db-load.sh`. Dump on `ylops.zip`, kanta on `ylops`.

## Koulutustoimijat

* Testeissä käytetään koulutustoimijaa Jyväskylän kaupunki. Ylops-opetussuunnitelman luonnissa organisaatio valitaan nimellä.
* Id:t ovat tiedostossa `utils/defaultvalues.ts`. Kun `CI` on asetettu, koulutustoimija on `98278` ja TUVA:n OPH-pohjat käyttävät id:tä `10`.
* Lokaalissa (`CI` tyhjä) koulutustoimija on `8` (Jyväskylän kaupunki amosaa-dumpissa) ja TUVA:n OPH-pohjat käyttävät id:tä `4` (Opetushallitus amosaa-dumpissa). Id:t on sidottu ladattuun dumppiin.
* Pilven testitunnuksella on oltava pääkäyttäjäoikeudet Jyväskylän kaupunkiin.

## Riippuvuuspäivitysten regressiotestit

Hakemiston `tests/dependency-updates` regressiotestit kuuluvat normaaliin savutestiajoon.
Voit ajaa pelkät regressiotestit paikallisesti näin.

```sh
CI= yarn test:regression
```

Käynnistä käyttöliittymät ja taustapalvelut tavalliseen tapaan. Testit käyttävät
käynnissä olevia sovelluksia niiden tavallisissa osoitteissa. Jos haluat vertailla
sovellusten toimintaa ennen riippuvuuspäivitystä ja sen jälkeen, käynnistä
käyttöliittymät kummastakin versiosta vuorollaan ja aja sama komento.

Testit luovat omat testikohteensa ja arkistoivat ne ajon lopussa. Ne tarkistavat
muotoillun tekstin, sisäkkäisen listan, yhdistetyn taulukkosolun ja linkin
tallentamisen, uudelleenavauksen ja muokkauksen kolmessa editorissa. YLOPSissa
testataan myös kuvan lataus. Opintopolussa tarkistetaan julkaistu sisältö, kuvan
latautuminen, selaimen historia ja määräysliitteen saatavuus. Haku testataan
ääkkösiä sisältävällä ja tyhjällä hakutekstillä sekä toistuvilla hakusuodattimilla.

# Testataan seuraavat putket

Yhteinen perusteputki: luodaan peruste, julkaistaan se, tarkistetaan pdf ja että määräys näkyy julkisen sivun määräyskokoelmassa. Sen jälkeen luodaan opetussuunnitelma tai toteutussuunnitelma, julkaistaan se ja tarkistetaan pdf. Lopuksi arkistoidaan luodut kohteet.

### eperusteet-service, amosaa-service ja pdf-service

* Ammatillinen perustutkinto: peruste ja toteutussuunnitelma.
* Vapaa sivistystyö: peruste ja opetussuunnitelma.
* Tutkintokoulutukseen valmentava koulutus (TUVA): peruste ja opetussuunnitelma.
* Kotoutuminen: peruste ja opetussuunnitelma.

### eperusteet-service, ylops-service ja pdf-service

Perusteesta luodaan ensin opetussuunnitelman pohja, joka asetetaan valmiiksi, ja pohjasta opetussuunnitelma.

* Varhaiskasvatus
* Perusopetus
* Aikuisten perusopetus
* Lukiokoulutus
* Taiteen perusopetus

Peruste ja opetussuunnitelma arkistoidaan. Pohjan osoite arkistoidaan samassa jälkikäsittelyssä.

### Vapaa sivistystyö, JOTPA

Uutta perustetta ei luoda. Ensin luodaan osaamismerkki, sitten siitä opetussuunnitelma amosaassa. Opetussuunnitelma arkistoidaan ja osaamismerkki poistetaan.

### Osaamismerkit

Luodaan osaamismerkkiteema ja osaamismerkki, tarkistetaan näkyvyys julkisella sivulla ja poistetaan merkki.

### Kirjautuminen

Kirjaudutaan perusteisiin ja tarkistetaan perusteprojektien sivun otsikko.

# GitHub Actions

* Qa ([`.github/workflows/playwright.yml`](.github/workflows/playwright.yml)): ajetaan pushissa, käsin ja päivittäin kello 03:00 UTC. Aikataulutetun ajon epäonnistuminen ilmoitetaan Slackiin. Node 24, jobin timeout 120 minuuttia.
* Untuva ([`.github/workflows/playwright-untuva.yml`](.github/workflows/playwright-untuva.yml)): vain käsin. Node 24, jobin timeout 120 minuuttia.

Molemmat lataavat Playwright-raportin artefaktina seitsemäksi päiväksi.

# Muuta

* Testit ajetaan yhdellä workerilla. Epäonnistunut testi yritetään uudelleen kolme kertaa.
* Testin timeout on 10 minuuttia. Expect-timeout on pilvessä 90 sekuntia ja lokaalisti 15 sekuntia.
* Pilvessä `maxFailures` on 99, lokaalisti ajo pysähtyy ensimmäiseen epäonnistumiseen.
