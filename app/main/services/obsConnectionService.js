const OBSWebSocket = require("obs-websocket-js").default;

async function testObsConnection({ obsUrl, obsPassword }) {
  const obs = new OBSWebSocket();

  try {
    await obs.connect(obsUrl, obsPassword);

    if (obs.identified) {
      await obs.disconnect();
    }

    return {
      success: true,
      message: "Connected to OBS successfully.",
    };
  } catch (error) {
    return {
      success: false,
      message: `Connection failed: ${error.message}`,
    };
  }
}

module.exports = {
  testObsConnection,
};
