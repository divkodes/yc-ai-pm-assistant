import type { Message, PageContext } from '../types';

// Store current page context
let currentPageContext: PageContext | null = null;

// Handle tab updates - enable side panel on WAAS pages
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (!tab.url) return;

  const isWAAS = tab.url.includes('workatastartup.com');

  try {
    await chrome.sidePanel.setOptions({
      tabId,
      path: 'sidepanel.html',
      enabled: isWAAS,
    });
  } catch (error) {
    console.error('Error setting side panel options:', error);
  }
});

// Handle messages from content scripts, popup, and side panel
chrome.runtime.onMessage.addListener((message: Message, sender, sendResponse) => {
  handleMessage(message, sender).then(sendResponse).catch((error) => {
    console.error('Error handling message:', error);
    sendResponse({ error: error.message });
  });

  return true; // Keep channel open for async response
});

async function handleMessage(message: Message, sender: chrome.runtime.MessageSender): Promise<unknown> {
  switch (message.type) {
    case 'PAGE_CONTEXT_UPDATE':
      currentPageContext = message.payload as PageContext;
      return { success: true };

    case 'GET_PAGE_DATA':
      // Forward request to content script
      if (sender.tab?.id) {
        return chrome.tabs.sendMessage(sender.tab.id, { type: 'GET_PAGE_DATA' });
      }
      // Get from active tab
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (activeTab?.id) {
        return chrome.tabs.sendMessage(activeTab.id, { type: 'GET_PAGE_DATA' });
      }
      return { error: 'No active tab' };

    case 'OPEN_SIDE_PANEL':
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.sidePanel.open({ tabId: tab.id });
      }
      return { success: true };

    case 'GET_SETTINGS':
      return chrome.storage.local.get(['resumeStructured']).then((result) => ({
        hasResume: !!result.resumeStructured,
      }));

    default:
      return { error: `Unknown message type: ${message.type}` };
  }
}

// Set side panel behavior
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(console.error);

console.log('YC AI PM Assistant: Service worker loaded');
