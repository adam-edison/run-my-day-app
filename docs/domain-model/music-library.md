# Music library

Each device scans its own music folders into its own catalog. A device scans only when you press Scan. Each device has at most 20 music folders. Run My Day reads each file's tags, such as artist, title, album, genre, year, BPM, key, language, mood, and length, and never writes them. A file with a missing tag is still added, with that tag blank, unless the missing tag is its length. A scan does not add a file whose length or tags it cannot read. Instead, the device lists that file with its reason as not added, so you can fix its tags in another app and scan again.

A music folder includes its subfolders. A device refuses a folder that is already on its list, a folder inside a listed folder, and a folder that contains a listed folder. Removing a folder takes its tracks out of the catalog at once and leaves its files on the device.

A scan adds new files, updates changed tags, and removes the tracks of files that are gone from a folder. A track keeps the date it was first added. When a scan cannot open a folder, it keeps that folder's tracks, marks the folder as not found or with no access, and scans the other folders. A scan keeps running while you use other pages. Closing or reloading the app stops the scan and leaves the catalog as it was before the scan. Run My Day reads music files where they are and never copies them.

Run My Day plays only files that are stored on the device. In the browser, the music folders are on the browser's computer. Run My Day ships free music as samples. Run My Day suggests sync and download apps for copying files from cloud storage, such as Google Drive and OneDrive, to each device.

Playlists and play history sync between your devices. Each device matches a playlist track to its own file by tags, length, and file name. A file that matches all of them is an exact match. Otherwise, the device plays the closest file and marks the track as an inexact match. An inexact match keeps its playlist places and its play history. The library has an Inexact matches section that lists every inexact match on the device, with the playlists that include each track. Each playlist also marks its inexact matches. A track stays in the section and keeps its mark until you pick the right file or accept the match. A device skips the track only when its catalog has no file close enough to match.

A static playlist is an ordered list of tracks. A dynamic playlist is a saved filter with a sort and a limit, and it follows the catalog: its tracks are the matching tracks each time it plays. Filters combine with AND and OR, up to 3 levels deep. The limit is a number of tracks or a number of minutes.

A track counts as played once at least half of it has played, whatever its length. Dynamic playlists can filter and sort by play count and last played time.

You can export a playlist as an M3U file on a device. The file is UTF-8, starts with an `#EXTM3U` line, and lists the device's file path for each track. A device leaves out each track with no matching file.

You can import an M3U file on a device as a new static playlist. Each path in the file adds the catalog track for that file, in the file's order. The import lists each path with no file in the device's catalog and leaves it out.

```text
Phone: Music/Eye of the Tiger.mp3      Laptop: Rock/Survivor - Eye of the Tiger.flac
Playlist "Workout" includes "Eye of the Tiger" by Survivor
-> the phone plays the MP3, the laptop plays the FLAC

You rename the phone file to "Music/Gym/01 - Eye of the Tiger.mp3". The tags are unchanged.
-> after the next scan, the phone plays it as an inexact match, with its 12 plays kept
-> "Workout" marks the track, and the library's Inexact matches section lists it, until you accept the match

Dynamic playlist "Fresh rock": genre is Rock AND not played yet, sorted by date added, limit 60 min
```
