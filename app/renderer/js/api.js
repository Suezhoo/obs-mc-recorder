window.appApi = {
  loadSettings: () => window.api.settings.load(),
  saveSettings: (settings) => window.api.settings.save(settings),
  testObsConnection: (settings) => window.api.obs.testConnection(settings),

  startRecording: () => window.api.recording.start(),
  stopRecording: () => window.api.recording.stop(),
  getRecordingStatus: () => window.api.recording.getStatus(),
};
