(function (global) {
  'use strict';

  const STORAGE_KEY = 'jimkkurim.travel.v1';
  const MAX_TRIPS = 50;
  const MAX_ITEMS = 300;
  const CATEGORIES = [
    { id: 'docs', name: '서류·결제', icon: 'passport' },
    { id: 'clothes', name: '의류', icon: 'shirt' },
    { id: 'toiletries', name: '세면·생활', icon: 'sparkles' },
    { id: 'electronics', name: '전자기기', icon: 'plug' },
    { id: 'essentials', name: '건강·기타', icon: 'heart' },
    { id: 'extras', name: '여행별 준비물', icon: 'bag' }
  ];
  const STYLES = [
    { id: 'beach', name: '휴양·물놀이', icon: 'sun' },
    { id: 'business', name: '출장', icon: 'briefcase' },
    { id: 'camping', name: '캠핑', icon: 'tent' }
  ];
  const BASE_ITEMS = [
    ['id-card', '신분증', 'docs', 1, true],
    ['wallet', '지갑·결제 카드', 'docs', 1, true],
    ['reservations', '숙소·교통 예약 내역', 'docs', 1, true],
    ['tops', '상의', 'clothes', 2],
    ['bottoms', '하의', 'clothes', 1],
    ['underwear', '속옷', 'clothes', 3],
    ['socks', '양말', 'clothes', 3],
    ['sleepwear', '잠옷', 'clothes', 1],
    ['outerwear', '가벼운 겉옷', 'clothes', 1],
    ['toothbrush', '칫솔·치약', 'toiletries', 1],
    ['cleanser', '세안용품', 'toiletries', 1],
    ['shower', '샴푸·바디워시', 'toiletries', 1],
    ['skincare', '기초 화장품', 'toiletries', 1],
    ['towel', '수건', 'toiletries', 1],
    ['tissues', '휴지·물티슈', 'toiletries', 1],
    ['phone', '휴대폰', 'electronics', 1, true],
    ['charger', '충전기·케이블', 'electronics', 1, true],
    ['power-bank', '보조배터리', 'electronics', 1],
    ['earphones', '이어폰', 'electronics', 1],
    ['personal-care', '평소 사용하는 개인용품', 'essentials', 1],
    ['umbrella', '접이식 우산', 'essentials', 1],
    ['water-bottle', '물병·텀블러', 'essentials', 1],
    ['laundry-bag', '세탁물 주머니', 'essentials', 1],
    ['small-bag', '가벼운 보조 가방', 'essentials', 1]
  ];
  const PRESETS = {
    overseas: [
      ['passport', '여권', 'docs', 1, true],
      ['passport-copy', '여권 사본', 'docs', 1],
      ['foreign-payment', '현지 결제 수단', 'docs', 1],
      ['flight-booking', '항공권 예약 내역', 'docs', 1],
      ['adapter', '여행용 어댑터', 'electronics', 1],
      ['connectivity', '여행 중 통신 준비', 'electronics', 1]
    ],
    beach: [
      ['swimwear', '수영복', 'extras', 1],
      ['water-shoes', '물놀이용 신발', 'extras', 1],
      ['hat', '모자', 'extras', 1],
      ['sunglasses', '선글라스', 'extras', 1],
      ['waterproof-pouch', '방수팩', 'extras', 1],
      ['beach-towel', '비치 타월', 'extras', 1]
    ],
    business: [
      ['laptop', '노트북', 'electronics', 1],
      ['laptop-charger', '노트북 충전기', 'electronics', 1],
      ['work-documents', '업무 자료', 'docs', 1],
      ['stationery', '필기구·노트', 'extras', 1],
      ['work-clothes', '업무용 의류', 'clothes', 1]
    ],
    camping: [
      ['tent', '텐트', 'extras', 1],
      ['sleeping-bag', '침낭', 'extras', 1],
      ['sleeping-mat', '캠핑 매트', 'extras', 1],
      ['lantern', '랜턴', 'extras', 1],
      ['camp-chair', '캠핑 의자', 'extras', 1],
      ['camp-tableware', '캠핑용 식기', 'extras', 1],
      ['trash-bag', '쓰레기봉투', 'extras', 1]
    ]
  };

  function uid(prefix) {
    const random = global.crypto && typeof global.crypto.randomUUID === 'function'
      ? global.crypto.randomUUID()
      : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 11);
    return prefix + '-' + random;
  }

  function normalizeName(value) {
    return String(value).normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ko');
  }

  function recommendationRows(trip) {
    return BASE_ITEMS.concat(trip.region === 'overseas' ? PRESETS.overseas : [], ...trip.styles.map(style => PRESETS[style] || []));
  }

  function addRecommendations(trip, restoreDeleted) {
    const ids = new Set(trip.items.map(item => item.id));
    const names = new Set(trip.items.map(item => normalizeName(item.name)));
    const deleted = new Set(trip.deletedPresetIds);
    let added = 0;
    for (const row of recommendationRows(trip)) {
      const [id, name, category, quantity, essential] = row;
      if (ids.has(id) || names.has(normalizeName(name)) || (!restoreDeleted && deleted.has(id)) || trip.items.length >= MAX_ITEMS) continue;
      trip.items.push({ id, name, category, quantity, checked: false, essential: !!essential, custom: false });
      ids.add(id);
      names.add(normalizeName(name));
      deleted.delete(id);
      added++;
    }
    trip.deletedPresetIds = Array.from(deleted);
    return added;
  }

  function createTrip(details) {
    const trip = {
      id: uid('trip'), name: '나의 첫 여행', destination: '', startDate: '', endDate: '',
      region: 'domestic', styles: [], note: '', items: [], deletedPresetIds: []
    };
    if (details) Object.assign(trip, details);
    addRecommendations(trip, false);
    return trip;
  }

  function validDate(value) {
    if (value === '') return true;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    if (year < 1900 || year > 2200) return false;
    const d = new Date(Date.UTC(year, month - 1, day));
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
  }

  function validateState(raw) {
    if (!raw || typeof raw !== 'object' || raw.version !== 1 || !Array.isArray(raw.trips) || !raw.trips.length || raw.trips.length > MAX_TRIPS) throw new Error('여행 목록 형식이 올바르지 않아요.');
    const tripIds = new Set();
    const isId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
    const text = (value, limit, empty) => typeof value === 'string' && value.length <= limit && (empty || value.trim().length > 0);
    const categoryIds = new Set(CATEGORIES.map(category => category.id));
    const styleIds = new Set(STYLES.map(style => style.id));
    const trips = raw.trips.map(t => {
      if (!t || !isId(t.id) || tripIds.has(t.id) || !text(t.name, 80, false) || !text(t.destination, 80, true) || !text(t.note, 2000, true)) throw new Error('여행 정보 형식이 올바르지 않아요.');
      if (!validDate(t.startDate) || !validDate(t.endDate) || (t.endDate && (!t.startDate || t.endDate < t.startDate))) throw new Error('여행 날짜가 올바르지 않아요.');
      if (!['domestic', 'overseas'].includes(t.region) || !Array.isArray(t.styles) || t.styles.length > 3 || t.styles.some(s => !styleIds.has(s))) throw new Error('여행 유형이 올바르지 않아요.');
      if (!Array.isArray(t.items) || t.items.length > MAX_ITEMS || !Array.isArray(t.deletedPresetIds) || t.deletedPresetIds.length > MAX_ITEMS || t.deletedPresetIds.some(id => !isId(id))) throw new Error('준비물 목록 형식이 올바르지 않아요.');
      tripIds.add(t.id);
      const itemIds = new Set();
      const items = t.items.map(item => {
        if (!item || !isId(item.id) || itemIds.has(item.id) || !text(item.name, 80, false) || !categoryIds.has(item.category) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99 || typeof item.checked !== 'boolean' || typeof item.essential !== 'boolean' || typeof item.custom !== 'boolean') throw new Error('준비물 형식이 올바르지 않아요.');
        itemIds.add(item.id);
        return { id: item.id, name: item.name.trim(), category: item.category, quantity: item.quantity, checked: item.checked, essential: item.essential, custom: item.custom };
      });
      return { id: t.id, name: t.name.trim(), destination: t.destination.trim(), startDate: t.startDate, endDate: t.endDate, region: t.region, styles: Array.from(new Set(t.styles)), note: t.note, items, deletedPresetIds: Array.from(new Set(t.deletedPresetIds)) };
    });
    return { version: 1, trips, currentTripId: tripIds.has(raw.currentTripId) ? raw.currentTripId : trips[0].id, updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0 };
  }

  function validateBackup(raw) {
    if (!raw || raw.app !== 'jimkkurim' || raw.version !== 1) throw new Error('짐꾸림에서 내보낸 백업 파일을 선택해 주세요.');
    return validateState(raw.data);
  }

  function localToday() {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }

  function dayDifference(from, to) {
    const a = from.split('-').map(Number);
    const b = to.split('-').map(Number);
    return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
  }

  function formatDate(value) {
    return value ? value.replaceAll('-', '.') : '';
  }

  function dateInfo(trip, includeCountdown) {
    if (!trip.startDate) return '여행 날짜를 정해 보세요';
    let result = formatDate(trip.startDate);
    if (trip.endDate) {
      const nights = dayDifference(trip.startDate, trip.endDate);
      result += ' – ' + formatDate(trip.endDate) + ' · ' + (nights === 0 ? '당일 여행' : nights + '박 ' + (nights + 1) + '일');
    }
    if (includeCountdown) {
      const left = dayDifference(localToday(), trip.startDate);
      if (left > 0) result += ' · D-' + left;
      else if (left === 0) result += ' · 오늘 출발';
      else if (trip.endDate && trip.endDate >= localToday()) result += ' · 여행 중';
    }
    return result;
  }

  function buildText(trip) {
    const lines = ['짐꾸림 · ' + trip.name];
    if (trip.destination) lines.push('여행지: ' + trip.destination);
    if (trip.startDate) lines.push('일정: ' + dateInfo(trip, false));
    lines.push('준비: ' + trip.items.filter(item => item.checked).length + ' / ' + trip.items.length + '개', '');
    for (const category of CATEGORIES) {
      const items = trip.items.filter(item => item.category === category.id);
      if (!items.length) continue;
      lines.push('[' + category.name + ']');
      items.forEach(item => lines.push((item.checked ? '☑ ' : '☐ ') + item.name + (item.quantity > 1 ? ' × ' + item.quantity : '')));
      lines.push('');
    }
    if (trip.note.trim()) lines.push('[여행 메모]', trip.note.trim());
    return lines.join('\n');
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { CATEGORIES, STYLES, BASE_ITEMS, PRESETS, createTrip, addRecommendations, validateState, validateBackup, validDate, dayDifference, dateInfo, buildText };
  if (typeof document === 'undefined') return;

  let state;
  let storageAvailable = true;
  let recoveryData = null;
  let startupNotice = '';
  let selectedCategory = 'all';
  let selectedFilter = 'all';
  let searchTerm = '';
  let activeDialog = null;
  let toastTimer = null;
  let printSnapshot = null;

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) for (const [key, value] of Object.entries(attrs)) {
      if (key === 'className') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key === 'dataset') Object.assign(node.dataset, value);
      else if (key === 'checked' || key === 'disabled' || key === 'hidden' || key === 'required' || key === 'readOnly') node[key] = value;
      else node.setAttribute(key, String(value));
    }
    if (children !== undefined) {
      for (const child of Array.isArray(children) ? children : [children]) {
        if (child !== null && child !== undefined) node.append(child instanceof Node ? child : document.createTextNode(String(child)));
      }
    }
    return node;
  }

  function icon(name, extraClass) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon' + (extraClass ? ' ' + extraClass : ''));
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#icon-' + name);
    svg.append(use);
    return svg;
  }

  const byId = id => document.getElementById(id);
  const trip = () => state.trips.find(t => t.id === state.currentTripId) || state.trips[0];
  const textAt = (id, text) => { const node = byId(id); if (node) node.textContent = String(text); };

  function load() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try { state = validateState(JSON.parse(raw)); }
        catch (_) {
          recoveryData = raw;
          startupNotice = '이전 저장 내용을 읽지 못했어요. 새 목록으로 시작합니다.';
        }
      }
    } catch (_) {
      storageAvailable = false;
      startupNotice = '자동 저장을 사용할 수 없어요. 창을 닫기 전에 백업해 주세요.';
    }
    if (!state) {
      const first = createTrip();
      state = { version: 1, trips: [first], currentTripId: first.id, updatedAt: Date.now() };
      if (!recoveryData) save();
    }
  }

  function updateSaveStatus() {
    const node = byId('save-status');
    if (!node) return;
    node.textContent = storageAvailable ? '이 브라우저에 자동 저장돼요' : '자동 저장 불가 · 백업해 주세요';
    node.classList.toggle('has-error', !storageAvailable);
    node.title = storageAvailable ? '같은 브라우저에서 다시 열면 이어서 준비할 수 있어요.' : '브라우저 저장 공간을 사용할 수 없어요. 백업 저장을 이용해 주세요.';
  }

  function save() {
    state.updatedAt = Date.now();
    try {
      if (recoveryData) {
        global.localStorage.setItem(STORAGE_KEY + '.recovery', recoveryData);
        recoveryData = null;
      }
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageAvailable = true;
    } catch (_) { storageAvailable = false; }
    updateSaveStatus();
  }

  function toast(message, actionLabel, action) {
    const root = byId('toast-root');
    if (!root) return;
    clearTimeout(toastTimer);
    const node = el('div', { className: 'toast', role: 'status' }, [icon('check'), el('span', { text: message })]);
    if (actionLabel && action) {
      const button = el('button', { className: 'toast-action', type: 'button', text: actionLabel });
      button.addEventListener('click', () => { clearTimeout(toastTimer); root.replaceChildren(); action(); });
      node.append(button);
    }
    const close = el('button', { className: 'toast-close', type: 'button', 'aria-label': '알림 닫기' }, icon('close'));
    close.addEventListener('click', () => { clearTimeout(toastTimer); root.replaceChildren(); });
    node.append(close);
    root.replaceChildren(node);
    toastTimer = setTimeout(() => root.replaceChildren(), actionLabel ? 9000 : 5000);
  }

  function focusKey() {
    return document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.focus : null;
  }

  function restoreFocus(key) {
    if (!key) return;
    const targets = Array.from(document.querySelectorAll('[data-focus]'));
    let found = targets.find(node => node.dataset.focus === key);
    if (found && found.disabled && /^(increase|decrease):/.test(key)) {
      const separator = key.indexOf(':');
      const id = key.slice(separator + 1);
      const opposite = (key.startsWith('increase:') ? 'decrease:' : 'increase:') + id;
      found = targets.find(node => node.dataset.focus === opposite && !node.disabled)
        || targets.find(node => node.dataset.focus === 'check:' + id && !node.disabled);
    }
    if (found && !found.disabled) found.focus({ preventScroll: true });
  }

  function renderTrip() {
    const current = trip();
    const select = byId('trip-select');
    if (select) {
      select.replaceChildren(...state.trips.map(t => el('option', { value: t.id, text: t.name })));
      select.value = current.id;
    }
    textAt('trip-title', current.name);
    textAt('trip-badge', current.region === 'overseas' ? '해외여행' : '국내여행');
    const meta = byId('trip-meta');
    if (meta) {
      meta.replaceChildren(
        el('span', { className: 'trip-meta-item' }, [icon('pin'), current.destination || '여행지를 정해 보세요']),
        el('span', { className: 'trip-meta-item' }, [icon('calendar'), dateInfo(current, true)])
      );
      if (current.styles.length) meta.append(el('span', { className: 'trip-meta-item' }, [icon('sparkles'), current.styles.map(s => STYLES.find(style => style.id === s).name).join(' · ')]));
    }
    const note = byId('trip-note');
    if (note && note.value !== current.note) note.value = current.note;
    document.title = current.name === '나의 첫 여행' ? '짐꾸림 — 가볍게 챙기고, 설레게 떠나요' : current.name + ' · 짐꾸림';
  }

  function renderCategories() {
    const current = trip();
    const root = byId('category-nav');
    if (!root) return;
    const categories = [{ id: 'all', name: '전체 준비물', icon: 'grid' }, ...CATEGORIES];
    root.replaceChildren(...categories.map(category => {
      const items = current.items.filter(item => category.id === 'all' || item.category === category.id);
      const button = el('button', {
        className: 'category-button' + (selectedCategory === category.id ? ' is-active' : ''),
        type: 'button', 'aria-pressed': selectedCategory === category.id,
        dataset: { category: category.id, focus: 'category:' + category.id }
      }, [icon(category.icon, 'category-icon'), el('span', { className: 'category-label', text: category.name }), el('span', { className: 'category-count', text: items.length })]);
      return button;
    }));
    textAt('category-total', current.items.length);
  }

  function createItemRow(item) {
    const input = el('input', {
      type: 'checkbox', className: 'visually-hidden item-checkbox', checked: item.checked,
      dataset: { itemId: item.id, focus: 'check:' + item.id }, 'aria-label': item.name + ' 챙김'
    });
    const itemText = el('span', { className: 'item-text' }, el('strong', { className: 'item-name', text: item.name }));
    if (item.essential || item.custom) itemText.append(el('small', { className: 'item-note' + (item.essential ? ' is-essential' : ''), text: item.essential ? '꼭 챙겨요' : '직접 추가' }));
    const label = el('label', { className: 'item-toggle' }, [input, el('span', { className: 'checkbox-visual' }, icon('check')), itemText]);
    const quantityButton = (direction, iconName) => el('button', {
      className: 'quantity-button', type: 'button', 'aria-label': item.name + ' 수량 ' + (direction > 0 ? '늘리기' : '줄이기'),
      disabled: direction > 0 ? item.quantity >= 99 : item.quantity <= 1,
      dataset: { action: direction > 0 ? 'increase' : 'decrease', itemId: item.id, focus: (direction > 0 ? 'increase:' : 'decrease:') + item.id }
    }, icon(iconName));
    const quantity = el('div', { className: 'quantity-control', 'aria-label': item.name + ' 수량' }, [
      quantityButton(-1, 'minus'), el('span', { className: 'quantity-value', text: item.quantity, 'aria-label': item.quantity + '개' }), quantityButton(1, 'plus')
    ]);
    const remove = el('button', { className: 'item-delete icon-button', type: 'button', 'aria-label': item.name + ' 삭제', title: '준비물 삭제', dataset: { action: 'delete-item', itemId: item.id, focus: 'delete:' + item.id } }, icon('close'));
    return el('div', { className: 'checklist-item' + (item.checked ? ' is-checked' : ''), dataset: { item: item.id } }, [label, el('div', { className: 'item-actions' }, [quantity, remove])]);
  }

  function renderChecklist() {
    const current = trip();
    const root = byId('checklist-groups');
    if (!root) return;
    const normalizedSearch = normalizeName(searchTerm);
    const visible = current.items.filter(item =>
      (selectedCategory === 'all' || item.category === selectedCategory) &&
      (selectedFilter === 'all' || (selectedFilter === 'packed' ? item.checked : !item.checked)) &&
      (!normalizedSearch || normalizeName(item.name).includes(normalizedSearch))
    );
    textAt('result-count', visible.length + '개 준비물');
    for (const filter of ['all', 'remaining', 'packed']) {
      const button = byId('filter-' + filter);
      if (button) {
        button.classList.toggle('is-active', selectedFilter === filter);
        button.setAttribute('aria-pressed', String(selectedFilter === filter));
      }
    }
    if (!visible.length) {
      let title = '이곳은 아직 비어 있어요';
      let description = '여행에 필요한 준비물을 직접 추가해 보세요.';
      if (searchTerm.trim()) { title = '찾는 준비물이 없어요'; description = '다른 이름으로 검색하거나 새 준비물을 추가해 보세요.'; }
      else if (selectedFilter === 'remaining') { title = '남은 준비물이 없어요!'; description = '이 목록은 모두 챙겼어요. 전체 준비물도 한 번 확인해 보세요.'; }
      else if (selectedFilter === 'packed') { title = '첫 준비물을 챙겨볼까요?'; description = '체크한 준비물은 여기에 모여요.'; }
      root.replaceChildren(el('div', { className: 'list-empty' }, [icon(selectedFilter === 'remaining' ? 'check' : 'bag'), el('h3', { text: title }), el('p', { text: description }), el('button', { className: 'button button-secondary', type: 'button', text: searchTerm.trim() ? '검색 지우기' : '준비물 추가', dataset: { action: searchTerm.trim() ? 'clear-search' : 'add-item' } })]));
      return;
    }
    root.replaceChildren(...CATEGORIES.map(category => {
      const categoryItems = visible.filter(item => item.category === category.id);
      if (!categoryItems.length) return null;
      const allItems = current.items.filter(item => item.category === category.id);
      const done = allItems.filter(item => item.checked).length;
      const header = el('header', { className: 'group-header' }, [
        el('div', { className: 'group-heading' }, [el('span', { className: 'group-icon' }, icon(category.icon)), el('h3', { text: category.name })]),
        el('span', { className: 'group-count', text: done + ' / ' + allItems.length, 'aria-label': allItems.length + '개 중 ' + done + '개 챙김' })
      ]);
      return el('section', { className: 'checklist-group', 'aria-label': category.name }, [header, el('div', { className: 'item-list' }, categoryItems.map(createItemRow))]);
    }).filter(Boolean));
  }

  function renderProgress() {
    const current = trip();
    const packed = current.items.filter(item => item.checked).length;
    const total = current.items.length;
    const percent = total ? Math.round(packed / total * 100) : 0;
    textAt('progress-percent', percent);
    const progressLabel = document.querySelector('.progress-label');
    if (progressLabel) progressLabel.textContent = total && percent === 100 ? '준비 완료!' : '차근차근 준비 중';
    textAt('packed-count', packed);
    textAt('remaining-count', total - packed);
    textAt('total-count', total);
    const ring = byId('progress-ring');
    if (ring) {
      ring.style.setProperty('--progress', percent + '%');
      ring.setAttribute('role', 'progressbar');
      ring.setAttribute('aria-valuemin', '0');
      ring.setAttribute('aria-valuemax', '100');
      ring.setAttribute('aria-valuenow', String(percent));
      ring.setAttribute('aria-label', '여행 준비율');
      ring.setAttribute('aria-valuetext', total + '개 중 ' + packed + '개 준비 완료');
    }
    textAt('progress-message', !total ? '준비물을 추가해 여행을 시작해 보세요.' : percent === 100 ? '준비 끝! 이제 여행을 즐길 차례예요.' : percent >= 70 ? '거의 다 왔어요. 마지막 준비물을 확인해요.' : percent > 0 ? '좋은 출발이에요. 차근차근 챙겨볼까요?' : '하나씩 챙기면, 어느새 출발 준비 끝.');
    const essentials = current.items.filter(item => item.essential && !item.checked);
    textAt('essential-count', essentials.length);
    const list = byId('essential-list');
    if (list) list.replaceChildren(...(essentials.length ? essentials.map(item => el('button', { type: 'button', className: 'essential-item', dataset: { action: 'focus-item', itemId: item.id }, 'aria-label': item.name + ' 준비물로 이동' }, [icon('check'), el('span', { text: item.name })])) : [el('p', { className: 'essential-empty', text: '중요한 준비물은 모두 챙겼어요!' })]));
  }

  function render() {
    const focus = focusKey();
    renderTrip();
    renderCategories();
    renderChecklist();
    renderProgress();
    updateSaveStatus();
    restoreFocus(focus);
  }

  function resetFilters() {
    selectedCategory = 'all'; selectedFilter = 'all'; searchTerm = '';
    const input = byId('search-input');
    if (input) input.value = '';
  }

  function openDialog(title, description) {
    if (activeDialog) activeDialog.close();
    const previousFocus = document.activeElement;
    const dialog = el('dialog', { className: 'modal', 'aria-labelledby': 'active-modal-title' });
    const form = el('form', { className: 'modal-form' });
    const heading = el('div', {}, [el('h2', { id: 'active-modal-title', text: title })]);
    if (description) heading.append(el('p', { text: description }));
    const close = el('button', { className: 'icon-button modal-close', type: 'button', 'aria-label': '닫기' }, icon('close'));
    close.addEventListener('click', () => dialog.close());
    const body = el('div', { className: 'modal-body' });
    const error = el('p', { className: 'form-error', role: 'alert', hidden: true });
    const actions = el('div', { className: 'modal-actions' });
    form.append(el('header', { className: 'modal-header' }, [heading, close]), body, error, actions);
    dialog.append(form);
    const host = byId('dialog-root') || document.body;
    host.append(dialog);
    activeDialog = dialog;
    document.body.classList.add('modal-open');
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (activeDialog === dialog) activeDialog = null;
      if (!activeDialog) {
        document.body.classList.remove('modal-open');
        if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
      }
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    form.addEventListener('submit', event => event.preventDefault());
    return {
      dialog, form, body, actions, error,
      show() { dialog.showModal(); },
      fail(message, field) { error.textContent = message; error.hidden = false; if (field) field.focus(); }
    };
  }

  function button(text, kind, onClick, type) {
    const node = el('button', { type: type || 'button', className: 'button button-' + (kind || 'secondary'), text });
    if (onClick) node.addEventListener('click', onClick);
    return node;
  }

  function field(labelText, input, hint) {
    if (!input.id) input.id = uid('field');
    const container = el('div', { className: 'form-field' }, [el('label', { for: input.id, text: labelText }), input]);
    if (hint) container.append(el('small', { className: 'form-hint', text: hint }));
    return container;
  }

  function openTripDialog(isNew) {
    if (isNew && state.trips.length >= MAX_TRIPS) return toast('여행은 최대 50개까지 저장할 수 있어요.');
    const existing = isNew ? null : trip();
    const modal = openDialog(isNew ? '새로운 여행을 꾸려볼까요?' : '내 여행에 맞게 준비해요', '여행에 맞는 준비물을 함께 챙겨드릴게요.');
    const name = el('input', { type: 'text', maxlength: 80, required: true, placeholder: '예: 오사카에서 보내는 주말', value: existing ? existing.name : '', autocomplete: 'off' });
    const destination = el('input', { type: 'text', maxlength: 80, placeholder: '예: 오사카, 제주, 부산', value: existing ? existing.destination : '', autocomplete: 'off' });
    const start = el('input', { type: 'date', min: '1900-01-01', max: '2200-12-31', value: existing ? existing.startDate : '' });
    const end = el('input', { type: 'date', min: existing && existing.startDate ? existing.startDate : '1900-01-01', max: '2200-12-31', value: existing ? existing.endDate : '' });
    start.addEventListener('change', () => { end.min = start.value || '1900-01-01'; });
    const region = el('select', {}, [el('option', { value: 'domestic', text: '국내여행' }), el('option', { value: 'overseas', text: '해외여행' })]);
    region.value = existing ? existing.region : 'domestic';
    const styleInputs = STYLES.map(style => {
      const input = el('input', { type: 'checkbox', value: style.id, checked: !!existing && existing.styles.includes(style.id) });
      return { input, node: el('label', { className: 'choice-label' }, [input, icon(style.icon), el('span', { text: style.name })]) };
    });
    const styles = el('fieldset', { className: 'form-field style-fieldset' }, [el('legend', { text: '여행 스타일' }), el('div', { className: 'choice-grid' }, styleInputs.map(s => s.node)), el('small', { className: 'form-hint', text: '필요한 스타일을 여러 개 선택할 수 있어요.' })]);
    modal.body.append(field('여행 이름', name), field('어디로 떠나세요? (선택)', destination), el('div', { className: 'field-row' }, [field('출발일 (선택)', start), field('돌아오는 날 (선택)', end)]), field('여행 지역', region), styles);
    if (existing) modal.body.append(el('p', { className: 'form-hint info-hint', text: '유형을 바꾸면 추천 준비물이 추가돼요. 기존 준비물과 체크한 내용은 그대로 유지돼요.' }));
    if (existing && state.trips.length > 1) modal.actions.append(button('여행 삭제', 'danger', () => { modal.dialog.close(); deleteTrip(); }));
    modal.actions.append(button('취소', 'secondary', () => modal.dialog.close()), button(isNew ? '여행 만들기' : '저장하기', 'primary', null, 'submit'));
    modal.form.addEventListener('submit', () => {
      if (activeDialog !== modal.dialog || !modal.dialog.open) return;
      if (!modal.form.reportValidity()) return;
      if (!name.value.trim()) return modal.fail('여행 이름을 입력해 주세요.', name);
      if (!validDate(start.value) || !validDate(end.value)) return modal.fail('날짜를 올바르게 입력해 주세요.', start);
      if (end.value && !start.value) return modal.fail('돌아오는 날짜를 정했다면 출발일도 골라주세요.', start);
      if (end.value && end.value < start.value) return modal.fail('돌아오는 날은 출발일 이후로 골라주세요.', end);
      const details = { name: name.value.trim(), destination: destination.value.trim(), startDate: start.value, endDate: end.value, region: region.value, styles: styleInputs.filter(s => s.input.checked).map(s => s.input.value) };
      if (isNew) {
        const next = createTrip(details);
        state.trips.push(next);
        state.currentTripId = next.id;
        resetFilters();
      } else {
        Object.assign(existing, details);
        addRecommendations(existing, false);
      }
      save(); modal.dialog.close(); render();
      toast(isNew ? '새 여행의 준비물 목록을 만들었어요.' : '여행 정보를 저장했어요.');
    });
    modal.show(); name.focus();
  }

  function openAddItem() {
    if (trip().items.length >= MAX_ITEMS) return toast('한 여행에 준비물은 최대 300개까지 넣을 수 있어요.');
    const modal = openDialog('잊지 말고, 이것도 챙겨요', '나에게 필요한 준비물을 직접 추가해 보세요.');
    const name = el('input', { type: 'text', maxlength: 80, required: true, placeholder: '예: 카메라 배터리', autocomplete: 'off' });
    const category = el('select', {}, CATEGORIES.map(c => el('option', { value: c.id, text: c.name })));
    category.value = selectedCategory === 'all' ? 'essentials' : selectedCategory;
    const quantity = el('input', { type: 'number', min: 1, max: 99, step: 1, required: true, value: 1, inputmode: 'numeric' });
    const essential = el('input', { type: 'checkbox' });
    modal.body.append(field('준비물 이름', name), el('div', { className: 'field-row' }, [field('카테고리', category), field('수량', quantity)]), el('label', { className: 'checkbox-label' }, [essential, el('span', { text: '꼭 챙길 준비물로 표시' })]));
    modal.actions.append(button('취소', 'secondary', () => modal.dialog.close()), button('준비물 추가', 'primary', null, 'submit'));
    modal.form.addEventListener('submit', () => {
      if (activeDialog !== modal.dialog || !modal.dialog.open) return;
      if (!modal.form.reportValidity()) return;
      const itemName = name.value.trim();
      if (!itemName) return modal.fail('준비물 이름을 입력해 주세요.', name);
      if (trip().items.some(item => normalizeName(item.name) === normalizeName(itemName))) return modal.fail('이미 있는 준비물이에요. 목록에서 수량을 바꿀 수 있어요.', name);
      const count = Number(quantity.value);
      if (!Number.isInteger(count) || count < 1 || count > 99) return modal.fail('수량은 1개부터 99개까지 입력해 주세요.', quantity);
      const item = { id: uid('custom'), name: itemName, category: category.value, quantity: count, checked: false, essential: essential.checked, custom: true };
      trip().items.push(item);
      resetFilters(); save(); modal.dialog.close(); render();
      toast('준비물에 ' + item.name + '을(를) 추가했어요.');
    });
    modal.show(); name.focus();
  }

  function confirmDialog(title, description, confirmText, onConfirm, danger) {
    const modal = openDialog(title, description);
    const cancel = button('취소', 'secondary', () => modal.dialog.close());
    modal.actions.append(cancel, button(confirmText, danger ? 'danger' : 'primary', () => {
      if (activeDialog !== modal.dialog || !modal.dialog.open) return;
      modal.dialog.close(); onConfirm();
    }));
    modal.show(); cancel.focus();
  }

  function removeItem(id) {
    const current = trip();
    const index = current.items.findIndex(item => item.id === id);
    if (index < 0) return;
    const [item] = current.items.splice(index, 1);
    if (!item.custom && !current.deletedPresetIds.includes(item.id)) current.deletedPresetIds.push(item.id);
    save(); render();
    const neighbor = current.items[Math.min(index, current.items.length - 1)];
    if (neighbor) restoreFocus('check:' + neighbor.id);
    toast(item.name + '을(를) 목록에서 뺐어요.', '되돌리기', () => {
      const target = state.trips.find(t => t.id === current.id);
      if (!target || target.items.some(i => i.id === item.id)) return;
      if (target.items.length >= MAX_ITEMS) return toast('준비물이 300개라서 복원할 수 없어요.');
      target.items.splice(Math.min(index, target.items.length), 0, item);
      target.deletedPresetIds = target.deletedPresetIds.filter(presetId => presetId !== item.id);
      save(); render(); toast('준비물을 다시 넣었어요.');
    });
  }

  function resetChecks() {
    const current = trip();
    if (!current.items.some(item => item.checked)) return toast('아직 체크한 준비물이 없어요.');
    confirmDialog('체크를 다시 시작할까요?', '챙김 표시만 모두 해제해요. 준비물 목록과 수량은 그대로 유지돼요.', '체크 해제', () => {
      current.items.forEach(item => { item.checked = false; });
      save(); render(); toast('체크를 모두 해제했어요.');
    });
  }

  function deleteTrip() {
    if (state.trips.length <= 1) return toast('마지막 여행은 삭제할 수 없어요. 새 여행을 먼저 만들어 주세요.');
    const current = trip();
    confirmDialog('이 여행을 삭제할까요?', '“' + current.name + '”의 준비물과 메모가 삭제돼요. 필요하다면 먼저 백업해 주세요.', '여행 삭제', () => {
      state.trips = state.trips.filter(t => t.id !== current.id);
      state.currentTripId = state.trips[0].id;
      resetFilters(); save(); render(); toast('여행을 삭제했어요.');
    }, true);
  }

  function downloadBackup() {
    const data = { app: 'jimkkurim', version: 1, exportedAt: new Date().toISOString(), data: state };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = el('a', { href: url, download: 'jimkkurim-backup-' + localToday() + '.json', hidden: true });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('전체 여행을 백업 파일로 저장했어요.');
  }

  async function importBackup(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast('10MB 이하의 짐꾸림 백업 파일을 선택해 주세요.');
    try {
      const imported = validateBackup(JSON.parse(await file.text()));
      if (state.trips.length + imported.trips.length > MAX_TRIPS) return toast('가져온 여행까지 합쳐 최대 50개를 저장할 수 있어요.');
      confirmDialog('여행 ' + imported.trips.length + '개를 가져올까요?', '현재 여행은 그대로 유지하고, 백업의 여행을 새 여행으로 추가해요.', '가져오기', () => {
        const additions = imported.trips.map(t => ({ ...t, id: uid('trip'), name: (t.name.slice(0, 72) + ' (가져옴)').slice(0, 80) }));
        state.trips.push(...additions); state.currentTripId = additions[0].id;
        resetFilters(); save(); render(); toast('백업에서 여행을 가져왔어요.');
      });
    } catch (error) { toast(error instanceof SyntaxError ? '파일을 읽을 수 없어요. 올바른 JSON 백업인지 확인해 주세요.' : error.message || '백업 파일을 가져오지 못했어요.'); }
  }

  async function copyList() {
    const content = buildText(trip());
    let copied = false;
    try {
      if (global.navigator.clipboard && global.isSecureContext) { await global.navigator.clipboard.writeText(content); copied = true; }
    } catch (_) { /* The selectable text fallback below also works without clipboard permission. */ }
    if (!copied) {
      const temporary = el('textarea', { className: 'copy-buffer', 'aria-hidden': 'true', tabindex: -1 });
      temporary.value = content;
      temporary.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.append(temporary); temporary.select();
      try { copied = document.execCommand('copy'); } catch (_) { copied = false; }
      temporary.remove();
    }
    if (copied) return toast('준비물 목록을 복사했어요.');
    const modal = openDialog('준비물 목록 복사', '아래 내용을 선택한 뒤 복사해 주세요.');
    const text = el('textarea', { className: 'copy-text', rows: 12, readOnly: true, 'aria-label': '복사할 준비물 목록' });
    text.value = content;
    modal.body.append(text);
    modal.actions.append(button('닫기', 'secondary', () => modal.dialog.close()), button('목록 전체 선택', 'primary', () => { text.focus(); text.select(); }));
    modal.show(); text.focus(); text.select();
  }

  function showHelp() {
    const modal = openDialog('짐은 가볍게, 준비는 빠짐없이', '짐꾸림은 나만의 여행 준비물 체크리스트예요.');
    const tips = [
      ['여행에 맞게 시작해요', '여행 설정에서 국내·해외와 여행 스타일을 골라주세요. 휴양·출장·캠핑을 여러 개 선택할 수 있어요.'],
      ['하나씩 챙겨요', '준비물을 누르면 체크돼요. 수량을 조절하고, 필요한 준비물은 직접 추가할 수 있어요.'],
      ['필요한 것만 남겨요', '안 챙겨도 되는 물건은 삭제할 수 있어요. 추천 준비물 버튼을 누르면 빠진 추천 항목을 다시 넣어드려요.'],
      ['다음에도 이어서 준비해요', '여행과 체크 내용은 현재 브라우저에 저장돼요. 다른 기기와 자동으로 동기화되지는 않아요.'],
      ['소중한 목록은 백업해요', '브라우저 데이터를 지우면 저장된 여행도 사라질 수 있어요. 백업 파일을 저장해 두면 다른 브라우저에서도 가져올 수 있어요.']
    ];
    modal.body.append(el('div', { className: 'help-content' }, tips.map(([title, description]) => el('section', {}, [el('h3', { text: title }), el('p', { text: description })]))));
    modal.actions.append(button('알겠어요', 'primary', () => modal.dialog.close()));
    modal.show();
  }

  function handleAction(action, node) {
    const current = trip();
    const item = node.dataset.itemId ? current.items.find(i => i.id === node.dataset.itemId) : null;
    switch (action) {
      case 'new-trip': return openTripDialog(true);
      case 'edit-trip': return openTripDialog(false);
      case 'add-item': return openAddItem();
      case 'recommend': {
        const added = addRecommendations(current, true); save(); render();
        return toast(added ? '여행에 맞는 준비물 ' + added + '개를 추가했어요.' : '현재 여행에 맞는 준비물이 모두 들어 있어요.');
      }
      case 'reset': return resetChecks();
      case 'delete-trip': return deleteTrip();
      case 'delete-item': return item && removeItem(item.id);
      case 'increase': case 'decrease':
        if (item) { item.quantity = Math.min(99, Math.max(1, item.quantity + (action === 'increase' ? 1 : -1))); save(); render(); }
        return;
      case 'focus-item':
        if (item) { resetFilters(); selectedCategory = item.category; render(); const target = Array.from(document.querySelectorAll('[data-focus]')).find(n => n.dataset.focus === 'check:' + item.id); if (target) { target.focus({ preventScroll: true }); target.closest('.checklist-item').scrollIntoView({ behavior: global.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); } }
        return;
      case 'clear-search': searchTerm = ''; if (byId('search-input')) byId('search-input').value = ''; renderChecklist(); return;
      case 'export': return downloadBackup();
      case 'import': if (byId('import-file')) byId('import-file').click(); return;
      case 'copy': return copyList();
      case 'print': return global.print();
      case 'help': return showHelp();
    }
  }

  function bindEvents() {
    document.addEventListener('click', event => {
      const actionNode = event.target.closest('[data-action]');
      if (actionNode) { handleAction(actionNode.dataset.action, actionNode); return; }
      const category = event.target.closest('[data-category]');
      if (category) { selectedCategory = category.dataset.category; const key = category.dataset.focus; renderCategories(); renderChecklist(); restoreFocus(key); return; }
      const filter = event.target.closest('[data-filter]');
      if (filter) { selectedFilter = filter.dataset.filter; renderChecklist(); }
    });
    document.addEventListener('change', event => {
      const input = event.target;
      if (input.matches('input[type="checkbox"][data-item-id]')) {
        const current = trip();
        const item = current.items.find(i => i.id === input.dataset.itemId);
        if (!item) return;
        const currentRows = Array.from(document.querySelectorAll('.item-checkbox'));
        const index = currentRows.indexOf(input);
        item.checked = input.checked;
        const key = input.dataset.focus;
        save(); renderCategories(); renderChecklist(); renderProgress(); restoreFocus(key);
        if (document.activeElement === document.body) {
          const remainingRows = Array.from(document.querySelectorAll('.item-checkbox'));
          const next = remainingRows[Math.min(index, remainingRows.length - 1)];
          if (next) next.focus({ preventScroll: true });
          else if (byId('filter-' + selectedFilter)) byId('filter-' + selectedFilter).focus({ preventScroll: true });
        }
        if (item.checked && current.items.length && current.items.every(i => i.checked)) toast('준비 끝! 설레는 여행을 즐겨보세요.');
      }
    });
    const select = byId('trip-select');
    if (select) select.addEventListener('change', () => {
      if (!state.trips.some(t => t.id === select.value)) return;
      state.currentTripId = select.value; resetFilters(); save(); render();
    });
    const search = byId('search-input');
    if (search) search.addEventListener('input', () => { searchTerm = search.value; renderChecklist(); });
    const note = byId('trip-note');
    if (note) note.addEventListener('input', () => { trip().note = note.value.slice(0, 2000); save(); });
    const file = byId('import-file');
    if (file) file.addEventListener('change', () => { const selected = file.files && file.files[0]; file.value = ''; importBackup(selected); });
    global.addEventListener('storage', event => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const incoming = validateState(JSON.parse(event.newValue));
        if (incoming.updatedAt > state.updatedAt) {
          const interruptedDialog = activeDialog;
          if (interruptedDialog) {
            activeDialog = null;
            interruptedDialog.close();
          }
          state = incoming; resetFilters(); render();
          toast(interruptedDialog
            ? '다른 창에서 여행이 바뀌어 최신 내용을 불러왔어요. 작성 중이던 내용은 다시 입력해 주세요.'
            : '다른 창에서 바꾼 내용을 불러왔어요.');
        }
      } catch (_) { /* Do not replace a working list with invalid data from another tab. */ }
    });
    global.addEventListener('beforeprint', () => {
      if (printSnapshot) return;
      printSnapshot = { selectedCategory, selectedFilter, searchTerm };
      selectedCategory = 'all'; selectedFilter = 'all'; searchTerm = '';
      renderChecklist();
    });
    global.addEventListener('afterprint', () => {
      if (!printSnapshot) return;
      ({ selectedCategory, selectedFilter, searchTerm } = printSnapshot);
      printSnapshot = null;
      renderChecklist();
    });
  }

  function initialize() {
    load(); bindEvents(); render();
    if (startupNotice) toast(startupNotice);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})(typeof globalThis !== 'undefined' ? globalThis : window);
