const BILI_DYNAMIC_RULE_ID = 95270;

async function syncExtensionOnlyBiliRules() {
  try {
    if (chrome?.declarativeNetRequest?.getDynamicRules) {
      const dynamicRules = await chrome.declarativeNetRequest.getDynamicRules();
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: dynamicRules.map((r) => r.id),
        addRules: [
          {
            id: BILI_DYNAMIC_RULE_ID,
            priority: 100,
            action: {
              type: "modifyHeaders",
              requestHeaders: [
                {
                  header: "Referer",
                  operation: "set",
                  value: "https://www.bilibili.com/"
                },
                {
                  header: "Origin",
                  operation: "set",
                  value: "https://www.bilibili.com"
                }
              ]
            },
            condition: {
              initiatorDomains: [chrome.runtime.id],
              requestDomains: [
                "bilivideo.com",
                "bilivideo.cn",
                "akamaized.net",
                "hdslb.com",
                "szbdyd.com"
              ],
              resourceTypes: ["xmlhttprequest", "media", "other"]
            }
          }
        ]
      });
    }
    if (chrome?.declarativeNetRequest?.getSessionRules) {
      const sessionRules = await chrome.declarativeNetRequest.getSessionRules();
      if (sessionRules.length > 0) {
        await chrome.declarativeNetRequest.updateSessionRules({
          removeRuleIds: sessionRules.map((r) => r.id)
        });
      }
    }
  } catch (err) {
    console.warn("[BillowGroove] 注册扩展专属请求头规则失败:", err);
  }
}

chrome.runtime.onInstalled.addListener(() => syncExtensionOnlyBiliRules());
chrome.runtime.onStartup.addListener(() => syncExtensionOnlyBiliRules());
syncExtensionOnlyBiliRules();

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