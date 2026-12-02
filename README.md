# run-my-day-app

Monorepo for the Run My Day application

## Development

Build the web app and start the server:

```sh
npm run dev
```

Start the app on an Android emulator or a phone connected by USB, with the server running. The command needs the Android SDK and the `JAVA_HOME` and `ANDROID_HOME` variables:

```sh
npm run android:dev
```

Start the app on an iPhone simulator, with the server running. The command needs Xcode with an iOS simulator:

```sh
npm run ios:dev
```

Run the browser tests. Docker must be running:

```sh
npm run test:e2e
```

Run the Android tests on a running emulator. Docker must be running, and Maestro must be installed:

```sh
npm run test:android
```

Run the iPhone tests on a simulator. Docker must be running, and Maestro and Xcode must be installed. The `IOS_DEVICE` variable picks another simulator than the iPhone 17:

```sh
npm run test:ios
```

## Self-hosting settings

Copy the example settings file to `.env` in the repository folder:

```sh
cp .env.example .env
```

Then fill in each value. [docs/settings.md](docs/settings.md) explains each setting and how to create each password and secret.
