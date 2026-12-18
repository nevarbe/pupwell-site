// Search only the baked-in library. Searches, tasks and checklist entries stay in the tab.
(() => {
  'use strict';
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => Array.from(root.querySelectorAll(q));
  function directory() {
    const query = $('#query'), filters = $$('[data-kind-filter]'), entries = $$('[data-find]');
    const matchCount = $('#matches');
    const de = document.documentElement.lang === 'de';
    const normalize = str => str.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const index = entries.map(el => [el, normalize(el.innerText + ' ' + el.dataset.find)]);
    let current = 'all';
    function apply() {
      const words = normalize(query.value).split(' ');
      let total = 0;
      for (const [card, text] of index) {
        card.hidden = (current !== 'all' && current !== card.dataset.kind) || !words.every(w => text.includes(w));
        if (!card.hidden) total++;
      }
      for (const group of $$('.group')) group.hidden = !group.querySelector('[data-kind]:not([hidden])');
      for (const a of filters) {
        if (a.dataset.kindFilter === current) a.setAttribute('aria-current','true');
        else a.removeAttribute('aria-current');
      }
      $('#empty').hidden = total > 0;
      $('#clear-search').hidden = !query.value;
      matchCount.textContent = total + (de ? (total===1?' Beitrag':' Beiträge') : (total===1?' resource':' resources'));
      query.setAttribute('aria-label',de?'Bibliothek durchsuchen':current === 'all' ? 'Search all resources' : 'Search '+current);
    }
    function navigate(scroll) {
      const hash = location.hash.slice(1);
      if (!filters.some(a => a.dataset.kindFilter === hash) && hash) return;
      current = hash || 'all';
      apply();
      if (scroll && hash) $('#all').scrollIntoView({block:'start'});
    }
    function choose(e) {
      e.preventDefault();
      query.value = '';
      const hash = e.currentTarget.hash || '#all';
      if (hash !== location.hash) history.pushState(null, '', hash);
      navigate(e.currentTarget.closest('.topbar') !== null);
    }
    for (const a of [...filters,...$$('.topbar nav a')]) a.addEventListener('click',choose);
    $('#clear').onclick = choose;
    $('#clear-search').onclick = () => {query.value=''; apply(); query.focus();};
    query.addEventListener('input',apply);
    window.addEventListener('hashchange',() => navigate(true));
    window.addEventListener('pageshow',apply);
    $('.finder').hidden = false;
    navigate(false);
    if (location.hash) window.addEventListener('load',()=>navigate(true),{once:true});
  }
  function checklist(board) {
    const editing = board.dataset.editor === 'yes';
    const ul = $('.steps',board), meter = $('progress',board), score = $('.score',board);
    const actions = $('.actions',board), reset = $('.reset',board), title = $('#board-title');
    const presets = $('[data-presets]',board), job = $('#job');
    const initial = $$('li span',ul).map(el => el.textContent);
    meter.hidden = score.hidden = actions.hidden = false;
    const templates = {
      routine:[initial,
        ['Put my lunch things away.','Look at my next commitment.','Open what I need for the next task.'],
        ['Put my keys by the door.','Set out a clean shirt.','Write down tomorrow’s first step.']],
      task:[initial,
        ['Pick a surface and clear a space the size of a book.','Collect the cups and dishes.','Put three things back in their places.','Choose a home for what is left.'],
        ['Find the email or document I need.','Check the deadline and write down the request.','Collect one missing detail.','Draft the reply and check it before sending.'],
        ['Decide what finished looks like.','Gather the first thing I need.','Try a two-minute version.','Note where to start the next round.']]
    };
    const actionButton = (label, text, fn) => {
      const b = document.createElement('button');
      b.type='button'; b.textContent=text; b.setAttribute('aria-label',label); b.title=label; b.onclick=fn;
      return b;
    };
    const update = () => {
      const all = $$('input[type=checkbox]',ul);
      const done = all.filter(item=>item.checked).length;
      meter.max = all.length || 1; meter.value = done;
      score.textContent = done+' / '+all.length;
      reset.disabled = !done;
      if (editing) {
        $$('li',ul).forEach((item,i)=>{
          const [up,down,del] = $$('button',item);
          if (!up) return;
          up.disabled = !i; down.disabled = i===all.length-1; del.disabled = all.length===1;
          for (const btn of [up,down,del]) btn.setAttribute('aria-label',btn.title+' · Step '+(i+1));
        });
      }
    };
    ul.onchange = update;
    reset.onclick=()=>{$$('input',ul).forEach(el=>el.checked=false); update();};
    $('.print',board).onclick=()=>window.print();
    if (!editing) {update(); return;}
    const undo = actionButton('Undo last removal','Undo removal',()=>{
      const last = removed.pop();
      if (last) {ul.insertBefore(last.el,ul.children[last.index]||null); update();}
      undo.hidden=!removed.length;
    });
    let removed = [];
    undo.hidden=true; actions.prepend(undo);
    const enhance = li => {
      const text = $('span',li), label=$('label',li), cb=$('input',li);
      const live = document.createElement('span');
      live.className = 'step-text';
      live.setAttribute('role','textbox');
      live.setAttribute('aria-label','Edit step');
      live.contentEditable='plaintext-only';
      if (!live.isContentEditable) live.contentEditable='true';
      live.textContent=text.textContent;
      const touch = () => {cb.setAttribute('aria-label',live.textContent.trim() || 'Complete step');};
      live.oninput=touch;
      live.onkeydown=event=>{if (event.key==='Enter' && !event.isComposing){event.preventDefault();live.blur();}};
      let lastText=live.textContent;
      live.onfocus=()=>{lastText=live.textContent};
      live.onblur=()=>{live.textContent=live.textContent.trim()||lastText;touch();};
      live.onpaste=event=>{
        event.preventDefault();
        const value = event.clipboardData.getData('text/plain').replace(/\s+/g,' ');
        const selection=window.getSelection();
        if (!selection.rangeCount || !live.contains(selection.anchorNode) || !live.contains(selection.focusNode)) return;
        const range=selection.getRangeAt(0);
        range.deleteContents(); range.insertNode(document.createTextNode(value));range.collapse(false);touch();
      };
      touch();
      const controls=document.createElement('div');
      controls.className='move';
      controls.append(
        actionButton('Move up','↑',()=>{if(li.previousElementSibling){ul.insertBefore(li,li.previousElementSibling);update();}}),
        actionButton('Move down','↓',()=>{if(li.nextElementSibling){ul.insertBefore(li.nextElementSibling,li);update();}}),
        actionButton('Remove','×',()=>{removed.push({index:Array.from(ul.children).indexOf(li),el:li});li.remove();undo.hidden=false;update();}));
      label.replaceWith(cb,live,controls);
    };
    $$('li',ul).forEach(enhance);
    const add = (text,checked=false)=>{
      const li=document.createElement('li');
      li.innerHTML='<label><input type="checkbox"><span></span></label>';
      $('span',li).textContent=text; $('input',li).checked=checked;
      ul.append(li);enhance(li);
    };
    const form = document.createElement('form');
    form.innerHTML='<input type="text" placeholder="Add your own step…" maxlength="180" aria-label="New step" autocomplete="off" required><button type="submit">+ Add</button>';
    form.className='add-row row';
    const field = $('input',form);
    form.onsubmit = event=>{
      event.preventDefault();
      if (field.value.trim()) {add(field.value.trim());field.value=''; update();}
      field.focus();
    };
    ul.after(form);
    if (presets) {
      const type = presets.dataset.presets;
      const states = templates[type].map(list=>list.map(txt=>[txt,false]));
      let active = 0;
      const names = ['My first draft','My tidy-up','My paperwork','My small steps'];
      const namePlan = () => title.textContent = job ? (job.value.trim() || names[active]) :
        'My '+$('button[aria-pressed=true]',presets).textContent.toLowerCase()+' routine';
      if (job) job.oninput=namePlan;
      const buttons=$$('button',presets);
      buttons.forEach((button,index)=>button.onclick=()=>{
        if (index===active) return;
        states[active]=$$('li',ul).map(li=>[$('.step-text',li).textContent,$('input',li).checked]);
        active=index;
        buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        namePlan(); removed=[];undo.hidden=true;
        ul.replaceChildren(); states[active].forEach(([text,checked])=>add(text,checked));update();
      });
    }
    update();
  }
  if ($('#query')) directory();
  const board = $('.board');
  if (board) checklist(board);
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-store]');
    if (link) document.dispatchEvent(new CustomEvent('pupwell:store-click',{
      detail:{resource: document.body.dataset.page, placement: link.dataset.store}
    }));
  });
})();
