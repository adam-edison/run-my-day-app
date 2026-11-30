// Copies the Kokoro v1.0 model from model/ into the Android app assets at prebuild time.
// Only the US English lexicon is copied, so the library picks it as the only lexicon.
// espeak-ng-data is left out, to test a dictionary-only phonemizer with no GPL code.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MODELS = [
  {
    source: 'kokoro-multi-lang-v1_0',
    target: 'kokoro-v1_0',
    skip: [
      'lexicon-gb-en.txt',
      'lexicon-zh.txt',
      'date-zh.fst',
      'number-zh.fst',
      'phone-zh.fst',
      'dict',
      'espeak-ng-data',
    ],
  },
];

module.exports = function withKokoroAssets(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const assets = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets', 'models');
      for (const model of MODELS) {
        const source = path.join(projectRoot, 'model', model.source);
        if (!fs.existsSync(source)) {
          throw new Error('Model missing. Run: npm run fetch-model');
        }
        const target = path.join(assets, model.target);
        fs.mkdirSync(target, { recursive: true });
        fs.cpSync(source, target, {
          recursive: true,
          filter: (file) => !model.skip.includes(path.relative(source, file)),
        });
      }
      return modConfig;
    },
  ]);
};
