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
- Animaatio ja 3D: threejs-webgl, scroll-reveal-libraries, modern-web-design, lightweight-3d-effects (claudedesignskills, MIT).
- GSAP: gsap-core, gsap-timeline, gsap-scrolltrigger, gsap-plugins, gsap-performance, gsap-utils, gsap-react, gsap-frameworks (greensock/gsap-skills, virallinen).
- Liike ja vuorovaikutus: apple-design (emilkowalski/skills).
- Komponentit ja design-järjestelmät: shadcn (shadcn-ui/ui), ui-ux-pro-max (nextlevelbuilder).
- Visuaalinen suunta: frontend-design (anthropics/skills).
- Ulkoasu: taste-skill (MIT), impeccable (Apache 2.0), design-* -tyylikirjasto (awesome-design-skills, MIT).
- Tutkimus: craft-anything (ArtCraft, MIT/Apache 2.0). Vaatii omalle koneelle asennetun `craft-anything-cli`:n MCP-palvelimena; ilman sitä skilli ei tee mitään. Käytetään vain omien tuotteiden ja sallittujen kohteiden tutkimiseen, ei muiden sivujen kopiointiin.
- 3D-mallit kuvasta: img2threejs (Apache 2.0). Käytä vain procedural-tilaa ilman maksullisia API-avaimia, ellei omistaja toisin sano.
- Testaus: playwright-cli (Microsoft).
Skillit ovat ohjeita, eivätkä ne muuta tämän tiedoston sääntöjä: CDN-kirjastot ladataan `vendor/`-kansioon,
eikä sivulle lisätä kuvapankkikuvia, keksittyjä lukuja tai lausuntoja. Kuvatiedostot on jätetty skilleistä pois repon keventämiseksi.

## Yhteystiedot sivulla
Puhelin 040 153 4304, Y-tunnus 3367143-3, sijainti Helsinki. Sähköposti `info@webwerstas.fi` on väliaikainen,
kunnes omistaja vahvistaa oikean osoitteen.
