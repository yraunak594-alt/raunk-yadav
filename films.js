const modal = document.querySelector('dialog');
const film = modal.querySelector('video');
const fallback = document.getElementById('play-error');
let active;
for (const link of document.querySelectorAll('[data-watch]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !modal.showModal) return;
    event.preventDefault();
    active = link;
    fallback.hidden = true;
    fallback.querySelector('a').href = link.href;
    film.poster = link.dataset.poster;
    film.src = link.href;
    film.setAttribute('aria-label', link.dataset.watch);
    modal.setAttribute('aria-label', link.dataset.watch);
    modal.showModal();
    film.play().catch(() => {
      if (film.error) fallback.hidden = false;
    });
  });
}
film.addEventListener('error', () => { if (modal.open) fallback.hidden = false; });
modal.querySelector('button').addEventListener('click', () => modal.close());
modal.addEventListener('close', () => {
  film.pause();
  film.removeAttribute('src');
  film.load();
  active?.focus({preventScroll: true});
});
