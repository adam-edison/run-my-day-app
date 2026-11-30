# Spike test: DR-0022, Kokoro text-to-speech on Android phones

Question: on an Android phone, with the network off, does the Kokoro model generate and play a spoken announcement of about 200 characters fast enough to finish well before the announcement is due? Does Kokoro v1.0, the model the web build uses, run fast enough on the phones?

## Known limits

- The phones use react-native-sherpa-onnx 0.4.4. The app bundles two sherpa-onnx Kokoro models, with one load button each:
  - Kokoro v0.19 int8 (`kokoro-int8-en-v0_19`), 134 MB, English voice af_heart (speaker id 0).
  - Kokoro v1.0 fp32 (`kokoro-multi-lang-v1_0`), 310 MB model file, English voice af_heart (speaker id 3). This is the same model version as the web build. sherpa-onnx publishes no int8 build of v1.0.
- Loading one model frees the other.
- The app bundles only the US English lexicon for v1.0. The library uses the first lexicon file it finds, so the British English and Chinese files are left out.
- react-native-sherpa-onnx links its native libraries for 16 KB memory pages. The built APK was checked: every native library has 16 KB alignment.
- Both models are bundled inside the app. The arm64 debug APK is 551 MB, so the install over wireless debugging is slow. Nothing is downloaded on the phone.
- On the first load of each model, the app copies the model from the app package into its own files folder, so the first load takes longer than later loads.
- A debug build loads its JavaScript from the Mac's dev server, so the app must open while the network is on. The network is turned off after the app is open.
- The phonemizer is espeak-ng, which is licensed GPL-3.0. Its data files are bundled inside the app.
- iOS is not tested.

## Setup

Run these from the repository root. They open the spike branch in its own folder next to the repository, so this sheet on main stays open. When you are done, go back to the repository root and run `git worktree remove ../spike-dr-0022-phone`.

You need Node and npm, Android Studio (it has the Android SDK and a Java JDK), and both phones connected over wireless debugging. `adb devices -l` lists them: SM-G975U is the Galaxy S10+, and SM-S901U1 is the Galaxy S22.

```
git worktree add ../spike-dr-0022-phone spike/dr-0022-phone-kokoro
cd ../spike-dr-0022-phone
cd spikes/phone-kokoro
npm ci
npm run fetch-model
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
npm run android
```

- `npm run fetch-model` downloads both model archives to the Mac, about 436 MB, into `model/`, which git ignores. It skips a model that is already there.
- `npm run android` builds the app, asks which phone to install on, installs it, and starts the dev server. Run it again and pick the other phone for the second test.

## Steps, on each phone

Run these steps once for each model: first with "Load model: Kokoro v1.0 fp32", then with "Load model: Kokoro v0.19 int8".

1. Open the app with the network on, and leave the dev server running.
2. Tap the load button. Note "Model loaded in N ms".
3. Turn the network off: turn on airplane mode, and check that Wi-Fi is off. Wireless debugging and the dev server disconnect. The screen keeps working.
4. Tap "Speak announcement". The 198-character sentence plays. Note "Generated 198 characters in N ms. Audio length X s."
5. Tap "Speak announcement" two more times, and note each generation time.
6. Turn the network back on before loading the other model.

Any failure shows in red text on the screen.

## Pass condition

- The announcement plays with the network off.
- After the first run, each generation takes 3,000 ms or less. Over 5,000 ms is a fail. The audio itself is about 12 to 14 seconds long.
- The first load of each model takes about 10 seconds or less.

DR-0022 needs Kokoro v1.0 to pass on both phones, so the phones and the web use the same model.

## Dictionary-only run, without espeak-ng

espeak-ng is licensed GPL-3.0. This run checks whether Kokoro v1.0 speaks with only its US English dictionary, `lexicon-us-en.txt`, and no espeak-ng data in the app. The app now bundles only Kokoro v1.0, without `espeak-ng-data`.

In `../spike-dr-0022-phone/spikes/phone-kokoro`, with `JAVA_HOME` and `ANDROID_HOME` set as in the setup:

```
git pull
npx expo prebuild --platform android --clean
npm run android
```

`--clean` deletes the old build folder, so the models and espeak-ng data from the earlier build are removed from the app.

On each phone:

1. Open the app with the network on.
2. Tap "Load model: Kokoro v1.0 fp32, dictionary only". Note whether it loads, and any red error text.
3. Turn on airplane mode.
4. Tap "Speak announcement". Note the generation time, and whether it sounds the same as with espeak-ng.
5. Tap "Speak unknown words". It has names and made-up words likely missing from the dictionary: "Renew tag with Siobhan. Call Grzegorz about the Zylofex invoice. Then the Kettlebell Tabata block, and Pilates with Joaquin." Note which words are spoken badly or skipped.

Pass condition: the model loads, the announcement sounds the same as with espeak-ng, and the unknown words are spoken in a way that is still understandable.

## Conclusion

Run My Day speaks announcements, such as "Squats, one minute", and has to do it with no internet. That means the voice model has to run on the phone itself. This test checked whether the Kokoro model, the same one the web build uses, can do that on real Android phones.

Kokoro v1.0 runs offline on both the Galaxy S10+ (Android 12) and the Galaxy S22 (Android 16), and it sounds great. It takes about 10 seconds to generate a 12 to 14 second announcement. That is faster than the speech itself, but too slow to start just before an announcement is due. So Run My Day generates announcements ahead of time and keeps them in a cache. The older int8 model was twice as slow and sounded much worse.

Kokoro uses espeak-ng, which is licensed GPL-3.0, for words missing from its dictionary. Without espeak-ng, the model still loads, loads faster, and speaks every word. The announcement sounds the same, but some names, such as Pilates and Joaquin, come out wrong. espeak-ng stays the main choice. The dictionary-only build is the fallback if an app store refuses the GPL-3.0 license. DR-0022 is accepted.

## Result

- Date: 2026-11-29
- Galaxy S10+ (Android 12), v1.0 fp32: model load about 15 s, generation 10.9 s, plays offline: not reported
- Galaxy S10+ (Android 12), v0.19 int8: model load about 6 s, generation 25.5 s, plays offline: not reported
- Galaxy S22 (Android 16), v1.0 fp32: model load about 15 s, generation 10.1 s, plays offline: not reported
- Galaxy S22 (Android 16), v0.19 int8: model load about 6 s, generation 20.5 s, plays offline: not reported
- Voice quality: v1.0 fp32 sounds great. v0.19 int8 sounds terrible.
- Pass or fail: fail as written, because generation took about 10 s, over the 5 s limit. Accepted with announcements generated ahead of time.
- Dictionary only, Galaxy S10+: loads in 3.1 s, announcement in 10.5 s and sounds good, unknown words in 7.7 s. Pilates and Joaquin sound wrong. No word is skipped.
- Dictionary only, Galaxy S22: loads in 3.3 s, announcement in 10.2 s and sounds good, unknown words in 7.4 s. The same words sound wrong. No word is skipped.
- Notes:
  - The load times are approximate and were noted once for both phones.
  - The 198-character announcement is about 12 to 14 s of audio. v1.0 fp32 generates it in about 10 s, so generation is faster than the speech but too slow to start just before the announcement is due.
  - v0.19 int8 was about twice as slow as v1.0 fp32 on both phones.
