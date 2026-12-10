# three.js-kevennys

`three.custom.min.js` on three.js 0.170.0, josta on otettu mukaan vain app.js:n käyttämät osat (lista: `three-entry.js`).

Jos app.js:ään lisätään uusi `THREE.Jotain`, lisää se `three-entry.js`:ään ja rakenna tiedosto uudelleen:

    mkdir /tmp/tb && cd /tmp/tb && npm i three@0.170.0 esbuild
    cp <repo>/vendor/three-entry.js entry.js
    npx esbuild entry.js --bundle --format=esm --minify --legal-comments=inline --outfile=<repo>/vendor/three.custom.min.js

Jos jotain puuttuu, selaimen konsoliin tulee virhe, ja 3D jää piirtämättä (sivu toimii silti).
Lisenssi: three-LICENSE.txt (MIT).
