// Draw without replacement within each topic. Keep all writing in the open page.
(() => {
  const root = document.querySelector('#journal-generator');
  const cards = [...root.querySelectorAll('[data-topic]')];
  const topic = root.querySelector('select');
  const status = root.querySelector('.prompt-status');
  const notes = document.querySelector('.sheet-notes');
  const [question, answer] = notes.querySelectorAll('textarea');
  const use = root.querySelector('#write-prompt');
  const decks = new Map();
  let current;
  const text = () => current.querySelector('h2').textContent;
  const updateLabel = () => {
    use.textContent = !question.value ? 'Use this question' :
      question.value === text() ? 'Continue writing' : 'Replace my question';
  };
  function draw() {
    const key = topic.value;
    let deck = decks.get(key) || [];
    if (!deck.length || (deck.length === 1 && deck[0] === current)) {
      deck = cards.filter(c => !key || c.dataset.topic === key);
      decks.set(key, deck);
    }
    // A topic change can put the last card back in the running.
    const choices = deck.filter(c => c !== current);
    (current || cards[0]).hidden = true;
    current = choices[Math.floor(Math.random() * choices.length)];
    deck.splice(deck.indexOf(current), 1);
    current.hidden = false;
    status.textContent = '';
    updateLabel();
  }
  root.querySelector('#draw-prompt').addEventListener('click', draw);
  topic.addEventListener('change', draw);
  question.addEventListener('input', updateLabel);
  window.addEventListener('pageshow', updateLabel);
  use.addEventListener('click', () => {
    notes.open = true;
    question.value = text();
    question.dispatchEvent(new Event('input', {bubbles:true}));
    answer.focus({preventScroll:true});
    notes.scrollIntoView({block:'center'});
  });
  root.querySelector('#copy-prompt').addEventListener('click', async () => {
    const selected = current;
    const lines = [...selected.querySelectorAll('h2, p span')].map(n => n.textContent);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      if (selected === current) status.textContent = 'All three lines copied.';
    } catch {
      if (selected === current) status.textContent = 'Select the lines above to copy them manually.';
    }
  });
  draw();
  root.querySelector('.prompt-controls').hidden = false;
  root.querySelector('.prompt-actions').hidden = false;
})();
