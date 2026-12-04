chrome.action.onClicked.addListener(async () => {
  const playerUrl = chrome.runtime.getURL("player.html");
  const existingTabs = await chrome.tabs.query({ url: playerUrl });

  if (existingTabs.length > 0) {
    const targetTab = existingTabs[0];
    await chrome.tabs.update(targetTab.id, { active: true });
    if (targetTab.windowId) {
      await chrome.windows.update(targetTab.windowId, { focused: true });
    }
  } else {
    await chrome.tabs.create({ url: playerUrl });
  }
});