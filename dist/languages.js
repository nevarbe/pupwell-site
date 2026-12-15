'use strict';

// Each language has a real URL. Keep campaign parameters and deep links on a switch.
const languageLinks = document.querySelectorAll('.languages a');
function syncLanguageLinks() {
  for (const link of languageLinks) {
    link.search = location.search;
    link.hash = location.hash;
  }
}
syncLanguageLinks();
addEventListener('hashchange', syncLanguageLinks);

const selector = document.querySelector('details.languages');
if (selector) {
  function closeOutside(event) {
    if (selector.open && !selector.contains(event.target)) selector.open = false;
  }
  document.addEventListener('pointerdown', closeOutside);
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selector.open) {
      selector.open = false;
      selector.querySelector('summary').focus();
    }
  });
}

function showTopic() {
  const topic = document.getElementById(location.hash.slice(1));
  if (topic?.matches('details')) topic.open = true;
}
showTopic();
addEventListener('hashchange', showTopic);
