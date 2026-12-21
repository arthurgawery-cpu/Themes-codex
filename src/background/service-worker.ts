chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  const url = tab.url || '';
  if (!url.startsWith('https://chatgpt.com/') && !url.startsWith('https://claude.ai/')) {
    return;
  }
  try {
    if (command === 'toggle-picker') {
      await chrome.tabs.sendMessage(tab.id, { type: 'toggle-picker' });
    } else if (command === 'open-settings') {
      await chrome.tabs.sendMessage(tab.id, { type: 'open-settings' });
    }
  } catch {
    // Content script not ready yet on the active tab
  }
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.info('[AI ASCII Wallpapers] Extensão instalada com sucesso (v' + chrome.runtime.getManifest().version + ').');
  }
});
