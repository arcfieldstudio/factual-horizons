/* Arcfield Cross-Domain Command Palette (Ctrl+K / Cmd+K / /) — Zero Dependencies */
(function () {
  'use strict';

  var currentScript = document.currentScript;
  var customIndex = currentScript && currentScript.getAttribute('data-search-index');
  var indexUrl = customIndex || 'data/search-index.json';
  if (!customIndex && currentScript && currentScript.src) {
    try {
      indexUrl = new URL('data/search-index.json', currentScript.src).href;
    } catch (e) {
      indexUrl = 'data/search-index.json';
    }
  }

  var isEn = document.documentElement.lang === 'en';
  var COPY = isEn
    ? {
        placeholder: 'Search tools, 3D projects, games, wallpapers, essays…',
        empty: 'No matching entries found.',
        hint: '↑↓ Navigate · ↵ Open · Esc Close',
        title: 'Arcfield Ecosystem Search',
        cats: {
          tools: 'Web Tools (Normwerk)',
          architecture: 'Architecture & 3D',
          games: 'Games & Mini-Apps',
          assets: 'Wallpapers & Icons',
          journal: 'Factual Horizons'
        }
      }
    : {
        placeholder: 'Suche nach Tools, 3D-Projekten, Spielen, Wallpapers, Essays …',
        empty: 'Keine passenden Einträge gefunden.',
        hint: '↑↓ Navigieren · ↵ Öffnen · Esc Schließen',
        title: 'Arcfield-Gesamtsuche',
        cats: {
          tools: 'Web-Tools (Normwerk)',
          architecture: 'Architektur & 3D',
          games: 'Spiele & Mini-Apps',
          assets: 'Wallpapers & Icons',
          journal: 'Factual Horizons'
        }
      };

  var items = null;
  var loading = false;
  var overlay = null;
  var input = null;
  var listEl = null;
  var activeIndex = 0;
  var filtered = [];
  var lastFocus = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalize(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss');
  }

  function scoreItem(item, query) {
    if (!query) return 1;
    var q = normalize(query.trim());
    if (!q) return 1;
    var tokens = q.split(/\s+/);
    var title = normalize((isEn ? item.title_en : item.title_de) + ' ' + item.title_de + ' ' + item.title_en);
    var desc = normalize((isEn ? item.desc_en : item.desc_de) || '');
    var kw = normalize((item.keywords || []).join(' '));
    var badge = normalize(item.badge || '');
    var domain = normalize(item.domain || '');
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (!t) continue;
      if (title.indexOf(t) === 0) total += 14;
      else if (title.indexOf(t) !== -1) total += 9;
      else if (kw.indexOf(t) !== -1) total += 6;
      else if (desc.indexOf(t) !== -1) total += 4;
      else if (badge.indexOf(t) !== -1 || domain.indexOf(t) !== -1) total += 3;
      else return 0;
    }
    return total;
  }

  function buildModal() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'cmd-overlay';
    overlay.id = 'arcfield-cmd-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', COPY.title);
    overlay.hidden = true;

    overlay.innerHTML =
      '<div class="cmd-dialog">' +
      '  <div class="cmd-input-row">' +
      '    <svg class="cmd-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>' +
      '    <input class="cmd-input" id="arcfield-cmd-input" type="search" autocomplete="off" spellcheck="false" placeholder="' + esc(COPY.placeholder) + '">' +
      '    <button class="cmd-esc" type="button" data-cmd-close aria-label="Close">ESC</button>' +
      '  </div>' +
      '  <div class="cmd-results" id="arcfield-cmd-results" role="listbox"></div>' +
      '  <div class="cmd-footer">' +
      '    <span>' + esc(COPY.hint) + '</span>' +
      '    <span class="mono">arcfield.studio</span>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(overlay);
    input = overlay.querySelector('#arcfield-cmd-input');
    listEl = overlay.querySelector('#arcfield-cmd-results');

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('[data-cmd-close]')) {
        closeModal();
      }
    });

    input.addEventListener('input', function () {
      activeIndex = 0;
      renderResults(input.value);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filtered.length) {
          activeIndex = (activeIndex + 1) % filtered.length;
          updateActive();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filtered.length) {
          activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
          updateActive();
        }
      } else if (e.key === 'Enter') {
        if (filtered[activeIndex]) {
          e.preventDefault();
          var targetUrl = isEn ? (filtered[activeIndex].url_en || filtered[activeIndex].url_de) : filtered[activeIndex].url_de;
          window.location.href = targetUrl;
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    });
  }

  function updateActive() {
    if (!listEl) return;
    var rows = listEl.querySelectorAll('.cmd-item');
    for (var i = 0; i < rows.length; i++) {
      var isAct = i === activeIndex;
      rows[i].classList.toggle('is-active', isAct);
      rows[i].setAttribute('aria-selected', String(isAct));
      if (isAct && rows[i].scrollIntoView) {
        rows[i].scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function renderResults(query) {
    if (!listEl) return;
    if (!items) {
      listEl.innerHTML = '<p class="cmd-empty">' + (isEn ? 'Loading index…' : 'Lade Index …') + '</p>';
      return;
    }

    var scored = [];
    for (var i = 0; i < items.length; i++) {
      var s = scoreItem(items[i], query);
      if (s > 0) scored.push({ item: items[i], score: s });
    }
    if (query && query.trim()) {
      scored.sort(function (a, b) { return b.score - a.score; });
    }
    filtered = scored.map(function (entry) { return entry.item; });

    if (!filtered.length) {
      listEl.innerHTML = '<p class="cmd-empty">' + esc(COPY.empty) + '</p>';
      return;
    }

    var html = [];
    var currentCat = '';
    var showGroups = !(query && query.trim());

    for (var j = 0; j < filtered.length; j++) {
      var it = filtered[j];
      if (showGroups && it.category !== currentCat) {
        currentCat = it.category;
        html.push('<div class="cmd-group">' + esc(COPY.cats[currentCat] || currentCat) + '</div>');
      }
      var title = isEn ? (it.title_en || it.title_de) : it.title_de;
      var desc = isEn ? (it.desc_en || it.desc_de) : it.desc_de;
      var url = isEn ? (it.url_en || it.url_de) : it.url_de;
      var actCls = j === activeIndex ? ' is-active' : '';
      html.push(
        '<a class="cmd-item' + actCls + '" role="option" aria-selected="' + (j === activeIndex) + '" href="' + esc(url) + '" data-idx="' + j + '">' +
        '  <div class="cmd-item-main">' +
        '    <div class="cmd-item-title">' + esc(title) + '</div>' +
        '    <div class="cmd-item-desc">' + esc(desc) + '</div>' +
        '  </div>' +
        '  <div class="cmd-item-meta">' +
        '    <span class="cmd-badge">' + esc(it.badge || '') + '</span>' +
        '    <span class="cmd-domain">' + esc(it.domain || '') + '</span>' +
        '  </div>' +
        '</a>'
      );
    }

    listEl.innerHTML = html.join('');
    var rowNodes = listEl.querySelectorAll('.cmd-item');
    for (var k = 0; k < rowNodes.length; k++) {
      rowNodes[k].addEventListener('mouseenter', function () {
        activeIndex = Number(this.getAttribute('data-idx')) || 0;
        updateActive();
      });
    }
  }

  function ensureIndex() {
    if (items || loading) return;
    loading = true;
    fetch(indexUrl, { cache: 'default' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        items = Array.isArray(data && data.items) ? data.items : [];
        loading = false;
        if (overlay && !overlay.hidden) renderResults(input ? input.value : '');
      })
      .catch(function () {
        items = [];
        loading = false;
        if (overlay && !overlay.hidden) renderResults(input ? input.value : '');
      });
  }

  function openModal() {
    buildModal();
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add('cmd-open');
    ensureIndex();
    activeIndex = 0;
    renderResults(input.value);
    window.setTimeout(function () {
      if (input) {
        input.focus();
        input.select();
      }
    }, 10);
  }

  function closeModal() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove('cmd-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('keydown', function (e) {
    var tag = document.activeElement && document.activeElement.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay && !overlay.hidden) closeModal();
      else openModal();
      return;
    }
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openModal();
      return;
    }
    if (e.key === 'Escape' && overlay && !overlay.hidden) {
      e.preventDefault();
      closeModal();
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    var triggers = document.querySelectorAll('[data-search-open]');
    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function (e) {
        e.preventDefault();
        openModal();
      });
    }
  });

  window.ArcfieldSearch = { open: openModal, close: closeModal };
})();
