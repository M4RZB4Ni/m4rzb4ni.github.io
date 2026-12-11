const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const chart = document.querySelector('.chart');
const controls = document.querySelector('.control');
const note = document.querySelector('#measurement-note');
const readout = document.querySelector('#frame-value');
const badge = document.querySelector('#frame-phase');
const fill = document.querySelector('.active-fill');
const activeTrack = document.querySelector('.active-track');
const measurements = {
  before: {value: 678.63, label: 'Before'},
  after: {value: 88.13, label: 'After'}
};
const buttons = [...controls.querySelectorAll('button[data-phase]')];
let shownValue = measurements.after.value;
let targetValue = shownValue;
let counterFrame = 0;
const paintValue = (value) => {
  shownValue = value;
  const number = value.toFixed(2);
  if (readout.textContent !== number) readout.textContent = number;
};
paintValue(shownValue);

buttons.forEach((button) => button.addEventListener('click', () => {
  const phase = button.dataset.phase;
  const target = measurements[phase];
  if (chart.dataset.active === phase) return;
  chart.dataset.active = phase;
  activeTrack.dataset.phase = phase;
  badge.textContent = target.label;
  targetValue = target.value;
  fill.style.setProperty('--fill-percent', (targetValue / 7).toFixed(3) + '%');
  buttons.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === button)));
  note.textContent = target.label + ' the fix: the slowest frame measured ' + target.value.toFixed(2) + ' ms.';
  cancelAnimationFrame(counterFrame);
  if (reducedMotion.matches) {
    paintValue(targetValue);
    return;
  }
  const initial = shownValue;
  let start = performance.now();
  const animate = (now) => {
    const t = Math.max(0, Math.min(1, (now - start) / 620));
    const eased = t * t * (3 - 2 * t);
    paintValue(t === 1 ? targetValue : initial + (targetValue - initial) * eased);
    if (t < 1) counterFrame = requestAnimationFrame(animate);
  };
  counterFrame = requestAnimationFrame(animate);
}));
controls.hidden = false;

const graphics = [...document.querySelectorAll('[data-drift]')];
let scrollFrame = 0;
const updateDrift = () => {
  scrollFrame = 0;
  if (reducedMotion.matches) return;
  graphics.forEach((graphic) => {
    const box = graphic.parentElement.getBoundingClientRect();
    const relative = (innerHeight / 2 - (box.top + box.height / 2)) / innerHeight;
    const distance = Math.max(-13, Math.min(13, relative * 25));
    graphic.style.setProperty('--drift', distance.toFixed(1) + 'px');
  });
};
const scheduleDrift = () => {
  if (!scrollFrame && !reducedMotion.matches) scrollFrame = requestAnimationFrame(updateDrift);
};
const applyMotionPreference = () => {
  if (reducedMotion.matches) {
    cancelAnimationFrame(counterFrame);
    paintValue(targetValue);
    graphics.forEach((graphic) => graphic.style.removeProperty('--drift'));
  } else {
    scheduleDrift();
  }
};
window.addEventListener('scroll', scheduleDrift, {passive:true});
window.addEventListener('resize', scheduleDrift);
reducedMotion.addEventListener('change', applyMotionPreference);
scheduleDrift();

if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in-view');
      observer.unobserve(entry.target);
    });
  }, {threshold:0.22});
  document.querySelectorAll('.section-top').forEach((heading) => sectionObserver.observe(heading));
}
