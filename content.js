const DEFAULT_SETTINGS = {
  findText: "",
  replaceText: "",
  isEnabled: false
};

const originalTextByNode = new WeakMap();
const lastAppliedTextByNode = new WeakMap();
const internalMutationNodes = new WeakSet();

let activeSettings = { ...DEFAULT_SETTINGS };
let observerStarted = false;

function isSkippableNode(textNode) {
  if (!textNode || !textNode.parentElement) {
    return true;
  }

  const parent = textNode.parentElement;
  const tagName = parent.tagName;

  if (["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"].includes(tagName)) {
    return true;
  }

  if (parent.closest("[contenteditable]:not([contenteditable='false'])")) {
    return true;
  }

  return !textNode.nodeValue || !textNode.nodeValue.trim();
}

function replaceLiteral(sourceText, findText, replaceText) {
  if (!findText) {
    return sourceText;
  }

  const escapedFindText = findText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(escapedFindText, "gi");

  return sourceText.replace(pattern, replaceText);
}

function applyToTextNode(textNode) {
  if (isSkippableNode(textNode)) {
    return;
  }

  const currentText = textNode.nodeValue;
  const lastAppliedText = lastAppliedTextByNode.get(textNode);
  const hasExternalUpdate = lastAppliedText === undefined || currentText !== lastAppliedText;

  if (hasExternalUpdate) {
    originalTextByNode.set(textNode, currentText);
  }

  const sourceText = originalTextByNode.get(textNode) ?? currentText;
  const nextText = activeSettings.isEnabled
    ? replaceLiteral(sourceText, activeSettings.findText, activeSettings.replaceText)
    : sourceText;

  if (nextText === currentText) {
    lastAppliedTextByNode.set(textNode, currentText);
    return;
  }

  internalMutationNodes.add(textNode);
  textNode.nodeValue = nextText;
  lastAppliedTextByNode.set(textNode, nextText);

  queueMicrotask(() => {
    internalMutationNodes.delete(textNode);
  });
}

function walkAndApply(rootNode) {
  if (!rootNode) {
    return;
  }

  if (rootNode.nodeType === Node.TEXT_NODE) {
    applyToTextNode(rootNode);
    return;
  }

  const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
  let currentNode = walker.nextNode();

  while (currentNode) {
    applyToTextNode(currentNode);
    currentNode = walker.nextNode();
  }
}

function handleMutations(mutations) {
  for (const mutation of mutations) {
    if (mutation.type === "characterData") {
      if (!internalMutationNodes.has(mutation.target)) {
        applyToTextNode(mutation.target);
      }
      continue;
    }

    for (const addedNode of mutation.addedNodes) {
      walkAndApply(addedNode);
    }
  }
}

function startObserver() {
  if (observerStarted) {
    return;
  }

  const observer = new MutationObserver(handleMutations);
  observer.observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true
  });

  observerStarted = true;
}

async function refreshSettings() {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  activeSettings = {
    findText: stored.findText,
    replaceText: stored.replaceText,
    isEnabled: Boolean(stored.isEnabled && stored.findText)
  };

  walkAndApply(document.body);
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") {
    return;
  }

  if (!("findText" in changes || "replaceText" in changes || "isEnabled" in changes)) {
    return;
  }

  refreshSettings().catch((error) => {
    console.error("Failed to refresh replacement settings", error);
  });
});

refreshSettings()
  .then(() => {
    startObserver();
  })
  .catch((error) => {
    console.error("Failed to initialize text replacer", error);
  });
