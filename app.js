(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#main-nav');
  const searchForm = document.querySelector('#quick-search');
  const searchInput = document.querySelector('#search-input');
  const feedback = document.querySelector('#search-feedback');
  const cards = [...document.querySelectorAll('.module-card')];
  const emptyState = document.querySelector('#empty-state');
  const year = document.querySelector('#year');

  if (year) year.textContent = new Date().getFullYear();

  menuButton?.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Menüyü kapat' : 'Menüyü aç');
  });

  nav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      menuButton?.setAttribute('aria-expanded', 'false');
      menuButton?.setAttribute('aria-label', 'Menüyü aç');
    });
  });

  function filterModules(query) {
    const normalized = query.trim().toLocaleLowerCase('tr');
    let visibleCount = 0;
    cards.forEach((card) => {
      const haystack = `${card.dataset.search || ''} ${card.textContent || ''}`.toLocaleLowerCase('tr');
      const matches = !normalized || haystack.includes(normalized);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    emptyState.hidden = visibleCount !== 0;
    return visibleCount;
  }

  searchInput?.addEventListener('input', () => {
    const value = searchInput.value;
    const count = filterModules(value);
    if (feedback) {
      feedback.textContent = value.trim()
        ? `${count} çalışma alanı eşleşti. Bu arama modül başlıkları ve açıklamaları içindir; kitap ve hadis metinleri henüz dizine eklenmedi.`
        : 'Bu ilk sürümde arama, araştırma modüllerini bulur. Kitap ve hadis veri tabanları sonraki aşamalarda eklenecek.';
    }
  });

  searchForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    document.querySelector('#alanlar')?.scrollIntoView({ behavior: 'smooth' });
    searchInput?.focus({ preventScroll: true });
  });
})();
