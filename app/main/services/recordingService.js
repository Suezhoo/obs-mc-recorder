const fs = require("fs");
const path = require("path");
const OBSWebSocket = require("obs-websocket-js").default;
const { loadConfig } = require("./configService");
const { getLatestIGTLabel } = require("./timerService");

const obs = new OBSWebSocket();

let isRunning = false;
let isRecording = false;
let startNewOnStop = false;
let currentStatus = "Idle";
let watcherPath = null;
let watcherHandler = null;
let lastState = "";
let recordingStartedAt = null;

function setStatus(status) {
  currentStatus = status;
}

function getRecordingStatus() {
  return {
    isRunning,
    status: currentStatus,
    isRecording,
  };
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}m${String(seconds).padStart(2, "0")}s`;
}

function getUniqueFilePath(dir, baseName, ext) {
  let candidatePath = path.join(dir, `${baseName}${ext}`);
  let counter = 1;

  while (fs.existsSync(candidatePath)) {
    candidatePath = path.join(dir, `${baseName}_${counter}${ext}`);
    counter += 1;
  }

  return candidatePath;
}

function renameRecordingFile(oldPath, durationMs) {
  if (!oldPath || !fs.existsSync(oldPath)) {
    return null;
  }

  const dir = path.dirname(oldPath);
  const ext = path.extname(oldPath);
  const durationLabel = formatDuration(durationMs);
  const baseName = `mc_${durationLabel}`;
  const newPath = getUniqueFilePath(dir, baseName, ext);

  fs.renameSync(oldPath, newPath);
  return newPath;
}

async function connectObs() {
  const { obsUrl, obsPassword } = loadConfig();
  await obs.connect(obsUrl, obsPassword);
}

async function disconnectObs() {
  try {
    if (obs.identified) {
      await obs.disconnect();
    }
  } catch {
    // ignore disconnect errors
  }
}

async function startRecording() {
  await obs.call("StartRecord");
}

async function stopRecording() {
  await obs.call("StopRecord");
}

async function waitUntilStopped() {
  let active = true;

  while (active) {
    const status = await obs.call("GetRecordStatus");
    active = status.outputActive;

    if (active) {
      const { pollIntervalMs } = loadConfig();
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }
  }
}

function registerObsEvents() {
  obs.removeAllListeners("RecordStateChanged");

  obs.on("RecordStateChanged", async (data) => {
    try {
      if (data.outputState === "OBS_WEBSOCKET_OUTPUT_STARTED") {
        isRecording = true;
        recordingStartedAt = Date.now();
        setStatus("Recording");
      }

      if (data.outputState === "OBS_WEBSOCKET_OUTPUT_STOPPED") {
        console.log("STOP EVENT DATA: ", data);
        console.log("outputPath: ", data.outputPath);
        isRecording = false;

        let finishedFilePath = null;

        try {
          const oldPath = data.outputPath;

          const durationMs = recordingStartedAt
            ? Date.now() - recordingStartedAt
            : 0;

          const renamedPath = renameRecordingFile(oldPath, durationMs);

          if (renamedPath) {
            finishedFilePath = renamedPath;
            console.log(`Renamed (approx): ${path.basename(renamedPath)}`);
          }
        } catch (error) {
          console.error(`Rename failed: ${error.message}`);
        } finally {
          recordingStartedAt = null;
        }

        setTimeout(() => {
          try {
            if (!finishedFilePath) return;
            if (!fs.existsSync(finishedFilePath)) return;

            const { speedrunigtRecordsPath } = loadConfig();
            const igtLabel = getLatestIGTLabel(speedrunigtRecordsPath);

            if (!igtLabel) return;

            const dir = path.dirname(finishedFilePath);
            const ext = path.extname(finishedFilePath);
            const newPath = getUniqueFilePath(dir, `mc_${igtLabel}`, ext);

            if (newPath !== finishedFilePath) {
              fs.renameSync(finishedFilePath, newPath);
              console.log(
                `Updated filename using IGT: ${path.basename(newPath)}`,
              );
            }
          } catch (e) {
            console.error("IGT rename failed:", e.message);
          }
        }, 2000);

        if (startNewOnStop) {
          startNewOnStop = false;
          setStatus("Restarting recording...");
          await waitUntilStopped();
          await startRecording();
        } else if (isRunning) {
          setStatus("Watching");
        } else {
          setStatus("Stopped");
        }
      }
    } catch (error) {
      setStatus(`OBS event error: ${error.message}`);
    }
  });
}

async function handleState(state) {
  if (state === "generating,0") {
    if (isRecording) {
      startNewOnStop = true;
      setStatus("Restarting recording...");
      await stopRecording();
    } else {
      setStatus("Starting recording...");
      await startRecording();
    }
    return;
  }

  if (state === "title") {
    if (isRecording) {
      startNewOnStop = false;
      setStatus("Stopping recording...");
      await stopRecording();
    }
  }
}

function startWatching() {
  const { statePath, watchIntervalMs } = loadConfig();

  if (!statePath) {
    throw new Error("statePath is empty.");
  }

  watcherPath = statePath;

  watcherHandler = async () => {
    try {
      const raw = fs.readFileSync(statePath, "utf-8").trim();

      if (raw === lastState) {
        return;
      }

      lastState = raw;
      await handleState(raw);
    } catch (error) {
      setStatus(`State read error: ${error.message}`);
    }
  };

  fs.watchFile(statePath, { interval: watchIntervalMs }, watcherHandler);
}

function stopWatching() {
  if (watcherPath) {
    fs.unwatchFile(watcherPath, watcherHandler);
  }

  watcherPath = null;
  watcherHandler = null;
  lastState = "";
}

async function startRecordingService() {
  if (isRunning) {
    return {
      success: false,
      message: "Recording service is already running.",
      status: currentStatus,
    };
  }

  try {
    const { statePath, obsUrl } = loadConfig();

    if (!obsUrl) {
      throw new Error("obsUrl is empty.");
    }

    if (!statePath) {
      throw new Error("statePath is empty.");
    }

    setStatus("Connecting to OBS...");
    await connectObs();

    registerObsEvents();

    setStatus("Watching");
    isRunning = true;
    isRecording = false;
    startNewOnStop = false;
    lastState = "";
    recordingStartedAt = null;

    startWatching();

    return {
      success: true,
      message: "Recording service started.",
      status: currentStatus,
    };
  } catch (error) {
    isRunning = false;
    isRecording = false;
    startNewOnStop = false;
    recordingStartedAt = null;
    stopWatching();
    await disconnectObs();
    setStatus(`Start failed: ${error.message}`);

    return {
      success: false,
      message: `Failed to start service: ${error.message}`,
      status: currentStatus,
    };
  }
}

async function stopRecordingService() {
  if (!isRunning) {
    return {
      success: false,
      message: "Recording service is not running.",
      status: currentStatus,
    };
  }

  try {
    stopWatching();

    if (isRecording) {
      startNewOnStop = false;
      setStatus("Stopping recording...");
      await stopRecording();
      await waitUntilStopped();
      isRecording = false;
    }

    await disconnectObs();

    isRunning = false;
    recordingStartedAt = null;
    setStatus("Stopped");

    return {
      success: true,
      message: "Recording service stopped.",
      status: currentStatus,
    };
  } catch (error) {
    isRunning = false;
    recordingStartedAt = null;
    setStatus(`Stop failed: ${error.message}`);

    return {
      success: false,
      message: `Failed to stop service: ${error.message}`,
      status: currentStatus,
    };
  }
}

module.exports = {
  startRecordingService,
  stopRecordingService,
  getRecordingStatus,
};
