# Spike test: DR-0022, Kokoro text-to-speech on Android phones

Question: on an Android phone, with the network off, does the Kokoro model generate and play a spoken announcement of about 200 characters fast enough to finish well before the announcement is due?

## Known limits

- The phones use react-native-sherpa-onnx 0.4.4 with the sherpa-onnx Kokoro int8 English model, `kokoro-int8-en-v0_19`. The web build uses kokoro-js with the Kokoro-82M v1.0 ONNX model. The two builds use different model files, so the voices may sound different.
- react-native-sherpa-onnx links its native libraries for 16 KB memory pages. The built APK was checked: every native library has 16 KB alignment.
- The model is bundled inside the app. The debug APK is 211 MB. Nothing is downloaded on the phone.
- On the first "Load model" tap, the app copies the model from the app package into its own files folder, so the first load takes longer than later loads.
- A debug build loads its JavaScript from the Mac's dev server, so the app must open while the network is on. The network is turned off after the app is open.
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

- `npm run fetch-model` downloads the 103 MB model archive to the Mac, into `model/`, which git ignores.
- `npm run android` builds the app, asks which phone to install on, installs it, and starts the dev server. Run it again and pick the other phone for the second test.

## Steps, on each phone

1. Open the app with the network on, and leave the dev server running.
2. Tap "Load model". Note "Model loaded in N ms".
3. Turn the network off: turn on airplane mode, and check that Wi-Fi is off. Wireless debugging and the dev server disconnect. The screen keeps working.
4. Tap "Speak announcement". The 198-character sentence plays. Note "Generated 198 characters in N ms. Audio length X s."
5. Tap "Speak announcement" two more times, and note each generation time.

Any failure shows in red text on the screen.

## Pass condition

- The announcement plays with the network off.
- After the first run, each generation takes 3,000 ms or less. Over 5,000 ms is a fail. The audio itself is about 12 to 14 seconds long.
- The first "Load model" takes about 10 seconds or less.

## Result

- Date:
- Galaxy S10+ (Android 12), model load (ms):
- Galaxy S10+ (Android 12), generation times (ms):
- Galaxy S10+ (Android 12), plays offline (yes / no):
- Galaxy S22 (Android 16), model load (ms):
- Galaxy S22 (Android 16), generation times (ms):
- Galaxy S22 (Android 16), plays offline (yes / no):
- Voice quality, compared with the web build:
- Pass or fail:
- Notes:
