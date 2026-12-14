// All choices and checkmarks are held in the current tab only.
(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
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
        if (!message.hidden) status.textContent='Copied. Ready to paste.';
      } catch {
        if (message.hidden) return;
        const range=document.createRange();
        range.selectNodeContents(message);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent='Text selected. Choose Copy on your device.';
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