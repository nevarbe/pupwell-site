// All choices and checkmarks are held in the current tab only.
(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const wash = one('#wash-plan');
  if (wash) {
    const [finish, washing, drying] = all('input', wash);
    const output = one('output', wash);
    const clock = minutes => {
      const day = Math.floor(minutes / 1440);
      const time = minutes - day * 1440;
      const hour = Math.floor(time / 60);
      if (wash.dataset.ago) return String(hour).padStart(2,'0') + ':' + String(time % 60).padStart(2,'0') +
        (day < 0 ? ' ' + wash.dataset.ago.split('/')[-day-1] : '');
      return (hour % 12 || 12) + ':' + String(time % 60).padStart(2,'0') +
        (hour < 12 ? ' am' : ' pm') + (day === 0 ? '' : day === -1 ? ' the day before' : ' two days before');
    };
    const updateWash = () => {
      if (![finish, washing, drying].every(field => field.validity.valid)) {
        output.textContent = wash.dataset.error || 'Choose a finish time and enter 1 to 720 whole minutes for each cycle.';
        return;
      }
      const check = finish.valueAsNumber / 60000 - 20;
      const move = check - drying.valueAsNumber - 5;
      const start = move - washing.valueAsNumber;
      output.replaceChildren();
      const names = wash.dataset.labels?.split('/') || ['Start washing','Move the load','Check the dryer'];
      for (const [i,time] of [start,move,check].entries()) {
        const name = names[i];
        const row = document.createElement('span');
        const label = document.createElement('strong');
        label.textContent = name;
        row.append(label,clock(time));
        output.append(row);
      }
    };
    one('.wash-fields', wash).hidden = false;
    wash.addEventListener('input', updateWash);
    updateWash();
  }
  const retry = one('.next-try');
  if (retry) {
    const printPlan = () => {
      const [when, what] = all('input', retry).map(field => field.value.trim() || '________________');
      const labels = all('label',retry).map(l=>l.textContent.trim());
      one('.try-print').textContent = document.documentElement.lang!=='en'
        ? labels[0]+' '+when+' · '+labels[1]+' '+what
        : 'The next time I ' + when + ', I’ll ' + what + '.';
    };
    retry.hidden = false;
    retry.addEventListener('input', printPlan);
    window.addEventListener('beforeprint',printPlan);
    printPlan();
  }
  function switches(root, select) {
    const buttons = all('button',root);
    buttons.forEach((button,i) => button.addEventListener('click',()=>{
      buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===button)));
      select(i);
    }));
    root.hidden = false;
    return buttons;
  }
  function reveal(btn,callback) {
    btn.hidden = false;
    btn.addEventListener('click',callback);
  }
  function showPanel(panel, focusTarget) {
    panel.scrollIntoView({block:'start'});
    focusTarget.focus({preventScroll:true});
  }
  const plans = one('.plan-tabs');
  if (plans) {
    const list = one('.do-it .steps');
    const heading = one('#board-title');
    const titles = [heading.textContent];
    const saved = [document.createDocumentFragment()];
    for (const template of all('template[data-list-title]')) {
      titles.push(template.dataset.listTitle);
      saved.push(template.content);
    }
    let current = 0;
    const buttons = switches(plans,i=>{
      if (i===current) return;
      saved[current].append(...list.children);
      list.append(saved[i]);
      current = i;
      heading.textContent = titles[i];
      list.dispatchEvent(new Event('change',{bubbles:true}));
    });
    all('[data-task]').forEach(btn=>reveal(btn,()=>{
      const tab = buttons[Number(btn.dataset.task)];
      tab.click();
      showPanel(one('#activity'),tab);
    }));
  }
  if (one('.inv-tabs')) {
    const status = one('#copied');
    const messages = all('[data-invite]');
    let choice = 0;
    switches(one('.inv-tabs'),i=>{
      messages.forEach((message,j)=>message.hidden=i!==j);
      choice=i;
      status.textContent='';
    });
    reveal(one('#copy-invite'),async ()=>{
      const message = messages[choice];
      try {
        await navigator.clipboard.writeText(message.textContent);
        if (!message.hidden) status.textContent=status.dataset.success||'Copied. Ready to paste.';
      } catch {
        if (message.hidden) return;
        const range=document.createRange();
        range.selectNodeContents(message);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent=status.dataset.fallback||'Text selected. Choose Copy on your device.';
      }
    });
  }
  all('[data-clock]').forEach(btn=>reveal(btn,()=>{
    const duration=one('[data-minutes="'+btn.dataset.clock+'"]');
    duration.click();
    showPanel(one('#study-clock'),one('#clock-toggle'));
  }));
  const dialog=one('#gallery');
  if (dialog && dialog.showModal) {
    const img=one('img',dialog);
    all('a[data-shot]').forEach(link=>link.addEventListener('click',event=>{
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      img.alt=link.dataset.shot;
      img.src=link.href;
      dialog.showModal();
    }));
    dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close()});
    dialog.addEventListener('close',()=>img.removeAttribute('src'));
  }
})();
