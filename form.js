// Viestilomake: kootaan sähköposti ja avataan se käyttäjän omassa sähköpostiohjelmassa.
// Mitään ei lähetetä palvelimelle.
document.addEventListener('DOMContentLoaded', () => {
  const f = document.querySelector('.mailform');
  if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (n) => f.elements[n].value.trim();
    const subject = v('aihe');
    const body = document.documentElement.lang === 'en'
      ? `Who I am: ${v('nimi')}\n\nWhat I need:\n${v('viesti')}\n`
      : `Kuka olen: ${v('nimi')}\n\nMitä tarvitsen:\n${v('viesti')}\n`;
    location.href = `mailto:info@webwerstas.fi?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
});
