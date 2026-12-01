(() => {
  'use strict';
  const grid = document.querySelector('#book-grid');
  const queryInput = document.querySelector('#catalog-query');
  const subjectFilter = document.querySelector('#subject-filter');
  const sortFilter = document.querySelector('#sort-filter');
  const resultCount = document.querySelector('#result-count');
  const emptyState = document.querySelector('#catalog-empty');
  const clearButton = document.querySelector('#clear-search');
  const resetButton = document.querySelector('#reset-filters');
  const emptyReset = document.querySelector('#empty-reset');
  const year = document.querySelector('#year');
  const status = document.querySelector('#catalog-status');
  const totalCount = document.querySelector('#total-count');
  const authorCount = document.querySelector('#author-count');
  const subjectCount = document.querySelector('#subject-count');
  const editionCount = document.querySelector('#edition-count');
  const versionLabel = document.querySelector('#catalog-version');
  if (!grid || !queryInput || !subjectFilter || !sortFilter) return;
  if (year) year.textContent = new Date().getFullYear();
  let works = [], authors = [], editions = [], sources = [];
  let authorById = new Map(), editionsById = new Map(), sourcesById = new Map();

  const normalize = (value) => String(value ?? '')
    .toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ـ/g, '').replace(/[’'`ʿʾ]/g, '').replace(/\s+/g, ' ').trim();

  function addText(parent, tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value == null || value === '' ? 'Belirtilmemiş.' : String(value);
    parent.append(node); return node;
  }
  function addMetaRow(list, label, value) {
    const row = document.createElement('div'); row.className = 'metadata-row';
    addText(row, 'dt', '', label); addText(row, 'dd', '', value); list.append(row);
  }
  function safeHttpUrl(value) {
    try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) ? u.href : null; }
    catch { return null; }
  }
  function appendSourceLinks(parent, sourceIds, heading) {
    const wrap = document.createElement('section'); wrap.className = 'source-list-wrap';
    addText(wrap, 'h4', 'source-heading', heading);
    const items = (sourceIds || []).map(id => sourcesById.get(id)).filter(Boolean);
    if (!items.length) { addText(wrap, 'p', 'source-empty', 'Bu bölüm için kaynak bağlantısı eklenmemiş.'); parent.append(wrap); return; }
    const list = document.createElement('ul'); list.className = 'source-list';
    items.forEach(source => {
      const li = document.createElement('li'); const url = safeHttpUrl(source.url);
      if (url) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = source.title; li.append(a); }
      else addText(li, 'span', 'source-invalid', `${source.title} (geçerli bağlantı yok)`);
      addText(li, 'span', 'source-supports', `${source.institution || 'Kaynak'} · ${source.supports || ''}`);
      list.append(li);
    });
    wrap.append(list); parent.append(wrap);
  }
  function createEditionSection(work) {
    const section = document.createElement('section'); section.className = 'edition-section';
    addText(section, 'h4', 'source-heading', 'Baskı / neşir kayıtları');
    const items = (work.editionRecordIds || []).map(id => editionsById.get(id)).filter(Boolean);
    if (!items.length) {
      addText(section, 'p', 'source-empty', 'Bu eser için henüz ayrı bir baskı/neşir künyesi kaydedilmedi. Bu, eserin baskısı bulunmadığı anlamına gelmez.');
      return section;
    }
    const list = document.createElement('div'); list.className = 'edition-list';
    items.forEach(edition => {
      const card = document.createElement('article'); card.className = 'edition-record';
      addText(card, 'strong', 'edition-title', edition.title);
      const dl = document.createElement('dl'); dl.className = 'metadata-grid edition-meta';
      const recordTypeLabels = { printed_edition_catalogue: 'Matbu baskı katalog kaydı', catalogued_text_record: 'Kataloglanmış metin kaydı', volume_edition_record: 'Belirli cilt neşir kaydı' };
      addMetaRow(dl, 'Kayıt türü', recordTypeLabels[edition.recordType] || edition.recordType);
      addMetaRow(dl, 'Muhakkik / editör', edition.editor);
      addMetaRow(dl, 'Takdim eden', edition.forewordBy);
      addMetaRow(dl, 'Yayınevi', edition.publisher);
      addMetaRow(dl, 'Basım yeri', edition.publicationPlace);
      addMetaRow(dl, 'Yayın yılı', edition.publicationYear);
      addMetaRow(dl, 'Baskı bilgisi', edition.editionStatement);
      addMetaRow(dl, 'Cilt bilgisi', edition.volumeCount);
      addMetaRow(dl, 'Dil', edition.language);
      card.append(dl);
      addText(card, 'p', 'edition-note', edition.verificationNote || 'Künye alanları katalog kaynağına göre gösterilmiştir.');
      if (edition.catalogNotes) addText(card, 'p', 'edition-catalog-note', `Katalog notu: ${edition.catalogNotes}`);
      appendSourceLinks(card, edition.sourceIds, 'Bu katalog kaydının kaynağı');
      list.append(card);
    });
    section.append(list); return section;
  }
  function createWorkCard(work) {
    const author = authorById.get(work.authorId) || {};
    const article = document.createElement('article'); article.className = 'book-card'; article.dataset.recordId = work.id;
    const top = document.createElement('div'); top.className = 'book-card-top';
    addText(top, 'span', 'book-category', work.discipline);
    const mark = addText(top, 'span', 'book-mark', (work.discipline || 'م').slice(0,1)); mark.setAttribute('aria-hidden','true');
    const arabic = addText(article, 'div', 'book-arabic', work.titleArabic); arabic.lang='ar'; arabic.dir='rtl';
    addText(article, 'h3', 'book-title', work.title);
    addText(article, 'p', 'book-author', author.name || 'Müellif bilgisi eklenmemiş.');
    addText(article, 'p', 'book-summary', work.description);
    const badges = document.createElement('div'); badges.className='record-badges';
    addText(badges,'span','record-badge',`Vefat: ${author.deathAH ?? '—'} H`);
    addText(badges,'span','record-badge record-badge-muted',work.subdiscipline);
    addText(badges,'span','record-badge record-badge-muted',`${(work.editionRecordIds || []).length} künye kaydı`);
    const bottom = document.createElement('div'); bottom.className='book-card-bottom';
    addText(bottom,'span','record-status',`${(work.sourceIds || []).length} eser kaynağı`);
    const button=document.createElement('button'); button.type='button'; button.className='record-detail'; button.textContent='Künye ve kaynaklar +'; button.setAttribute('aria-expanded','false'); bottom.append(button);
    const detail=document.createElement('section'); detail.className='book-detail'; detail.hidden=true; detail.setAttribute('aria-label',`${work.title} ayrıntıları`);
    const meta=document.createElement('dl'); meta.className='metadata-grid';
    addMetaRow(meta,'Arapça eser adı',work.titleArabic);
    addMetaRow(meta,'Latin harfli başlık',work.titleTransliteration);
    addMetaRow(meta,'Müellif',author.name);
    addMetaRow(meta,'Müellif adı (Arapça)',author.nameArabic);
    addMetaRow(meta,'Müellifin vefatı',author.deathAH ? `${author.deathAH} H` : null);
    addMetaRow(meta,'İlim dalı',work.discipline);
    addMetaRow(meta,'Alt alan',work.subdiscipline);
    addMetaRow(meta,'Dil',work.language);
    addMetaRow(meta,'Eser kaydı durumu',work.recordStatus);
    addMetaRow(meta,'Tam metin durumu',work.fullTextStatus);
    addMetaRow(meta,'Kayıt notu',work.recordNote);
    detail.append(meta,createEditionSection(work));
    appendSourceLinks(detail,author.sourceIds,'Müellif kaynakları');
    appendSourceLinks(detail,work.sourceIds,'Eser kaynakları');
    button.addEventListener('click',()=>{const open=detail.hidden;detail.hidden=!open;button.setAttribute('aria-expanded',String(open));button.textContent=open?'Künye ve kaynakları kapat −':'Künye ve kaynaklar +';});
    article.append(top,badges,bottom,detail); return article;
  }
  function populateSubjects(){
    const values=[...new Set(works.map(w=>w.discipline).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));
    subjectFilter.replaceChildren(new Option('Bütün alanlar','all'));
    values.forEach(s=>subjectFilter.add(new Option(s,s)));
    if(subjectCount)subjectCount.textContent=String(values.length);
  }
  function sortWorks(items){const sorted=[...items];switch(sortFilter.value){case'author':sorted.sort((a,b)=>(authorById.get(a.authorId)?.name||'').localeCompare(authorById.get(b.authorId)?.name||'','tr'));break;case'death':sorted.sort((a,b)=>(authorById.get(a.authorId)?.deathAH??9999)-(authorById.get(b.authorId)?.deathAH??9999));break;default:sorted.sort((a,b)=>a.title.localeCompare(b.title,'tr'));}return sorted;}
  function render(){
    const query=normalize(queryInput.value), subject=subjectFilter.value;
    const filtered=works.filter(work=>{
      const author=authorById.get(work.authorId)||{};
      const editionData=(work.editionRecordIds||[]).map(id=>editionsById.get(id)).filter(Boolean).flatMap(e=>[e.title,e.editor,e.publisher,e.publicationPlace,e.publicationYear,e.editionStatement,e.volumeCount]);
      const editionSources=(work.editionRecordIds||[]).map(id=>editionsById.get(id)).filter(Boolean).flatMap(e=>e.sourceIds||[]);
      const sourceData=[...(work.sourceIds||[]),...(author.sourceIds||[]),...editionSources].map(id=>sourcesById.get(id)).filter(Boolean).flatMap(s=>[s.title,s.institution,s.supports]);
      const fields=[work.title,work.titleTransliteration,work.titleArabic,author.name,author.nameArabic,author.deathAH,work.discipline,work.subdiscipline,work.description,...editionData,...sourceData];
      return (subject==='all'||work.discipline===subject)&&(!query||normalize(fields.join(' ')).includes(query));
    });
    const ordered=sortWorks(filtered);grid.replaceChildren(...ordered.map(createWorkCard));
    if(resultCount)resultCount.textContent=`${ordered.length} / ${works.length} eser listeleniyor`;
    emptyState.hidden=ordered.length!==0;grid.hidden=ordered.length===0;
  }
  function resetFilters(){queryInput.value='';subjectFilter.value='all';sortFilter.value='title';render();queryInput.focus();}
  async function init(){
    try{
      const response=await fetch(new URL('./books.json',window.location.href),{cache:'no-store'});
      if(!response.ok)throw new Error(`books.json yüklenemedi (HTTP ${response.status}).`);
      const data=await response.json();
      if(!data||!Array.isArray(data.works)||!Array.isArray(data.authors)||!Array.isArray(data.editions)||!Array.isArray(data.sources))throw new Error('Katalog veri modeli beklenen yapıda değil.');
      works=data.works;authors=data.authors;editions=data.editions;sources=data.sources;
      authorById=new Map(authors.map(a=>[a.id,a]));editionsById=new Map(editions.map(e=>[e.id,e]));sourcesById=new Map(sources.map(s=>[s.id,s]));
      populateSubjects();if(totalCount)totalCount.textContent=String(works.length);if(authorCount)authorCount.textContent=String(authors.length);if(editionCount)editionCount.textContent=String(editions.length);
      if(versionLabel)versionLabel.textContent=`Bibliyografik katalog · ${data.schemaVersion||'sürüm bilgisi yok'}`;
      status.textContent=`Katalog yüklendi: ${works.length} eser, ${authors.length} müellif, ${editions.length} ayrı baskı/neşir/katalog kaydı. Veri güncellemesi: ${data.updatedAt||'belirtilmedi'}.`;
      status.classList.add('catalog-status-success');render();
    }catch(error){console.error('Mektebetü’l-İlim katalog hatası:',error);status.textContent='Katalog verisi yüklenemedi. books.json dosyasının kutuphane.html ile aynı ana dizinde bulunduğunu ve GitHub Pages dağıtımının tamamlandığını kontrol edin.';status.classList.add('catalog-status-error');if(resultCount)resultCount.textContent='Katalog yüklenemedi';grid.hidden=true;}
  }
  queryInput.addEventListener('input',render);subjectFilter.addEventListener('change',render);sortFilter.addEventListener('change',render);
  clearButton?.addEventListener('click',()=>{queryInput.value='';render();queryInput.focus();});
  resetButton?.addEventListener('click',event=>{event.preventDefault();resetFilters();});emptyReset?.addEventListener('click',resetFilters);
  init();
})();
