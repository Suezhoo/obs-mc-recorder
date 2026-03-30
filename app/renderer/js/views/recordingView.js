window.recordingView = (() => {
  let startButton;
  let stopButton;
  let statusText;
  let messageText;
  let statusIntervalId;

  function cacheElements() {
    startButton = document.getElementById("startRecordingBtn");
    stopButton = document.getElementById("stopRecordingBtn");
    statusText = document.getElementById("recordingStatusText");
    messageText = document.getElementById("recordingMessage");
  }

  async function refreshStatus() {
    try {
      const result = await window.appApi.getRecordingStatus();
      statusText.textContent = result.status;
    } catch (error) {
      statusText.textContent = "Error";
      messageText.textContent = `Failed to get status: ${error.message}`;
    }
  }

  function registerEvents() {
    startButton.addEventListener("click", async () => {
      messageText.textContent = "Starting...";

      try {
        const result = await window.appApi.startRecording();
        statusText.textContent = result.status;
        messageText.textContent = result.message;
      } catch (error) {
        messageText.textContent = `Start failed: ${error.message}`;
      }
    });

    stopButton.addEventListener("click", async () => {
      messageText.textContent = "Stopping...";

      try {
        const result = await window.appApi.stopRecording();
        statusText.textContent = result.status;
        messageText.textContent = result.message;
      } catch (error) {
        messageText.textContent = `Stop failed: ${error.message}`;
      }
    });
  }

  async function init() {
    cacheElements();
    registerEvents();
    await refreshStatus();

    statusIntervalId = setInterval(refreshStatus, 1000);
  }

  return {
    init,
  };
})();
