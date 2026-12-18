// Interactive worksheets are local to the open tab. No storage or network calls.
(() => {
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
