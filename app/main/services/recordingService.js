const fs = require("fs");
const OBSWebSocket = require("obs-websocket-js").default;
const { loadConfig } = require("./configService");

const obs = new OBSWebSocket();

let isRunning = false;
let isRecording = false;
let startNewOnStop = false;
let currentStatus = "Idle";
let watcherPath = null;
let watcherHandler = null;
let lastState = "";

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
        setStatus("Recording");
      }

      if (data.outputState === "OBS_WEBSOCKET_OUTPUT_STOPPED") {
        isRecording = false;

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
    setStatus("Stopped");

    return {
      success: true,
      message: "Recording service stopped.",
      status: currentStatus,
    };
  } catch (error) {
    isRunning = false;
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
