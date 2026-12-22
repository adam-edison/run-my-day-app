# DR-0109: File System Access API for Music Folders

**Status:** Accepted  
**Date:** 2026-12-21  
**Revised:** 2026-12-22

## Context and Problem Statement

Run My Day plays music from folders that stay on each device (DR-0003), and the first version runs in Chrome on an Android phone, and in Chrome and Brave on a computer. A web page cannot read a folder until the user allows it. How does the web app read the user's music folders?

## Considered Options

- The File System Access API
- A file input that picks a folder
- Music copied into the browser's private storage
- A native Android app

## Decision Outcome

Chosen option: "The File System Access API", because the app then remembers each folder and reads the music where it is.

### Consequences

- Good, because one permission covers every file in a folder and its subfolders, so the app never asks for each file.
- Good, because on a computer, Chrome can keep the access across visits.
- Bad, because on Android, Chrome asks the user to allow each folder again on each new visit.
- Bad, because on Android, Chrome does not tell the app that one folder is inside another, so the app compares the folders' contents to refuse overlapping folders.
- Bad, because Brave on a computer hides the folder picker until the user changes one Brave setting, so the app shows the steps.
- Bad, because Brave on Android has no such setting, so music on an Android phone needs Chrome until the Android app replaces the browser there.
- Bad, because Safari and Firefox do not have the folder picker.

## Pros and Cons of the Options

### The File System Access API

- Good, because the app can store its access to a folder and ask for it again without a new pick.
- Bad, because it works only in Chromium-based browsers.

### A file input that picks a folder

- Good, because it returns the folder and everything inside it.
- Bad, because the app cannot store the folder, so the user picks every folder again on each visit.

### Music copied into the browser's private storage

- Good, because the app reads its own copies without a permission.
- Bad, because the music takes up twice the space on the device.
- Bad, because the copies are lost when the user clears the browser's data.

### A native Android app

- Bad, because it goes against building for the web first (DR-0012).

## Assumptions

- A folder picked with a file input is not remembered across visits. Not found in official sources as of 2026-12-21.
- On Android, Chrome's own folder comparison does not recognize a folder inside another folder. An emulator test showed this. Not found in official sources as of 2026-12-21.
- On Android, one folder needs one permission prompt on each new visit. An emulator test showed this in a browser tab. Not found in official sources as of 2026-12-21.

## Sources

### [Window: showDirectoryPicker() method | MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker)

Retrieved 2026-12-21.

- The method lets the user pick a folder. The page's browser table lists Chrome 86 on a computer and Chrome 132 on Android, and no version of Safari or Firefox.

  > displays a directory picker which allows the user to select a directory.

### [File System API | MDN](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API)

Retrieved 2026-12-21.

- A page can store its access to a folder in the browser's database.

  > Objects based on `FileSystemHandle` can also be serialized into an IndexedDB database instance, or transferred via `postMessage()`.

### [Persistent permissions for the File System Access API | Chrome for Developers](https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api)

Retrieved 2026-12-21.

- Chrome can keep the access across visits.

  > **Allow on every visit:** Allows the app to have indefinite access unless access is revoked.

### [Chromium source: file system access permissions](https://github.com/chromium/chromium/blob/main/chrome/browser/file_system_access/chrome_file_system_access_permission_context.cc)

Retrieved 2026-12-21.

- Chrome does not keep the access across visits on Android.

  > TODO(crbug.com/40101963): Enable when android persisted permissions are implemented.

### [Brave source: the list of settings](https://github.com/brave/brave-core/blob/master/browser/about_flags.cc)

Retrieved 2026-12-22.

- Brave has a setting for the folder picker, and offers it only on computers (`kOsDesktop`).

  > Enables the File System Access API, giving websites access to the file system

### [File System Access: a per-site permission instead of a global flag | Brave issue 59862](https://github.com/brave/brave-browser/issues/59862)

Retrieved 2026-12-22.

- The folder picker is off in Brave until the user changes the setting.

  > Brave disables the File System Access API (`showOpenFilePicker`, `showSaveFilePicker`, `showDirectoryPicker`) by default (#11407), and the only way to enable it is the global flag

### [HTMLInputElement: webkitdirectory property | MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/webkitdirectory)

Retrieved 2026-12-21.

- A file input can pick a folder with everything inside it.

  > When a directory is selected, the directory and its entire hierarchy of contents are included in the set of selected items.
