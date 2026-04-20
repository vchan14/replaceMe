const DEFAULT_SETTINGS = {
  findText: "",
  replaceText: "",
  isEnabled: false
};

const form = document.querySelector("#settings-form");
const findInput = document.querySelector("#find-text");
const replaceInput = document.querySelector("#replace-text");
const enabledInput = document.querySelector("#is-enabled");
const clearButton = document.querySelector("#clear-button");
const statusElement = document.querySelector("#status");

function setStatus(message) {
  statusElement.textContent = message;
}

async function loadSettings() {
  const stored = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  findInput.value = stored.findText;
  replaceInput.value = stored.replaceText;
  enabledInput.checked = stored.isEnabled;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const settings = {
    findText: findInput.value,
    replaceText: replaceInput.value,
    isEnabled: enabledInput.checked && findInput.value.length > 0
  };

  await chrome.storage.sync.set(settings);
  setStatus(settings.isEnabled ? "Saved. Open pages will update automatically." : "Saved. Replacement is disabled.");
});

clearButton.addEventListener("click", async () => {
  findInput.value = "";
  replaceInput.value = "";
  enabledInput.checked = false;

  await chrome.storage.sync.set({ ...DEFAULT_SETTINGS });
  setStatus("Cleared. Open pages should restore automatically.");
});

loadSettings().catch((error) => {
  console.error("Failed to load settings", error);
  setStatus("Could not load settings.");
});
