// Runs a page change inside a View Transition, so the clicked card can grow into the detail banner.
// It does not depend on the router: we wait until the new page has actually rendered
// (an element with data-vt-ready) before the browser takes the "after" snapshot.
// IMPORTANT: no requestAnimationFrame here. While the browser waits for the update callback it
// pauses rendering, so rAF never fires and the transition would time out (page looks frozen).
function waitFor(selector, maxMs) {
  return new Promise((resolve) => {
    if (document.querySelector(selector)) return resolve();
    const done = () => { obs.disconnect(); clearTimeout(timer); resolve(); };
    const obs = new MutationObserver(() => { if (document.querySelector(selector)) done(); });
    obs.observe(document.body, { childList: true, subtree: true });
    const timer = setTimeout(done, maxMs);
  });
}

export function goWithTransition(navigate, to, options, names = []) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduce) {
    navigate(to, options);
    return;
  }
  // names = [[element, 'view-transition-name'], ...] set only for the clicked card
  names.forEach(([el, name]) => { if (el) el.style.viewTransitionName = name; });
  const vt = document.startViewTransition(async () => {
    navigate(to, options);
    await waitFor('[data-vt-ready]', 1500);
    await new Promise((r) => setTimeout(r, 30));
  });
  vt.finished.finally(() => names.forEach(([el]) => { if (el) el.style.viewTransitionName = ''; }));
}
