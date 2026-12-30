// Change this to your online address after you deploy the web app.
const SITE = "http://localhost:3000";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "practise",
    title: "Practise this job in SpeakSpark",
    contexts: ["selection"],
  });
});

// Only the text the student selected is used. Pages are never read in the background.
// The text goes after "#", which browsers do not send to servers.
chrome.contextMenus.onClicked.addListener((info, tab) => {
  const params = new URLSearchParams({
    title: (tab?.title ?? "").slice(0, 120),
    text: info.selectionText.slice(0, 5000),
  });
  chrome.tabs.create({ url: `${SITE}/#${params}` });
});
