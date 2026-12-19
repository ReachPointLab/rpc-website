/* Reach Point Capital — the valuation model on the research page.
   The table, chart and valuation reveal themselves in sequence on one shared clock, then loop. A button stops the loop and
   shows the finished model. With "reduce motion" on the model starts finished, and without JavaScript the page shows it
   finished too. */
(() => {
  'use strict';
  const model = document.querySelector('.dcf');
  const button = document.querySelector('[data-model-motion]');
  if (!model || !button || typeof model.animate !== 'function') return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cycleMs = 12000;
  const revealSpeed = 0.6;
  let running = false;

  const setState = (isRunning) => {
    running = isRunning;
    const label = isRunning ? 'Show completed model' : 'Replay valuation model';
    button.classList.toggle('is-paused', !isRunning);
    button.setAttribute('aria-label', label);
    button.title = label;
  };

  // One element, one reveal: hidden until `at` seconds into the cycle, visible by `at + duration`, gone again at the very end.
  const reveal = (el, at, duration, initial, final) => {
    const endOfDelay = (at * 1000 * revealSpeed) / cycleMs;
    const endOfReveal = ((at + duration) * 1000 * revealSpeed) / cycleMs;
    el.animate([
      { ...initial, offset: 0 },
      { ...initial, offset: endOfDelay, easing: 'cubic-bezier(.35,0,.25,1)' },
      { ...final, offset: endOfReveal },
      { ...final, offset: 0.93 },
      { ...final, opacity: 0, offset: 1 },
    ], { duration: cycleMs, iterations: Infinity });
  };

  const play = () => {
    setState(true);
    model.querySelectorAll('[data-at]').forEach((el) => reveal(
      el, Number(el.dataset.at), 0.95,
      { opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'translateY(0)' },
    ));
    model.querySelectorAll('[data-plot]').forEach((el, i) => reveal(
      el, 1.1 + i * 3, 3.2,
      { opacity: 0, clipPath: 'inset(-10% 101% -10% -5%)' }, { opacity: 1, clipPath: 'inset(-10% -5% -10% -5%)' },
    ));
    const grid = model.querySelector('.grid-lines');
    if (grid) reveal(grid, 0.05, 1.4, { opacity: 0.2 }, { opacity: 1 });
  };

  const complete = () => {
    model.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    setState(false);
  };

  button.addEventListener('click', () => (running ? complete() : play()));
  reduced.addEventListener('change', (e) => { if (e.matches) complete(); });
  if (reduced.matches) complete(); else play();
})();
