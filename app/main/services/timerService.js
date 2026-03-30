const fs = require("fs");
const path = require("path");

function getLatestSpeedrunRecord(dir) {
  if (!dir || !fs.existsSync(dir)) {
    return null;
  }

  const files = fs.readdirSync(dir);
  if (!files.length) return null;

  const fullPaths = files.map((f) => path.join(dir, f));

  fullPaths.sort((a, b) => {
    return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs;
  });

  return fullPaths[0];
}

function getIGTFromRecord(filePath) {
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(raw);

    return data.final_igt ?? null;
  } catch {
    return null;
  }
}

function formatIGT(ms) {
  if (!ms) return null;

  const totalSeconds = Math.floor(ms / 1000);

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}m${String(seconds).padStart(2, "0")}s`;
}

function getLatestIGTLabel(recordsDir) {
  const latest = getLatestSpeedrunRecord(recordsDir);
  if (!latest) return null;

  const igtMs = getIGTFromRecord(latest);
  if (!igtMs) return null;

  return formatIGT(igtMs);
}

module.exports = {
  getLatestIGTLabel,
};
