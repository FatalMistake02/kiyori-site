let catalogRequest;

function loadCatalog() {
  if (!catalogRequest) {
    catalogRequest = fetch('catalog.json')
      .then(response => {
        if (!response.ok) throw new Error('Could not load catalog');
        return response.json();
      })
      .catch(error => {
        catalogRequest = null;
        throw error;
      });
  }
  return catalogRequest;
}

function createCatalogCard(entry) {
  const card = document.createElement('a');
  card.className = 'project';
  card.href = entry.url;
  card.target = '_blank';
  card.rel = 'noopener noreferrer';

  const arrow = document.createElement('span');
  arrow.className = 'project-arrow';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↗';

  const name = document.createElement('h3');
  name.textContent = entry.name;
  const description = document.createElement('p');
  description.textContent = entry.description;
  card.append(arrow, name, description);
  return card;
}

function randomSelection(entries, count) {
  const shuffled = [...entries];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

window.renderCatalog = async function () {
  const grids = [...document.querySelectorAll('[data-catalog]')];
  if (!grids.length) return;
  try {
    const entries = await loadCatalog();
    for (const grid of grids) {
      const selection = grid.dataset.catalog === 'random'
        ? randomSelection(entries, 4)
        : entries;
      grid.replaceChildren(...selection.map(createCatalogCard));
      grid.removeAttribute('aria-busy');
    }
  } catch {
    for (const grid of grids) {
      const message = document.createElement('p');
      message.setAttribute('role', 'status');
      message.textContent = 'Unable to load the catalog. Please refresh to try again.';
      grid.replaceChildren(message);
      grid.removeAttribute('aria-busy');
    }
  }
};
