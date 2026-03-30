window.settingsView = (() => {
  let obsUrlInput;
  let obsPasswordInput;
  let statePathInput;
  let pollIntervalInput;
  let watchIntervalInput;
  let saveSettingsBtn;
  let testConnectionBtn;
  let settingsStatus;

  function cacheElements() {
    obsUrlInput = document.getElementById("obsUrl");
    obsPasswordInput = document.getElementById("obsPassword");
    statePathInput = document.getElementById("statePath");
    pollIntervalInput = document.getElementById("pollIntervalMs");
    watchIntervalInput = document.getElementById("watchIntervalMs");
    saveSettingsBtn = document.getElementById("saveSettingsBtn");
    testConnectionBtn = document.getElementById("testConnectionBtn");
    settingsStatus = document.getElementById("settingsStatus");
  }

  function getFormData() {
    return {
      obsUrl: obsUrlInput.value.trim(),
      obsPassword: obsPasswordInput.value,
      statePath: statePathInput.value.trim(),
      pollIntervalMs: Number(pollIntervalInput.value),
      watchIntervalMs: Number(watchIntervalInput.value),
    };
  }

  async function load() {
    try {
      const settings = await window.appApi.loadSettings();
      obsUrlInput.value = settings.obsUrl || "";
      obsPasswordInput.value = settings.obsPassword || "";
      statePathInput.value = settings.statePath || "";
      pollIntervalInput.value = settings.pollIntervalMs ?? 100;
      watchIntervalInput.value = settings.watchIntervalMs ?? 200;
    } catch (error) {
      settingsStatus.textContent = `Failed to load settings: ${error.message}`;
    }
  }

  function validate(settings, { requireStatePath }) {
    if (!settings.obsUrl) {
      return "OBS URL cannot be empty.";
    }

    if (requireStatePath && !settings.statePath) {
      return "State path cannot be empty.";
    }

    if (
      !Number.isFinite(settings.pollIntervalMs) ||
      settings.pollIntervalMs < 1
    ) {
      return "Poll interval must be a positive number.";
    }

    if (
      !Number.isFinite(settings.watchIntervalMs) ||
      settings.watchIntervalMs < 1
    ) {
      return "Watch interval must be a positive number.";
    }

    return null;
  }

  function registerEvents() {
    saveSettingsBtn.addEventListener("click", async () => {
      const settings = getFormData();
      const errorMessage = validate(settings, { requireStatePath: true });

      if (errorMessage) {
        settingsStatus.textContent = errorMessage;
        return;
      }

      try {
        const result = await window.appApi.saveSettings(settings);
        settingsStatus.textContent = result.message;
      } catch (error) {
        settingsStatus.textContent = `Save failed: ${error.message}`;
      }
    });

    testConnectionBtn.addEventListener("click", async () => {
      const settings = getFormData();
      const errorMessage = validate(settings, { requireStatePath: false });

      if (errorMessage) {
        settingsStatus.textContent = errorMessage;
        return;
      }

      settingsStatus.textContent = "Testing connection...";

      try {
        const result = await window.appApi.testObsConnection(settings);
        settingsStatus.textContent = result.message;
      } catch (error) {
        settingsStatus.textContent = `Test failed: ${error.message}`;
      }
    });
  }

  async function init() {
    cacheElements();
    registerEvents();
    await load();
  }

  return {
    init,
  };
})();
