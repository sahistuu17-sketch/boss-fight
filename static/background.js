const PAGES = ['fight', 'trophies'];
const open = page => chrome.tabs.create({ url: chrome.runtime.getURL(`${PAGES.includes(page) ? page : 'fight'}.html`) });
chrome.action.onClicked.addListener(() => open('fight'));
chrome.runtime.onMessage.addListener(m => { if (m.open) open(m.open); });
