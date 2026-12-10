# DR-0003: Local Files Only for Sounds and Music

**Status:** Accepted  
**Date:** 2026-11-25  
**Revised:** 2026-12-05

## Context and Problem Statement

Run My Day plays sounds and music during routines, such as a start sound on a step or background music for a workout. The first sound of each step must play on time, within the limit that the non-functional requirements set. Where do the sounds and music come from?

## Considered Options

- Files stored on the device that runs the day
- Cloud storage connections, such as Google Drive, OneDrive, and Dropbox

## Decision Outcome

Chosen option: "Files stored on the device that runs the day", because Run My Day then never reaches into a user's cloud storage, and playback does not wait on a network.

### Consequences

- Good, because Run My Day never hosts or streams content that it does not own, which limits security risk and liability.
- Good, because no restricted Google scope is needed, so no yearly CASA assessment is needed.
- Bad, because Run My Day must find files on each device: phones, tablets, and the browser's computer.
- Bad, because a user with several devices keeps a copy of their files on each device.
- Bad, because each device finds a routine's sound or song in its own folders by the closest file name and metadata, which can pick a different file than intended when two files are similar.
- Bad, because users rely on separate sync apps to move files between devices and cloud storage.

## Pros and Cons of the Options

### Files stored on the device that runs the day

- Good, because local playback does not wait on a network, so timing stays accurate.

### Cloud storage connections, such as Google Drive, OneDrive, and Dropbox

- Bad, because it brings security and content-rights exposure.
- Bad, because reading a user's music folders in Google Drive needs restricted scopes and a security assessment every 12 months, with fees that the developer pays.
- Bad, because the non-sensitive `drive.file` scope avoids the assessment, but it reaches only the files that the user opens with the app or picks in the Google Picker or the app's file picker.

## Assumptions

- Streaming from cloud storage APIs adds enough latency to miss the start limit that the non-functional requirements set. Not found in official sources as of 2026-11-28.

## Sources

### [Choose Google Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)

Retrieved 2026-11-27.

- Reading all of a user's Google Drive files requires restricted OAuth scopes, such as `drive.readonly`.

  > Restricted scopes
  >
  > https://www.googleapis.com/auth/drive.readonly
  >
  > View and download all your Drive files.

- The non-sensitive `drive.file` scope reaches only the files that the user opens with the app or picks in the Google Picker or the app's file picker.

  > Create new Drive files, or modify existing files, that you open with an app or that the user shares with an app while using the Google Picker API or the app's file picker.
  >
  > Since drive.file is non-sensitive, it allows for a more streamlined verification process.

### [Restricted scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)

Retrieved 2026-11-27.

- Google requires each app that accesses restricted scope data from or through a server to pass a third-party security assessment.

  > Every app that requests access to Google users' restricted data and has the ability to access data from or through a third-party server must go through a security assessment from Google-empanelled security assessors.

- The assessment repeats every 12 months.

  > apps must be reverified for compliance and complete a security assessment at least every 12 months after your assessor's Letter of Assessment (LOA) approval date.

### [Security Assessment - Google Cloud Platform Console Help](https://support.google.com/cloud/answer/13465431)

Retrieved 2026-11-27.

- The security assessment uses the CASA framework.

  > To improve and standardize our security assessment process, we are leveraging the industry standard App Defense Alliance and its Cloud App Security Assessment framework (CASA).

- The assessment repeats every year.

  > All applications must be revalidated every year.

### [App verification | Google Health API](https://developers.google.com/health/app-verification)

Retrieved 2026-11-27.

- The developer pays the assessor's fees.

  > The security assessment can take 2-3 weeks for tier-2 applications and 4-6 weeks for tier-3 applications to complete and involves fees payable to the third-party assessor, ranging from $500 to $4,500 USD, depending on your app's complexity.
