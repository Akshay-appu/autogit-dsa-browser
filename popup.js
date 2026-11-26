function cleanTitle(rawTitle, url) {
  let title = (rawTitle || 'DSA Problem').trim();
  title = title
    .replace(/\s*-\s*LeetCode$/i, '')
    .replace(/\s*\|\s*Practice\s*\|\s*GeeksforGeeks$/i, '')
    .replace(/\s*-\s*GeeksforGeeks$/i, '')
    .replace(/\s*\|\s*HackerRank$/i, '')
    .trim();

  if (!title && url) {
    try {
      const parts = new URL(url).pathname.split('/').filter(Boolean);
      title = (parts[parts.length - 1] || 'DSA Problem').replace(/-/g, ' ');
    } catch {
      title = 'DSA Problem';
    }
  }
  return title;
}

async function readActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const pageInfo = document.getElementById('pageInfo');
  const sendBtn = document.getElementById('sendBtn');

  if (!tab || !tab.url || !tab.url.startsWith('http')) {
    pageInfo.textContent = 'Open a problem page in your browser first.';
    sendBtn.disabled = true;
    return null;
  }

  let extractedTitle = tab.title || '';
  try {
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const h1 = document.querySelector('h1');
        return (h1 && h1.textContent && h1.textContent.trim()) || document.title || '';
      }
    });
    if (result) {
      extractedTitle = result;
    }
  } catch {
    // Fallback to tab.title if script injection is blocked on a restricted page
  }

  const problemTitle = cleanTitle(extractedTitle, tab.url);
  pageInfo.textContent = `${problemTitle} (${new URL(tab.url).hostname})`;
  return { title: problemTitle, url: tab.url };
}

document.addEventListener('DOMContentLoaded', async () => {
  const info = await readActiveTab();
  const sendBtn = document.getElementById('sendBtn');
  const topicInput = document.getElementById('topicInput');
  const statusEl = document.getElementById('status');

  sendBtn.addEventListener('click', async () => {
    if (!info) {
      return;
    }
    const topic = (topicInput.value || 'Browser Imports').trim();
    const params = new URLSearchParams({
      title: info.title,
      url: info.url,
      topic
    });
    const vscodeUri = `vscode://AkshayKumarKN.autogit-dsa/open?${params.toString()}`;
    await chrome.tabs.create({ url: vscodeUri, active: true });
    statusEl.textContent = 'Sent to AutoGit DSA in VS Code.';
  });
});