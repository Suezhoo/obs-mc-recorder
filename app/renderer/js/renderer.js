document.addEventListener("DOMContentLoaded", async () => {
  window.initializeTabs();
  await window.settingsView.init();
  window.recordingView.init();
});
