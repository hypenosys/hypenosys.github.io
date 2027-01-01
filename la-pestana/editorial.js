'use strict';
(function () {
  const controls = document.getElementById('archive-controls');
  const search = document.getElementById('catalogo-busqueda');
  const cards = [...document.querySelectorAll('#catalogo-lista .book-card')];
  const buttons = [...document.querySelectorAll('#archive-controls .filter')];
  const status = document.getElementById('catalogo-resultado');
  const empty = document.getElementById('catalogo-vacio');
  const reset = document.getElementById('catalogo-restablecer');
  const emptyReset = document.getElementById('catalogo-vacio-restablecer');
  if (!controls || !search || !cards.length || !buttons.length || !status || !empty || !reset || !emptyReset) return;
  let category = 'all';
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
  function render() {
    const words = normalize(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const card of cards) {
      const match = (category === 'all' || card.dataset.category === category) &&
        words.every(word => normalize(card.dataset.index).includes(word));
      card.hidden = !match;
      if (match) shown++;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.category === category));
    empty.hidden = shown !== 0;
    status.textContent = shown + ' de ' + cards.length + ' lecturas';
  }
  for (const button of buttons) button.addEventListener('click', () => { category = button.dataset.category; render(); });
  search.addEventListener('input', render);
  function clear(event) {
    category = 'all'; search.value = ''; render();
    if (event.currentTarget === emptyReset) search.focus();
  }
  reset.addEventListener('click', clear);
  emptyReset.addEventListener('click', clear);
  controls.hidden = false;
  render();
}());
