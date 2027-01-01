'use strict';
// ---------------------------------------------------------------------------
// Upright phones: the world is on top, the side panel is a strip below it (the
// layout itself is at the end of style.css, under the same media query). The
// small map gets a tab of its own there, and tapping the open tab folds the panel away.
// ---------------------------------------------------------------------------
(function () {
  const U = G.ui, $ = s => document.querySelector(s);
  const up = window.matchMedia('(max-width: 700px) and (orientation: portrait)');
  const bagless = () => up.matches && (U.tab === 'map' || !U.tab);
  const NEEDS_BAG = ['bank', 'shop', 'market'];   // windows you use together with the bag
  let back = null;   // the tab to return to when such a window closes

  const showTab = U.showTab;
  U.showTab = name => { showTab(name); $('#side').dataset.open = name; back = null; };

  const openModal = U.openModal, closeModal = U.closeModal;
  U.openModal = (title, obj) => {
    openModal(title, obj);
    if (NEEDS_BAG.includes(U.mode) && bagless()) { const was = U.tab; U.showTab('inv'); back = was; }
  };
  U.closeModal = () => { closeModal(); if (back !== null && up.matches) U.showTab(back); };

  const init = U.init;
  U.init = () => {
    init();
    $('#tabs').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (b && up.matches && b.dataset.tab === U.tab) { e.stopPropagation(); U.showTab(''); }
    }, true);
    // windows end where the side panel begins, whatever its height
    new ResizeObserver(() => document.documentElement.style.setProperty('--side-h', $('#side').offsetHeight + 'px')).observe($('#side'));
    const turned = () => { if (up.matches) { if (U.tab === 'inv' && !NEEDS_BAG.includes(U.mode)) U.showTab('map'); } else if (U.tab === 'map' || !U.tab) U.showTab('inv'); };
    turned(); up.addEventListener('change', turned);
  };
})();
