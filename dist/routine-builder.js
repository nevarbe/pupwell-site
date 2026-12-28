// A wall-clock plan for one day. Nothing is submitted or saved to the device.
(() => {
  const root = document.getElementById('routine-builder');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const start = find('#plan-start');
  const finish = find('#plan-end');
  const steps = find('#plan-steps');
  const template = find('#plan-step');
  const add = find('#add-step');
  const clear = find('#clear-plan');
  const undo = find('#undo-clear');
  const list = find('#plan-list');
  const summary = find('#plan-summary');
  const copy = find('#copy-plan');
  const print = find('#print-plan');
  const message = find('#plan-copy-status');
  const manual = find('#plan-manual');
  const done = new WeakSet();
  let removed = [];
  let planText = '';
  const clock = minutes => {
    const hour = Math.floor(minutes / 60) % 24;
    return (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') +
      (hour < 12 ? ' AM' : ' PM') + (minutes >= 1440 ? ' next day' : '');
  };
  const minutesText = n => n + (n === 1 ? ' minute' : ' minutes');

  function resetCopy() {
    message.textContent = '';
    manual.hidden = true;
    manual.querySelector('textarea').value = '';
  }

  function render() {
    resetCopy();
    planText = '';
    list.replaceChildren();
    print.disabled = copy.disabled = true;
    const rows = [...steps.children];
    const items = [];
    const from = start.valueAsNumber / 60000;
    let by = finish.valueAsNumber / 60000;
    if (by < from) by += 1440;
    let problem = '';
    if (!start.validity.valid) problem = 'Enter a start time.';
    else if (!finish.validity.valid) problem = 'Complete the finish time or clear it.';
    else if (from === by) problem = 'Choose a different finish time or leave it blank.';
    add.disabled = rows.length >= 8;
    rows.forEach((row, index) => {
      const [name, duration] = row.querySelectorAll('input');
      const [up, down, remove] = row.querySelectorAll('button');
      const num = index + 1;
      row.querySelector('.step-no').textContent = num;
      up.disabled = !index;
      down.disabled = index === rows.length - 1;
      up.setAttribute('aria-label', 'Move step ' + num + ' up');
      down.setAttribute('aria-label', 'Move step ' + num + ' down');
      remove.setAttribute('aria-label', 'Remove step ' + num);
      const text = name.value.trim();
      const raw = duration.value.trim();
      const valid = !text || (/^\d{1,3}$/.test(raw) && +raw >= 1 && +raw <= 240);
      duration.setAttribute('aria-invalid', String(!valid));
      if (!valid && !problem) problem = 'Step ' + num + ' needs 1 to 240 whole minutes.';
      if (text && valid) items.push({row, text, minutes: +raw});
    });
    const total = items.reduce((sum, item) => sum + item.minutes, 0);
    if (!problem && !items.length) problem = 'Name a step to see your schedule.';
    if (!problem && total >= 1440) problem = 'Keep the total under 24 hours.';
    summary.classList.toggle('needs-edit', Boolean(problem));
    if (problem) {
      summary.textContent = problem;
      return;
    }

    const end = from + total;
    const difference = by - end;
    let report = minutesText(total) + ' · Ends at ' + clock(end);
    if (finish.value) {
      report += ' · ' + (difference === 0 ? 'Right on time' :
        minutesText(Math.abs(difference)) + (difference > 0 ? ' to spare' : ' over'));
      report += ' (by ' + clock(by) + ')';
    }
    summary.textContent = report;
    const lines = [report];
    let time = from;
    for (const {row, text, minutes} of items) {
      const li = document.createElement('li');
      const label = document.createElement('label');
      const check = document.createElement('input');
      const content = document.createElement('span');
      const range = document.createElement('strong');
      check.type = 'checkbox';
      check.checked = done.has(row);
      check.addEventListener('change', () => {
        if (check.checked) done.add(row);
        else done.delete(row);
        resetCopy();
      });
      range.textContent = clock(time) + ' – ' + clock(time + minutes);
      content.append(range, document.createTextNode(text));
      label.append(check, content);
      li.append(label);
      list.append(li);
      lines.push(range.textContent + ' · ' + text);
      time += minutes;
    }
    planText = lines.join('\n');
    print.disabled = copy.disabled = false;
  }

  function appendStep(name = '', minutes = '5') {
    const row = template.content.firstElementChild.cloneNode(true);
    const [task, duration] = row.querySelectorAll('input');
    task.value = name;
    duration.value = minutes;
    steps.append(row);
    return task;
  }

  function forgetUndo() {
    removed = [];
    undo.hidden = true;
  }

  find('.routine-editor').addEventListener('input', event => {
    const row = event.target.closest('li');
    if (row) {
      done.delete(row);
      forgetUndo();
    }
    render();
  });
  add.addEventListener('click', () => {
    if (steps.children.length >= 8) return;
    forgetUndo();
    const field = appendStep();
    render();
    field.focus();
  });
  steps.addEventListener('click', event => {
    const button = event.target.closest('[data-move]');
    if (!button || button.disabled) return;
    const row = button.closest('li');
    const move = button.dataset.move;
    let target = row;
    if (move === 'up') steps.insertBefore(row, row.previousElementSibling);
    if (move === 'down') steps.insertBefore(row.nextElementSibling, row);
    if (move === 'remove') {
      target = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      if (!target) target = appendStep().closest('li');
    }
    forgetUndo();
    render();
    if (move !== 'remove' && !button.disabled) button.focus();
    else target.querySelector('input').focus();
  });
  clear.addEventListener('click', () => {
    if (!undo.hidden) return;
    removed = [...steps.children];
    steps.replaceChildren();
    const field = appendStep();
    undo.hidden = false;
    render();
    field.focus();
  });
  undo.addEventListener('click', () => {
    steps.replaceChildren(...removed);
    forgetUndo();
    render();
    steps.querySelector('input').focus();
  });
  print.addEventListener('click', () => window.print());
  copy.addEventListener('click', async () => {
    const snapshot = planText;
    if (!snapshot) return;
    const lines = snapshot.split('\n');
    const text = [lines[0], ...[...list.querySelectorAll('input')].map((box, i) =>
      (box.checked ? '[x] ' : '[ ] ') + lines[i + 1])].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      if (snapshot === planText) message.textContent = 'Plan copied.';
    } catch {
      if (snapshot !== planText) return;
      manual.hidden = false;
      const area = manual.querySelector('textarea');
      area.value = text;
      area.select();
    }
  });
  appendStep('Pick up lunch and find a seat', '8');
  appendStep('Eat lunch', '20');
  appendStep('Walk back to my desk', '7');
  render();
  find('.routine-editor').hidden = find('.plan-actions').hidden = false;
  window.addEventListener('pageshow', render);
})();
