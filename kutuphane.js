(() => {
  'use strict';

  // Başlangıç kataloğu: temel eser/müellif eşleştirmeleri.
  // Bu kayıtlar tam metin veya belirli bir basım künyesi içermez.
  const books = [
    { id: 1, title: 'el-Câmiʿu’s-Sahîh (Sahîh-i Buhârî)', arabic: 'الجامع الصحيح', author: 'Muhammed b. İsmâil el-Buhârî', subject: 'Hadis', symbol: 'ح', detail: 'Hadis külliyatının temel kaynaklarından biri. Bu kayıtta baskı, tahkik, cilt ve sayfa bilgisi henüz tanımlanmamıştır.' },
    { id: 2, title: 'el-Câmiʿu’s-Sahîh (Sahîh-i Müslim)', arabic: 'المسند الصحيح', author: 'Müslim b. el-Haccâc en-Nîsâbûrî', subject: 'Hadis', symbol: 'ح', detail: 'Hadis alanında temel kaynaklardan biri. Belirli bir nüsha veya baskı bu katalog kaydına bağlanmamıştır.' },
    { id: 3, title: 'el-Muvattaʾ', arabic: 'الموطأ', author: 'Mâlik b. Enes', subject: 'Hadis', symbol: 'ح', detail: 'Hadis ve fıkıh birikimini bir araya getiren klasik eser. Rivayet ve nüsha farklılıkları için ileride ayrı kayıtlar açılacaktır.' },
    { id: 4, title: 'el-Câmiʿ (Sünenü’t-Tirmizî)', arabic: 'الجامع', author: 'Muhammed b. Îsâ et-Tirmizî', subject: 'Hadis', symbol: 'ح', detail: 'Hadis kaynakları kataloğunda yer alan temel eserlerden biri. Hadis numarası veya hüküm bilgisi bu aşamada sunulmamaktadır.' },
    { id: 5, title: 'Câmiʿu’l-beyân ʿan teʾvîli âyi’l-Kurʾân', arabic: 'جامع البيان عن تأويل آي القرآن', author: 'Muhammed b. Cerîr et-Taberî', subject: 'Tefsir', symbol: 'ت', detail: 'Kur’an tefsiri alanındaki klasik kaynaklardan biri. Cilt/sayfa ve baskı bilgileri doğrulanmış nüsha seçildiğinde eklenecektir.' },
    { id: 6, title: 'er-Risâle', arabic: 'الرسالة', author: 'Muhammed b. İdrîs eş-Şâfiî', subject: 'Fıkıh Usulü', symbol: 'أ', detail: 'Fıkıh usulü literatürünün erken dönem temel eserlerinden biri. Bu kayıt yalnızca eser tanıtımını içerir.' },
    { id: 7, title: 'el-Mukaddimetü’l-Âcurrûmiyye', arabic: 'المقدمة الآجرومية', author: 'Muhammed b. Muhammed es-Sanhâcî (İbn Âcurrûm)', subject: 'Arapça', symbol: 'ع', detail: 'Arapça gramer öğretiminde yaygın biçimde okutulan muhtasar nahiv metni. Şerh ve hâşiyeler ileride ayrı eser kayıtları olarak eklenecektir.' },
    { id: 8, title: 'el-Muğnî', arabic: 'المغني', author: 'Muvaffakuddin İbn Kudâme el-Makdisî', subject: 'Fıkıh', symbol: 'ف', detail: 'Hanbelî fıkhı başta olmak üzere mukayeseli fıkıh bakımından önemli bir eser. Mezhep ve mesele indeksleri sonraki geliştirme aşamasındadır.' },
    { id: 9, title: 'Siyeru aʿlâmi’n-nübelâʾ', arabic: 'سير أعلام النبلاء', author: 'Şemseddin ez-Zehebî', subject: 'Rical ve Tabakat', symbol: 'ر', detail: 'Âlimlerin biyografilerine dair önemli bir tabakat ve terâcim eseri. Râvi kayıtlarıyla ilişkilendirme henüz etkin değildir.' },
    { id: 10, title: 'el-Muvâfakât', arabic: 'الموافقات', author: 'Ebû İshak eş-Şâtıbî', subject: 'Fıkıh Usulü', symbol: 'أ', detail: 'Fıkıh usulü ve makāsıd literatüründe önemli bir eser. Konu fihristi ve atıf bağlantıları ileride eklenecektir.' }
  ];

  const grid = document.querySelector('#book-grid');
  const queryInput = document.querySelector('#catalog-query');
  const subjectFilter = document.querySelector('#subject-filter');
  const resultCount = document.querySelector('#result-count');
  const emptyState = document.querySelector('#catalog-empty');
  const clearButton = document.querySelector('#clear-search');
  const resetButton = document.querySelector('#reset-filters');
  const emptyReset = document.querySelector('#empty-reset');
  const year = document.querySelector('#year');

  if (!grid || !queryInput || !subjectFilter) return;
  if (year) year.textContent = new Date().getFullYear();

  const normalize = (value) => String(value || '')
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`ʿʾ]/g, '')
    .trim();

  function createBookCard(book) {
    const article = document.createElement('article');
    article.className = 'book-card';

    const top = document.createElement('div');
    top.className = 'book-card-top';
    const category = document.createElement('span');
    category.className = 'book-category';
    category.textContent = book.subject;
    const mark = document.createElement('span');
    mark.className = 'book-mark';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = book.symbol;
    top.append(category, mark);

    const arabic = document.createElement('div');
    arabic.className = 'book-arabic';
    arabic.lang = 'ar';
    arabic.dir = 'rtl';
    arabic.textContent = book.arabic;

    const title = document.createElement('h3');
    title.className = 'book-title';
    title.textContent = book.title;

    const author = document.createElement('p');
    author.className = 'book-author';
    author.textContent = book.author;

    const bottom = document.createElement('div');
    bottom.className = 'book-card-bottom';
    const status = document.createElement('span');
    status.className = 'record-status';
    status.textContent = 'Temel katalog kaydı';
    const details = document.createElement('button');
    details.type = 'button';
    details.className = 'record-detail';
    details.textContent = 'Kayıt notu +';
    details.setAttribute('aria-expanded', 'false');
    bottom.append(status, details);

    const detail = document.createElement('div');
    detail.className = 'book-detail';
    detail.hidden = true;
    const detailText = document.createElement('p');
    detailText.textContent = book.detail;
    detail.append(detailText);

    details.addEventListener('click', () => {
      const isOpen = !detail.hidden;
      detail.hidden = isOpen;
      details.setAttribute('aria-expanded', String(!isOpen));
      details.textContent = isOpen ? 'Kayıt notu +' : 'Kayıt notunu kapat −';
    });

    article.append(top, arabic, title, author, bottom, detail);
    return article;
  }

  function render() {
    const query = normalize(queryInput.value);
    const subject = subjectFilter.value;
    const filtered = books.filter((book) => {
      const matchesSubject = subject === 'all' || book.subject === subject;
      const haystack = normalize([book.title, book.arabic, book.author, book.subject, book.detail].join(' '));
      return matchesSubject && (!query || haystack.includes(query));
    });

    grid.replaceChildren(...filtered.map(createBookCard));
    resultCount.textContent = `${filtered.length} / ${books.length} eser listeleniyor`;
    emptyState.hidden = filtered.length !== 0;
    grid.hidden = filtered.length === 0;
  }

  function resetFilters() {
    queryInput.value = '';
    subjectFilter.value = 'all';
    render();
    queryInput.focus();
  }

  queryInput.addEventListener('input', render);
  subjectFilter.addEventListener('change', render);
  clearButton?.addEventListener('click', () => {
    queryInput.value = '';
    render();
    queryInput.focus();
  });
  resetButton?.addEventListener('click', (event) => {
    event.preventDefault();
    resetFilters();
  });
  emptyReset?.addEventListener('click', resetFilters);

  render();
})();
