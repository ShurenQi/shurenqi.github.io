(() => {
  'use strict';
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panels = [...document.querySelectorAll('[role="tabpanel"]')];
  const live = document.getElementById('research-status');
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const newsItems = [...document.querySelectorAll('#news-list > .news-item')];
  const newsMore = document.getElementById('news-more');
  const newsLess = document.getElementById('news-less');
  const newsStatus = document.getElementById('news-status');
  let visibleNews = Math.min(3, newsItems.length);
  function renderNews(announce = false) {
    newsItems.forEach((item, index) => { item.hidden = index >= visibleNews; });
    newsMore.hidden = visibleNews >= newsItems.length;
    newsLess.hidden = visibleNews <= 3;
    newsMore.setAttribute('aria-expanded', String(visibleNews > 3));
    if (announce) newsStatus.textContent = `${visibleNews} of ${newsItems.length} news items shown.`;
  }
  newsMore.addEventListener('click', () => {
    visibleNews = Math.min(newsItems.length, visibleNews + 5);
    renderNews(true);
    if (newsMore.hidden) newsLess.focus({preventScroll:true});
  });
  newsLess.addEventListener('click', () => {
    visibleNews = Math.min(3, newsItems.length);
    renderNews(true);
    if (newsLess.hidden) newsMore.focus({preventScroll:true});
    const controls = document.querySelector('.news-controls');
    if (controls.getBoundingClientRect().top < 0) controls.scrollIntoView({block:'nearest',behavior:media.matches?'auto':'smooth'});
  });
  renderNews();
  const map = document.querySelector('.research-map');
  const scroller = document.querySelector('.map-scroll');
  const viewButtons = [...document.querySelectorAll('[data-map-view]')];
  const known = new Set(tabs.map(tab => tab.dataset.group));
  let selectedView = 'history';
  let hoverPreview = false;
  let focusPreview = false;
  function renderView() {
    const view = hoverPreview || focusPreview ? 'contributions' : selectedView;
    map.dataset.view = view;
    viewButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mapView === view)));
  }
  function selectView(view) {
    selectedView = view;
    hoverPreview = false;
    focusPreview = false;
    renderView();
  }
  function revealTab(tab, animate = true) {
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth) return;
    const item = tab.getBoundingClientRect();
    const viewport = scroller.getBoundingClientRect();
    if (item.left >= viewport.left && item.right <= viewport.right) return;
    scroller.scrollTo({
      left: scroller.scrollLeft + item.left - viewport.left - (viewport.width - item.width) / 2,
      behavior: animate && !media.matches ? 'smooth' : 'auto'
    });
  }
  function fitTimeline() {
    const style = getComputedStyle(scroller);
    const available = scroller.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (available <= 0) return;
    const minimum = window.matchMedia('(max-width: 700px)').matches ? 960 : 0;
    map.style.width = `${Math.max(minimum, Math.floor(available / 6) * 6)}px`;
  }
  function selectGroup(id, { updateHistory = true, replaceHistory = false, animate = true } = {}) {
    if (!known.has(id)) id = 'foundational';
    tabs.forEach(tab => {
      const active = tab.dataset.group === id;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach(panel => {
      const active = panel.id === `panel-${id}`;
      panel.hidden = !active;
      panel.classList.remove('is-entering');
      if (active && animate && !media.matches) {
        void panel.offsetWidth;
        panel.classList.add('is-entering');
      }
    });
    const selected = document.getElementById(`panel-${id}`);
    const count = selected.querySelectorAll('.paper').length;
    const activeTab = tabs.find(tab => tab.dataset.group === id);
    live.textContent = `${activeTab.dataset.label}: ${count} papers shown.`;
    if (updateHistory && window.location.hash !== `#${id}`) {
      window.history[replaceHistory ? 'replaceState' : 'pushState']({group:id}, '', `#${id}`);
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      selectGroup(tab.dataset.group);
      selectView('contributions');
      revealTab(tab);
    });
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      selectGroup(tabs[next].dataset.group, {replaceHistory:true});
      selectView('contributions');
      tabs[next].focus({preventScroll:true});
      revealTab(tabs[next]);
    });
  });
  function readLocation() {
    const id = window.location.hash.slice(1);
    if (known.has(id) || !id) {
      selectGroup(id, {updateHistory:false,animate:false});
      if (known.has(id)) {
        revealTab(tabs.find(tab => tab.dataset.group === id), false);
      }
    }
  }
  window.addEventListener('popstate', readLocation);
  window.addEventListener('hashchange', readLocation);
  viewButtons.forEach(button => button.addEventListener('click', () => selectView(button.dataset.mapView)));
  map.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || hoverPreview) return;
    if (event.movementX === 0 && event.movementY === 0) return;
    hoverPreview = true;
    renderView();
  });
  map.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    hoverPreview = false;
    renderView();
  });
  map.addEventListener('focusin', event => {
    if (!event.target.closest('.research-tab') || !event.target.matches(':focus-visible')) return;
    focusPreview = true;
    renderView();
  });
  map.addEventListener('focusout', event => {
    if (map.contains(event.relatedTarget)) return;
    focusPreview = false;
    renderView();
  });
  fitTimeline();
  new ResizeObserver(fitTimeline).observe(scroller);
  readLocation();
  renderView();
})();
