// No task text in the page title, storage or requests. A suspended tab catches up on return.
(() => {
  const panel = document.querySelector('#puppy-timer .timer-panel');
  if (!panel) return;
  const clock = panel.querySelector('[role="timer"]');
  const arc = panel.querySelector('.remaining');
  const status = panel.querySelector('[role="status"]');
  const durations = panel.querySelector('fieldset');
  const presets = durations.querySelectorAll('button');
  const custom = durations.querySelector('input');
  const error = panel.querySelector('#duration-error');
  const start = panel.querySelector('.primary');
  const pup = panel.querySelector('.layer-1');
  const resting = pup.getAttribute('src');
  const title = document.title;
  let phase = 'ready';
  let duration = 25 * 60000;
  let remaining = duration;
  let deadline, tick;

  function draw() {
    const seconds = Math.ceil(remaining / 1000);
    const text = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' +
      String(seconds % 60).padStart(2, '0');
    if (clock.textContent !== text) {
      clock.textContent = text;
      arc.style.strokeDashoffset = String(100 * (1 - remaining / duration));
    }
    const nextTitle = phase === 'ready' ? title :
      (phase === 'done' ? 'Time’s up' : text + (phase === 'paused' ? ' paused' : '')) + ' · Pupwell';
    if (document.title !== nextTitle) document.title = nextTitle;
  }

  function setPhase(next) {
    phase = next;
    clearInterval(tick);
    durations.disabled = next === 'running' || next === 'paused';
    status.textContent = {ready: 'Ready when you are', running: 'Focusing together',
      paused: 'Taking a pause', done: 'Time’s up! Nice work showing up.'}[next];
    start.textContent = {ready: 'Start', running: 'Pause', paused: 'Resume', done: 'Start again'}[next];
    pup.src = next === 'done' ? '/assets/mascot-wave-poster.png' : resting;
    if (next === 'running') {
      deadline = Date.now() + remaining;
      tick = setInterval(update, 250);
    }
    draw();
  }

  function update() {
    if (phase !== 'running') return;
    remaining = Math.max(0, Math.min(duration, deadline - Date.now()));
    if (!remaining) setPhase('done');
    else draw();
  }

  function select(minutes, selected) {
    presets.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
    const valid = Number.isInteger(minutes) && minutes > 0 && minutes <= 120;
    error.hidden = valid;
    custom.setAttribute('aria-invalid', String(!valid));
    start.disabled = !valid;
    if (valid) duration = minutes * 60000;
    remaining = duration;
    setPhase('ready');
  }

  presets.forEach(button => button.addEventListener('click', () => {
    custom.value = '';
    select(Number(button.dataset.duration), button);
  }));
  custom.addEventListener('input', () => {
    const value = custom.value.trim();
    select(/^\d{1,3}$/.test(value) ? Number(value) : NaN);
  });
  start.addEventListener('click', () => {
    if (phase === 'running') {
      update();
      if (phase === 'running') setPhase('paused');
    } else {
      if (phase === 'done') remaining = duration;
      setPhase('running');
    }
  });
  panel.querySelector('.timer-reset').addEventListener('click', () => {
    if (!error.hidden) custom.value = String(duration / 60000);
    select(duration / 60000, durations.querySelector('[aria-pressed="true"]'));
  });
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pageshow', update);
  panel.hidden = false;
})();
