const fs = require("fs");
const path = require("path");

const CONFIG_PATH = path.join(__dirname, "../../../data/config.json");

const defaultConfig = {
  obsUrl: "",
  obsPassword: "",
  statePath: "",
  pollIntervalMs: 100,
  watchIntervalMs: 200,
};

function ensureConfigExists() {
  const configDir = path.dirname(CONFIG_PATH);

  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  if (!fs.existsSync(CONFIG_PATH)) {
    fs.writeFileSync(
      CONFIG_PATH,
      JSON.stringify(defaultConfig, null, 2),
      "utf-8",
    );
  }
}

function loadConfig() {
  ensureConfigExists();
  const raw = fs.readFileSync(CONFIG_PATH, "utf-8");
  return JSON.parse(raw);
}

function saveConfig(config) {
  ensureConfigExists();
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
}

function updateConfig(partialConfig) {
  const current = loadConfig();
  const updated = {
    ...current,
    ...partialConfig,
  };

  saveConfig(updated);
  return updated;
}

module.exports = {
  loadConfig,
  saveConfig,
  updateConfig,
};
