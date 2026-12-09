# Web Werstas Oy – verkkosivut (webwerstas.fi)

Staattinen sivu GitHub Pagesissa. `main`-haara julkaistaan automaattisesti osoitteeseen webwerstas.fi.

## Pelisäännöt
- **Julkaisu:** omistaja on pyytänyt, että Claude tekee muutokset ja julkaisee ne itse: commit ja push suoraan `main`iin.
  Testaa ennen pushia (sivu latautuu ilman konsolivirheitä, tietokone- ja puhelinkoko). Älä poista `CNAME`-tiedostoa.
- **Kieli:** tekstit ja koodin kommentit suomeksi, muuttujien nimet englanniksi.
- **Ei build-vaihetta eikä ulkoisia resursseja:** ei CDN-skriptejä, Google Fontteja, seurantaa tai evästeitä.
  Kirjastot kopioidaan `vendor/`-kansioon lisenssin kanssa (nyt three.js r170).
- **Älä keksi asiakaslausuntoja, referenssejä, kuvia tai lukuja.** Puuttuvat tiedot kysytään omistajalta.
- **Saavutettavuus:** `prefers-reduced-motion` kunnioitetaan, napit ovat oikeita `<button>`/`<a>`-elementtejä,
  ja sivu toimii ilman WebGL:ää (luokka `no-webgl`).

## Rakenne
- `index.html` – tekstit ja osiot (`data-cue` kytkee osion kameran vihjeeseen).
- `style.css` – ulkoasu; värit muuttujina tiedoston alussa.
- `app.js` – 3D-rataskone ja kannettava tietokone (Kalentio-kohta), kamerakäsikirjoitus (`cues`), purkunäkymä ja osien nimet, "Pidä pohjassa", "Piirustus",
  tekstien paljastus, vierityspalkki, magneettiset napit ja kallistuvat kortit.

## Skillit (`.claude/skills/`)
threejs-webgl, gsap-scrolltrigger, scroll-reveal-libraries, modern-web-design, lightweight-3d-effects
(claudedesignskills, MIT). Ne ovat ohjeita; niiden ehdottamat CDN-kirjastot ladataan tähän repoon `vendor/`-kansioon, jos niitä tarvitaan.

## Yhteystiedot sivulla
Puhelin 040 153 4304, Y-tunnus 3367143-3, sijainti Helsinki. Sähköposti `info@webwerstas.fi` on väliaikainen,
kunnes omistaja vahvistaa oikean osoitteen.
