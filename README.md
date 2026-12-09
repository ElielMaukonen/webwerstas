# Web Werstas Oy – nettisivut (webwerstas.fi)

Musta, interaktiivinen sivu, jonka taustalla on koodilla piirretty 3D-rataskone (three.js).
Ei build-vaihetta, ei ulkoisia skriptejä, fontteja tai seurantaa: kaikki tiedostot ovat tässä kansiossa.

## Tiedostot
- `index.html` – tekstit ja rakenne. Muokkaa tekstiä tagien välistä.
- `style.css` – ulkoasu. Värit ovat tiedoston alussa (`--accent` = kupari).
- `app.js` – 3D-kone: osat, valot, kameran liike vierittäessä, "Pidä pohjassa" ja "Piirustus".
- `vendor/three.module.min.js` – three.js r170 (MIT-lisenssi, `vendor/three-LICENSE.txt`).

## Mitä sivulla tapahtuu
- Vieritys ohjaa kameraa: jokaisella osiolla on oma kuvakulmansa (`cues` app.js:ssä).
  Kalentio-kohdassa kone purkautuu osiin ja kokoontuu taas yhteystietoihin mennessä.
- Hiiri kääntää valoja, joten heijastukset liikkuvat metallissa.
- "Pidä pohjassa" kiihdyttää koneen ja saa kuparirattaan hehkumaan.
- "Piirustus" näyttää pelkät reunaviivat.
- Jos selain ei tue WebGL:ää, sivu näyttää tekstit ilman konetta.

## Julkaisu
Lataa repoon `index.html`, `style.css`, `app.js` ja `vendor`-kansio (koko kansio).
GitHub Pages julkaisee ne automaattisesti `main`-haarasta.

Sähköposti `info@webwerstas.fi` toimii vasta, kun postilaatikko on luotu domainille.
