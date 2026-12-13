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

function showTopic() {
  const topic = document.getElementById(location.hash.slice(1));
  if (topic?.matches('details')) topic.open = true;
}
showTopic();
addEventListener('hashchange', showTopic);
