// Interactive worksheets are local to the open tab. No storage or network calls.
(() => {
  document.querySelectorAll('.reply-example').forEach(example => {
    if (!navigator.clipboard?.writeText) return;
    const button = example.querySelector('button');
    let reset;
    button.hidden = false;
    button.addEventListener('click', async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(example.querySelector('span').textContent);
        button.textContent = 'Copied ✓';
      } catch {
        button.textContent = 'Select the text to copy it';
      }
      reset = setTimeout(() => { button.textContent = 'Copy reply'; }, 2800);
    });
  });
  const notes = document.querySelector('.sheet-notes');
  if (notes) {
    const rows = [...document.querySelectorAll('.worksheet-lines p')];
    const fields = [...notes.querySelectorAll('input,textarea')];
    const printed = rows.map(row => row.appendChild(document.createElement('span')));
    const sync = () => fields.forEach((field, i) => { printed[i].textContent = field.value; });
    notes.addEventListener('input', sync);
    window.addEventListener('pageshow', sync);
    window.addEventListener('beforeprint', sync);
    sync();
    notes.hidden = false;
  }
  const clock = document.getElementById('departure-clock');
  if (clock) {
    const fields = clock.querySelector('.time-fields');
    const output = clock.querySelector('output');
    const [arrival, trip, margin, prep] = fields.querySelectorAll('input');
    const format = minutes => {
      const m = (minutes + 1440) % 1440;
      const time = (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2,'0');
      return time + (m < 720 ? ' AM' : ' PM') + (minutes < 0 ? ' the day before' : '');
    };
    const update = () => {
      const invalid = fields.querySelector(':invalid');
      if (invalid) {
        output.textContent = invalid === arrival ? 'Enter an arrival time.' :
          'For ' + invalid.labels[0].textContent.split(' (')[0].toLowerCase() +
          ', enter a whole number from 0 to ' + invalid.max + '.';
        return;
      }
      const target = arrival.valueAsNumber / 60000;
      const leave = target - trip.valueAsNumber - margin.valueAsNumber;
      const start = leave - prep.valueAsNumber;
      const line = (label, time) => {
        const row = document.createElement('span');
        const value = document.createElement('strong');
        value.textContent = format(time);
        row.append(label + ' ', value);
        return row;
      };
      output.replaceChildren(line('Start getting ready', start), line('Leave by', leave), line('Arrive by', target));
    };
    fields.hidden = false;
    fields.addEventListener('input', update);
    window.addEventListener('pageshow', update);
    window.addEventListener('beforeprint', update);
    update();
  }
  const picker = document.querySelector('.prompt-picker');
  if (picker) {
    const topic = picker.querySelector('select');
    const next = picker.querySelector('button');
    const questions = [...picker.querySelectorAll('span[data-category]')];
    const positions = Array(topic.length).fill(0);
    const show = advance => {
      const group = questions.filter(q=>q.dataset.category === topic.value);
      const current = (positions[topic.selectedIndex] + advance) % group.length;
      positions[topic.selectedIndex] = current;
      for (const q of questions) q.hidden = q !== group[current];
    };
    topic.closest('label').hidden = next.hidden = false;
    const print = picker.querySelector('.print-questions');
    print.hidden = false;
    print.addEventListener('click',()=>window.print());
    topic.addEventListener('change',()=>show(0));
    next.addEventListener('click',()=>show(1));
    show(0);
  }
  const week = document.querySelector('.week');
  if (week) {
    const print = week.querySelector('.print-week');
    print.hidden = false;
    print.addEventListener('click',()=>window.print());
    const update = () => {
      for (const row of week.querySelectorAll('fieldset')) {
        const name = row.querySelector('input[type=text]');
        row.querySelector('.print-name').textContent = name.value.trim() || name.placeholder;
        row.querySelector('output').textContent = row.querySelectorAll('input:checked').length;
      }
    };
    week.addEventListener('input', update);
    window.addEventListener('pageshow', update);
    window.addEventListener('beforeprint', update);
    update();
  }
})();
const localeMenu=document.querySelector('details.edition-switch');
if(localeMenu){
  document.addEventListener('click',event=>{
    if(!localeMenu.contains(event.target)) localeMenu.open=false;
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && localeMenu.open){
      localeMenu.open=false;
      localeMenu.querySelector('summary').focus();
    }
  });
}
