// Copies model/kokoro-int8-en-v0_19 into the Android app assets at prebuild time.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

module.exports = function withKokoroAssets(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const source = path.join(projectRoot, 'model', 'kokoro-int8-en-v0_19');
      const target = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets', 'models', 'kokoro');
      if (!fs.existsSync(source)) {
        throw new Error('Model missing. Run: npm run fetch-model');
      }
      fs.mkdirSync(target, { recursive: true });
      fs.cpSync(source, target, { recursive: true });
      return modConfig;
    },
  ]);
};
