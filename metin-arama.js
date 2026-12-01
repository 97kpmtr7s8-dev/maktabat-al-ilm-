(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const form = $('#text-search-form');
  const queryInput = $('#text-query');
  const modeSelect = $('#match-mode');
  const disciplineSelect = $('#discipline-filter');
  const resultsNode = $('#text-results');
  const emptyNode = $('#text-empty');
  const statusNode = $('#text-status');
  const countNode = $('#results-count');
  const uploadInput = $('#text-file-input');
  const uploadStatus = $('#upload-status');
  const pdfInput = $('#pdf-file-input');
  const pdfTitleInput = $('#pdf-title-input');
  const pdfAuthorInput = $('#pdf-author-input');
  const pdfDisciplineInput = $('#pdf-discipline-input');
  const pdfEditionInput = $('#pdf-edition-input');
  const pdfSourceInput = $('#pdf-source-input');
  const extractPdfButton = $('#extract-pdf-button');
  const pdfImportStatus = $('#pdf-import-status');
  const exportLocalButton = $('#export-local-docs');
  const localList = $('#local-doc-list');
  const localCount = $('#local-doc-count');
  const clearLocalButton = $('#clear-local-docs');
  const clearQueryButton = $('#clear-query');
  const yearNode = $('#year');

  if (!form || !queryInput || !resultsNode) return;
  if (yearNode) yearNode.textContent = String(new Date().getFullYear());

  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const MAX_PDF_BYTES = 30 * 1024 * 1024;
  const MAX_PDF_PAGES = 500;
  const PDFJS_VERSION = '6.5.438';
  const MAX_DOC_CHARS = 5_000_000;
  const MAX_TOTAL_LOCAL_CHARS = 20_000_000;
  const MAX_RESULTS = 100;
  const DB_NAME = 'mektebetul-ilim-texts-v04';
  const STORE_NAME = 'documents';

  let publicDocuments = [];
  let localDocuments = [];
  let db = null;
  let dbUnavailable = false;
  let selectedPdfFile = null;
  let pdfJsPromise = null;
  const normalizedPageCache = new WeakMap();

  function normalizeWithMap(input) {
    const source = String(input ?? '');
    let normalized = '';
    const indexMap = [];
    let previousWasSpace = true;
    for (let offset = 0; offset < source.length;) {
      const point = source.codePointAt(offset);
      const originalChar = String.fromCodePoint(point);
      let chunk = originalChar
        .toLocaleLowerCase('tr-TR')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
        .replace(/\u0640/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي');
      for (const ch of chunk) {
        if (/\s/u.test(ch)) {
          if (!previousWasSpace) {
            normalized += ' ';
            indexMap.push(offset);
          }
          previousWasSpace = true;
        } else {
          normalized += ch;
          indexMap.push(offset);
          previousWasSpace = false;
        }
      }
      offset += originalChar.length;
    }
    if (normalized.endsWith(' ')) {
      normalized = normalized.slice(0, -1);
      indexMap.pop();
    }
    return { text: normalized, indexMap };
  }

  function setStatus(message, type = 'info') {
    statusNode.textContent = message;
    statusNode.classList.remove('text-status-success', 'text-status-warning', 'text-status-error');
    if (type === 'success') statusNode.classList.add('text-status-success');
    if (type === 'warning') statusNode.classList.add('text-status-warning');
    if (type === 'error') statusNode.classList.add('text-status-error');
  }

  function safeText(value, fallback = 'Belirtilmemiş') {
    if (typeof value !== 'string') return fallback;
    const clean = value.trim();
    return clean || fallback;
  }

  function makeId(prefix = 'local') {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return `${prefix}-${window.crypto.randomUUID()}`;
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function validateDocument(raw, prefix = 'public') {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Belge kaydı nesne biçiminde olmalıdır.');
    let pages = Array.isArray(raw.pages) ? raw.pages : [];
    if (!pages.length && typeof raw.text === 'string') pages = [{ label: 'Metin', text: raw.text }];
    pages = pages.map((page, index) => {
      if (typeof page === 'string') return { label: `Bölüm ${index + 1}`, text: page };
      if (!page || typeof page.text !== 'string') throw new Error(`Belgenin ${index + 1}. metin parçasında text alanı bulunamadı.`);
      return { label: safeText(page.label || page.page || page.pageLabel, `Bölüm ${index + 1}`), text: page.text };
    }).filter(page => page.text.trim());
    if (!pages.length) throw new Error('Belgede aranabilir bir pages veya text alanı bulunamadı.');
    const charCount = pages.reduce((sum, page) => sum + page.text.length, 0);
    if (charCount > MAX_DOC_CHARS) throw new Error('Bir belge en fazla 5 milyon karakter olabilir. Metni cilt veya bölüm dosyalarına ayırın.');
    return {
      id: safeText(raw.id, makeId(prefix)),
      title: safeText(raw.title || raw.titleArabic, 'Başlıksız metin'),
      titleArabic: safeText(raw.titleArabic, ''),
      author: safeText(raw.author, 'Müellif belirtilmemiş'),
      discipline: safeText(raw.discipline, 'Sınıflandırılmamış'),
      source: safeText(raw.source, 'Kaynak bilgisi eklenmemiş'),
      edition: safeText(raw.edition, 'Baskı bilgisi eklenmemiş'),
      rights: safeText(raw.rights, 'Kullanım hakkı belirtilmemiş'),
      recordStatus: safeText(raw.recordStatus, 'review-needed'),
      isDemo: raw.recordStatus === 'demo' || raw.isDemo === true,
      origin: prefix,
      pages
    };
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('Bu tarayıcı IndexedDB depolamasını desteklemiyor.'));
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Tarayıcı veri alanı açılamadı.'));
      request.onblocked = () => reject(new Error('Veri alanı başka bir açık sekme tarafından kilitlenmiş.'));
    });
  }

  function idbRequest(mode, action) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Tarayıcı veri alanı kullanılamıyor.'));
      const tx = db.transaction(STORE_NAME, mode);
      const store = tx.objectStore(STORE_NAME);
      let request;
      try { request = action(store); } catch (error) { reject(error); return; }
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Tarayıcı veri işlemi tamamlanamadı.'));
    });
  }

  async function getLocalDocs() {
    if (!db) return [...localDocuments];
    return await idbRequest('readonly', store => store.getAll());
  }

  async function saveLocalDoc(doc) {
    if (!db) {
      localDocuments.push(doc);
      return;
    }
    await idbRequest('readwrite', store => store.put(doc));
  }

  async function deleteLocalDoc(id) {
    if (!db) {
      localDocuments = localDocuments.filter(doc => doc.id !== id);
      return;
    }
    await idbRequest('readwrite', store => store.delete(id));
  }

  async function deleteAllLocalDocs() {
    if (!db) {
      localDocuments = [];
      return;
    }
    await idbRequest('readwrite', store => store.clear());
  }

  function renderLocalDocList() {
    localList.replaceChildren();
    localCount.textContent = String(localDocuments.length);
    clearLocalButton.disabled = localDocuments.length === 0;
    if (exportLocalButton) exportLocalButton.disabled = localDocuments.length === 0;
    if (!localDocuments.length) {
      const item = document.createElement('li');
      item.className = 'local-doc-empty';
      item.textContent = 'Aktarılan metin yok.';
      localList.append(item);
      return;
    }
    localDocuments.forEach(doc => {
      const item = document.createElement('li');
      const title = document.createElement('span');
      title.textContent = doc.title;
      title.title = `${doc.author} · ${doc.pages.length} metin parçası`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Sil';
      remove.setAttribute('aria-label', `${doc.title} kaydını sil`);
      remove.addEventListener('click', async () => {
        try {
          await deleteLocalDoc(doc.id);
          localDocuments = await getLocalDocs();
          renderLocalDocList();
          runSearch();
          uploadStatus.textContent = `“${doc.title}” bu tarayıcıdan silindi.`;
        } catch (error) {
          uploadStatus.textContent = `Silme işlemi başarısız: ${error.message}`;
        }
      });
      item.append(title, remove);
      localList.append(item);
    });
  }

  function populateDisciplineFilter(documents) {
    const previous = disciplineSelect.value;
    const disciplines = [...new Set(documents.map(doc => doc.discipline).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
    disciplineSelect.replaceChildren(new Option('Bütün alanlar', 'all'));
    disciplines.forEach(value => disciplineSelect.add(new Option(value, value)));
    if (disciplines.includes(previous)) disciplineSelect.value = previous;
  }

  function getNormalizedPage(page) {
    let cached = normalizedPageCache.get(page);
    if (!cached) {
      cached = normalizeWithMap(page.text);
      normalizedPageCache.set(page, cached);
    }
    return cached;
  }

  function getSearchMatches(normalizedText, query, mode) {
    if (mode === 'phrase') {
      const first = normalizedText.indexOf(query);
      if (first < 0) return null;
      let occurrences = 0;
      let cursor = 0;
      while ((cursor = normalizedText.indexOf(query, cursor)) !== -1) { occurrences += 1; cursor += Math.max(query.length, 1); }
      return { index: first, occurrences };
    }
    const terms = [...new Set(query.split(' ').filter(Boolean))];
    const indexes = terms.map(term => normalizedText.indexOf(term));
    const present = indexes.filter(index => index >= 0);
    if (mode === 'all' && present.length !== terms.length) return null;
    if (mode === 'any' && !present.length) return null;
    return { index: Math.min(...present), occurrences: present.length };
  }

  function getSnippet(pageText, mapped, index, queryLength) {
    const startMapIndex = Math.max(0, index - 65);
    const endMapIndex = Math.min(mapped.indexMap.length - 1, index + Math.max(queryLength, 1) + 95);
    const startOffset = mapped.indexMap[startMapIndex] ?? 0;
    const endOffset = mapped.indexMap[endMapIndex] ?? pageText.length;
    const left = Math.max(0, startOffset - 8);
    const right = Math.min(pageText.length, endOffset + 120);
    let snippet = pageText.slice(left, right).trim();
    if (left > 0) snippet = `…${snippet}`;
    if (right < pageText.length) snippet = `${snippet}…`;
    return snippet || pageText.slice(0, 220);
  }

  function makeResultCard(hit) {
    const article = document.createElement('article');
    article.className = 'text-result-card';
    const top = document.createElement('div');
    top.className = 'text-result-top';
    const label = document.createElement('span');
    label.className = 'text-result-tag';
    label.textContent = hit.doc.discipline;
    top.append(label);
    if (hit.doc.isDemo) {
      const demo = document.createElement('span');
      demo.className = 'text-result-tag demo';
      demo.textContent = 'Temsilî test verisi';
      top.append(demo);
    } else if (hit.doc.origin === 'local') {
      const local = document.createElement('span');
      local.className = 'text-result-tag';
      local.textContent = 'Bu tarayıcıya aktarılmış';
      top.append(local);
    }
    article.append(top);
    const title = document.createElement('h3');
    title.textContent = hit.doc.title;
    article.append(title);
    if (hit.doc.titleArabic) {
      const arabicTitle = document.createElement('p');
      arabicTitle.className = 'text-result-arabic';
      arabicTitle.lang = 'ar';
      arabicTitle.dir = 'rtl';
      arabicTitle.textContent = hit.doc.titleArabic;
      article.append(arabicTitle);
    }
    const meta = document.createElement('p');
    meta.className = 'text-result-meta';
    meta.textContent = `${hit.doc.author} · ${hit.doc.edition}`;
    article.append(meta);
    const snippet = document.createElement('p');
    snippet.className = 'text-result-snippet';
    snippet.lang = /[\u0600-\u06ff]/.test(hit.snippet) ? 'ar' : 'tr';
    snippet.dir = 'auto';
    snippet.textContent = hit.snippet;
    article.append(snippet);
    const source = document.createElement('div');
    source.className = 'text-result-source';
    const sourceName = document.createElement('span');
    sourceName.textContent = `Kaynak: ${hit.doc.source}`;
    const page = document.createElement('span');
    page.textContent = `${hit.pageLabel} · ${hit.occurrences} eşleşme`;
    source.append(sourceName, page);
    article.append(source);
    return article;
  }

  function runSearch() {
    const rawQuery = queryInput.value.trim();
    const query = normalizeWithMap(rawQuery).text;
    const mode = modeSelect.value;
    const discipline = disciplineSelect.value;
    resultsNode.replaceChildren();
    emptyNode.hidden = true;
    if (!query) {
      countNode.textContent = 'Henüz arama yapılmadı';
      return;
    }
    if (query.length < 2) {
      countNode.textContent = 'Arama için en az iki karakter girin';
      return;
    }
    const documents = [...publicDocuments, ...localDocuments].filter(doc => discipline === 'all' || doc.discipline === discipline);
    const hits = [];
    for (const doc of documents) {
      for (const page of doc.pages) {
        const mapped = getNormalizedPage(page);
        const match = getSearchMatches(mapped.text, query, mode);
        if (!match) continue;
        hits.push({ doc, pageLabel: page.label, snippet: getSnippet(page.text, mapped, match.index, query.length), occurrences: match.occurrences });
      }
    }
    countNode.textContent = `${hits.length} metin parçasında eşleşme · ${documents.length} belge tarandı`;
    if (!hits.length) {
      emptyNode.hidden = false;
      return;
    }
    const visibleHits = hits.slice(0, MAX_RESULTS);
    visibleHits.forEach(hit => resultsNode.append(makeResultCard(hit)));
    if (hits.length > MAX_RESULTS) {
      const note = document.createElement('p');
      note.className = 'text-result-meta';
      note.textContent = `İlk ${MAX_RESULTS} sonuç gösteriliyor. Aramayı daraltarak daha az sonuç görüntüleyin.`;
      resultsNode.append(note);
    }
  }

  function readFileText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || '').replace(/^\uFEFF/, ''));
      reader.onerror = () => reject(reader.error || new Error(`${file.name} okunamadı.`));
      reader.readAsText(file, 'utf-8');
    });
  }

  function expandJsonRecords(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.documents)) return data.documents;
    return [data];
  }


  function setPdfStatus(message, state = 'info') {
    if (!pdfImportStatus) return;
    pdfImportStatus.textContent = message;
    pdfImportStatus.dataset.state = state;
  }

  async function loadPdfJs() {
    if (!pdfJsPromise) {
      const moduleUrl = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.mjs`;
      pdfJsPromise = import(moduleUrl).then(pdfjsLib => {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.mjs`;
        return pdfjsLib;
      }).catch(error => {
        pdfJsPromise = null;
        throw new Error(`PDF okuma kütüphanesi yüklenemedi. İnternet bağlantısını ve tarayıcı uyumluluğunu kontrol edin. Ayrıntı: ${error.message}`);
      });
    }
    return pdfJsPromise;
  }

  function joinPdfTextItems(items) {
    let output = '';
    let previousY = null;
    for (const item of items) {
      if (!item || typeof item.str !== 'string') continue;
      const text = item.str.replace(/\u0000/g, '').trim();
      if (!text) continue;
      const transform = Array.isArray(item.transform) ? item.transform : null;
      const y = transform && Number.isFinite(transform[5]) ? transform[5] : null;
      if (output) {
        if (y !== null && previousY !== null && Math.abs(y - previousY) > 2) {
          output = output.replace(/[ \t]+$/u, '') + '\n';
        } else if (!/[\s\n]$/u.test(output) && !/^[,.;:!?،؛؟»\])}]/u.test(text)) {
          output += ' ';
        }
      }
      output += text;
      if (item.hasEOL) output += '\n';
      previousY = y;
    }
    return output.replace(/[ \t]+\n/gu, '\n').replace(/\n{3,}/gu, '\n\n').trim();
  }

  async function extractPdfDocument(file) {
    if (!file) throw new Error('Önce bir PDF dosyası seçin.');
    if (file.size > MAX_PDF_BYTES) throw new Error('PDF 30 MB sınırını aşıyor. Daha küçük cilt veya bölümlere ayırın.');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) throw new Error('Seçilen dosya PDF biçiminde değil.');

    setPdfStatus('PDF okuma motoru yükleniyor…');
    const pdfjsLib = await loadPdfJs();
    setPdfStatus('PDF belleğe alınıyor…');
    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjsLib.getDocument({ data, useSystemFonts: true, isEvalSupported: false });
    const pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_PDF_PAGES) {
      await pdf.destroy();
      throw new Error(`PDF ${pdf.numPages} sayfa. Bu sürümde üst sınır ${MAX_PDF_PAGES} sayfadır; dosyayı daha küçük bölümlere ayırın.`);
    }

    const pages = [];
    let totalChars = 0;
    let emptyPages = 0;
    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        setPdfStatus(`PDF sayfaları okunuyor: ${pageNumber} / ${pdf.numPages}`);
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        const text = joinPdfTextItems(content.items || []);
        page.cleanup();
        if (!text) {
          emptyPages += 1;
          continue;
        }
        totalChars += text.length;
        if (totalChars > MAX_DOC_CHARS) throw new Error('Çıkarılan metin 5 milyon karakter sınırını aşıyor. PDF dosyasını cilt veya bölüm olarak ayırın.');
        pages.push({ label: `PDF sayfa ${pageNumber}`, text });
      }
    } finally {
      await pdf.destroy();
    }

    if (!pages.length) {
      throw new Error('PDF içinde çıkarılabilir metin bulunamadı. Dosya taranmış/görüntü tabanlı olabilir; OCR uygulanması gerekir.');
    }

    const baseName = file.name.replace(/\.pdf$/i, '');
    const raw = {
      id: makeId('local-pdf'),
      title: safeText(pdfTitleInput.value, baseName),
      author: safeText(pdfAuthorInput.value, 'Müellif belirtilmemiş'),
      discipline: safeText(pdfDisciplineInput.value, 'Belirtilmemiş'),
      source: safeText(pdfSourceInput.value, `Kullanıcının aktardığı yerel PDF: ${file.name}`),
      edition: safeText(pdfEditionInput.value, 'Baskı/neşir bilgisi kullanıcı tarafından belirtilmedi'),
      rights: 'Yerel kişisel çalışma; paylaşım ve yayımlama hakkı ayrıca doğrulanmalı',
      recordStatus: 'local-pdf-extract',
      originalFileName: file.name,
      pdfPageCount: pdf.numPages,
      emptyPdfPages: emptyPages,
      pages
    };
    const doc = validateDocument(raw, 'local');
    doc.originalFileName = file.name;
    doc.sourceFormat = 'PDF';
    doc.pdfPageCount = pdf.numPages;
    doc.emptyPdfPages = emptyPages;
    return doc;
  }

  async function importSelectedPdf() {
    if (!selectedPdfFile) return;
    extractPdfButton.disabled = true;
    pdfInput.disabled = true;
    try {
      const doc = await extractPdfDocument(selectedPdfFile);
      const current = await getLocalDocs();
      const currentChars = current.reduce((sum, item) => sum + item.pages.reduce((pageSum, page) => pageSum + page.text.length, 0), 0);
      const newChars = doc.pages.reduce((sum, page) => sum + page.text.length, 0);
      if (currentChars + newChars > MAX_TOTAL_LOCAL_CHARS) throw new Error('Bu tarayıcı için 20 milyon karakterlik kişisel koleksiyon sınırına ulaşılıyor. Önce bazı belgeleri dışa aktarın veya kaldırın.');
      doc.id = makeId('local-pdf');
      await saveLocalDoc(doc);
      localDocuments = await getLocalDocs();
      renderLocalDocList();
      populateDisciplineFilter([...publicDocuments, ...localDocuments]);
      runSearch();
      const skipped = doc.emptyPdfPages ? ` ${doc.emptyPdfPages} boş/metinsiz PDF sayfası atlandı.` : '';
      setPdfStatus(`“${doc.title}” eklendi: ${doc.pages.length} metin sayfası ve ${doc.pages.reduce((sum, page) => sum + page.text.length, 0).toLocaleString('tr-TR')} karakter çıkarıldı.${skipped} Artık arama kutusundan tarayabilirsiniz.`, 'success');
      selectedPdfFile = null;
      pdfInput.value = '';
      pdfInput.disabled = false;
      extractPdfButton.disabled = true;
    } catch (error) {
      setPdfStatus(`PDF aktarılamadı: ${error.message}`, 'error');
      pdfInput.disabled = false;
      extractPdfButton.disabled = !selectedPdfFile;
    }
  }

  function exportLocalDocuments() {
    if (!localDocuments.length) return;
    const payload = {
      schemaVersion: '1.0',
      exportedAt: new Date().toISOString(),
      note: 'Kişisel tarayıcı koleksiyonunun yedeği. Ortak koleksiyona eklemeden önce kaynak, sayfa eşleşmesi ve kullanım haklarını doğrulayın.',
      documents: localDocuments.map(doc => ({
        id: doc.id,
        title: doc.title,
        titleArabic: doc.titleArabic || '',
        author: doc.author,
        discipline: doc.discipline,
        source: doc.source,
        edition: doc.edition,
        rights: doc.rights,
        recordStatus: doc.recordStatus,
        originalFileName: doc.originalFileName || '',
        pages: doc.pages.map(page => ({ label: page.label, text: page.text }))
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `mektebetul-ilim-kisisel-metinler-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    uploadStatus.textContent = 'Kişisel metin koleksiyonunun JSON yedeği indirildi.';
  }

  async function importFiles(files) {
    if (!files.length) return;
    let imported = 0;
    const errors = [];
    for (const file of files) {
      try {
        if (file.size > MAX_FILE_BYTES) throw new Error('Dosya 10 MB sınırını aşıyor; daha küçük bölümlere ayırın.');
        const content = await readFileText(file);
        const ext = file.name.toLowerCase().split('.').pop();
        let docs = [];
        if (ext === 'txt') {
          docs = [validateDocument({
            title: file.name.replace(/\.txt$/i, ''),
            author: 'Kullanıcı tarafından aktarıldı',
            discipline: 'Kişisel metin',
            source: 'Kullanıcının bu tarayıcıya aktardığı TXT dosyası',
            edition: 'Dosyada sayfa künyesi bulunmuyor',
            rights: 'Kullanıcı tarafından belirtilmeli',
            recordStatus: 'local-import',
            pages: [{ label: 'TXT dosyası · tek metin parçası', text: content }]
          }, 'local')];
        } else if (ext === 'json') {
          const parsed = JSON.parse(content);
          docs = expandJsonRecords(parsed).map(raw => validateDocument(raw, 'local'));
        } else {
          throw new Error('Yalnızca .txt veya .json dosyası aktarılabilir.');
        }
        const current = await getLocalDocs();
        const currentChars = current.reduce((sum, doc) => sum + doc.pages.reduce((pageSum, page) => pageSum + page.text.length, 0), 0);
        const newChars = docs.reduce((sum, doc) => sum + doc.pages.reduce((pageSum, page) => pageSum + page.text.length, 0), 0);
        if (currentChars + newChars > MAX_TOTAL_LOCAL_CHARS) throw new Error('Bu tarayıcı için 20 milyon karakterlik uygulama sınırına ulaşılıyor.');
        for (const doc of docs) {
          doc.id = makeId('local');
          doc.originalFileName = file.name;
          await saveLocalDoc(doc);
          imported += 1;
        }
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
      }
    }
    localDocuments = await getLocalDocs();
    renderLocalDocList();
    populateDisciplineFilter([...publicDocuments, ...localDocuments]);
    runSearch();
    uploadInput.value = '';
    if (imported && errors.length) uploadStatus.textContent = `${imported} belge aktarıldı. Bazı dosyalar alınamadı: ${errors.join(' | ')}`;
    else if (imported) uploadStatus.textContent = `${imported} belge bu tarayıcıya eklendi. Aramak için yukarıdaki kutuya ifade yaz.`;
    else uploadStatus.textContent = `Dosyalar aktarılamadı: ${errors.join(' | ')}`;
  }

  async function loadPublicCorpus() {
    const manifestResponse = await fetch('./metinler/manifest.json', { cache: 'no-cache' });
    if (!manifestResponse.ok) throw new Error(`metinler/manifest.json yüklenemedi (HTTP ${manifestResponse.status}).`);
    const manifest = await manifestResponse.json();
    if (!Array.isArray(manifest.documentFiles)) throw new Error('Koleksiyon manifestinde documentFiles listesi bulunamadı.');
    const loaded = [];
    const failures = [];
    for (const relativePath of manifest.documentFiles) {
      if (typeof relativePath !== 'string' || relativePath.includes('..') || relativePath.startsWith('/') || !relativePath.endsWith('.json')) {
        failures.push(`Geçersiz koleksiyon yolu: ${String(relativePath)}`);
        continue;
      }
      try {
        const response = await fetch(`./metinler/${relativePath}`, { cache: 'no-cache' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        for (const raw of expandJsonRecords(data)) loaded.push(validateDocument(raw, 'public'));
      } catch (error) {
        failures.push(`${relativePath}: ${error.message}`);
      }
    }
    publicDocuments = loaded;
    if (failures.length && loaded.length) setStatus(`${loaded.length} açık metin kaydı yüklendi; bazı dosyalar yüklenemedi: ${failures.join(' · ')}`, 'warning');
    else if (failures.length) setStatus(`Açık koleksiyon yüklenemedi: ${failures.join(' · ')}`, 'error');
    else if (loaded.length) setStatus(`${loaded.length} açık metin kaydı yüklendi. Not: İlk kayıt yalnızca teknik arama denemesidir; ilmî kaynak değildir.`, 'success');
    else setStatus('Koleksiyon dosyası yüklendi ancak içinde belge kaydı bulunmuyor.', 'warning');
    populateDisciplineFilter([...publicDocuments, ...localDocuments]);
  }

  form.addEventListener('submit', event => { event.preventDefault(); runSearch(); });
  modeSelect.addEventListener('change', runSearch);
  disciplineSelect.addEventListener('change', runSearch);
  clearQueryButton.addEventListener('click', () => { queryInput.value = ''; runSearch(); queryInput.focus(); });
  document.querySelectorAll('[data-query]').forEach(button => button.addEventListener('click', () => {
    queryInput.value = button.dataset.query || '';
    modeSelect.value = 'phrase';
    runSearch();
    queryInput.focus();
  }));
  uploadInput.addEventListener('change', () => importFiles([...uploadInput.files]));
  if (pdfInput && extractPdfButton) {
    pdfInput.addEventListener('change', () => {
      selectedPdfFile = pdfInput.files && pdfInput.files[0] ? pdfInput.files[0] : null;
      if (selectedPdfFile && !pdfTitleInput.value.trim()) pdfTitleInput.value = selectedPdfFile.name.replace(/\.pdf$/i, '');
      extractPdfButton.disabled = !selectedPdfFile;
      setPdfStatus(selectedPdfFile ? `${selectedPdfFile.name} seçildi. Bilinen künye alanlarını doldurup metin çıkarma işlemini başlatın.` : 'Henüz PDF seçilmedi.');
    });
    extractPdfButton.addEventListener('click', importSelectedPdf);
  }
  if (exportLocalButton) exportLocalButton.addEventListener('click', exportLocalDocuments);
  clearLocalButton.addEventListener('click', async () => {
    if (!window.confirm('Bu tarayıcıya aktardığınız bütün kişisel metinler silinsin mi?')) return;
    try {
      await deleteAllLocalDocs();
      localDocuments = [];
      renderLocalDocList();
      populateDisciplineFilter(publicDocuments);
      runSearch();
      uploadStatus.textContent = 'Kişisel metinlerin tamamı bu tarayıcıdan silindi.';
    } catch (error) {
      uploadStatus.textContent = `Silme işlemi başarısız: ${error.message}`;
    }
  });

  async function init() {
    try {
      db = await openDatabase();
      localDocuments = await getLocalDocs();
      renderLocalDocList();
    } catch (error) {
      dbUnavailable = true;
      localDocuments = [];
      renderLocalDocList();
      uploadStatus.textContent = `Kalıcı tarayıcı depolaması açılamadı (${error.message}). Bu oturumda metin aktarımı denenebilir ancak sayfayı kapatınca kaybolabilir.`;
    }
    try {
      await loadPublicCorpus();
    } catch (error) {
      setStatus(`Açık koleksiyon verisi yüklenemedi: ${error.message}. GitHub deposunda metinler/ klasörünü ve manifest.json dosyasını kontrol edin.`, 'error');
    }
    if (dbUnavailable) uploadStatus.textContent += ' Tarayıcı depolama alanının kullanılabilirliği sınırlı.';
    runSearch();
  }

  init();
})();
