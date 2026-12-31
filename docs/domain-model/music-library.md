# Music library

Each device scans its own music folders into its own catalog. A device scans only when you press Scan. Each device has at most 20 music folders. Run My Day reads each file's tags, such as artist, title, album, genre, year, BPM, key, language, mood, and length, and never writes them. A scan also reads the album artist, the disc number, and the track number. A file with a missing tag is still added, with that tag blank, unless the missing tag is its length. A scan does not add a file whose length or tags it cannot read. Instead, the device lists that file with its reason as not added, so you can fix its tags in another app and scan again.

A music folder includes its subfolders. A device refuses a folder that is already on its list, a folder inside a listed folder, and a folder that contains a listed folder. Removing a folder takes its tracks out of the catalog at once and leaves its files on the device.

A scan adds new files, updates changed tags, and removes the tracks of files that are gone from a folder. A track keeps the date it was first added. When a scan cannot open a folder, it keeps that folder's tracks, marks the folder as not found or with no access, and scans the other folders. Run My Day reads music files where they are and never copies them.

A scan first counts the folders it has checked and the folders it has found, and then the files it has read. It keeps running while you use other pages, and the screen stays on until it ends. When Chrome on a phone is in the background, the scan continues for as long as Chrome lets the page run. When Chrome stops the page, the scan pauses, and it continues when you return. The time left does not count the pause. A scan that makes no progress for 60 seconds while the app is on the screen stops with a message, and you can scan again.

You can stop a scan. The tracks that a scan has read stay in the catalog when you stop it, when it fails, and when the app closes or reloads. A scan that ends early removes no tracks. A scan does not read a file again when the file has the same size and the same change date as when it was last read.

You can clear the library. Clearing removes every track from the catalog and empties the list of files not added. Your music folders, music files, and playlists stay. The next scan reads every file again, and gives each track a new added date.

```text
"Music" has a.mp3, b.mp3, c.mp3, and d.mp3, and the library is empty.

you stop the first scan after a.mp3 and b.mp3   -> the library has a.mp3 and b.mp3
you scan again                                  -> the scan reads only c.mp3 and d.mp3
you delete a.mp3, and stop the next scan early  -> the library still has a.mp3
the next scan finishes                          -> the library has b.mp3, c.mp3, and d.mp3
you clear the library, and scan again           -> the scan reads b.mp3, c.mp3, and d.mp3
```

The library lists every track in the device's catalog, sorted by title from A to Z when it opens. Each track shows its title, its artist, and its length in minutes and seconds, such as 3:26. A track with no title in its tags shows a title made from its file name. The app removes the folder, the file extension, and a leading track number, turns underscores and joining hyphens into spaces, and capitalizes the first letter of each word. A leading number is a track number when it starts with 0, or when a dot, a hyphen, or an underscore follows it. The catalog keeps the title blank.

```text
03_eye-of-the-tiger.mp3       -> Eye Of The Tiger
01 - First Coffee.flac        -> First Coffee
Survivor - Burning Heart.mp3  -> Survivor - Burning Heart
99 Problems.mp3               -> 99 Problems
1979.mp3                      -> 1979
AC_DC live.mp3                -> AC DC Live
```

Search in the library finds text in the title, artist, and album. The library filters and sorts by title, artist, album, genre, mood, year, BPM, key, language, length, and date added. Search, filters, and sorts use the title that the library shows. A filter is a group of conditions, the same as in a task view. A sort is an ordered list of fields, and each field sorts ascending or descending. Tracks with no value for a field come last when sorted by it, in both directions. Tracks that tie on every field are sorted by title, then by the date they were added.

The artist, album, genre, mood, key, and language filters list the values that the tracks have, and you choose one or more. "is any of" matches a track that has at least one of the chosen values. "is none of" matches every other track, including a track with no value. "is empty" matches a track with no value, and "is not empty" matches a track with a value. A track with several genres has each genre as its own value. Values that differ only in capital letters are one value, with the most common spelling. When a scan removes the last track with a chosen value, the value stays in the filter until you remove it.

```text
"Slow Kettle" has the genres Rock and Pop. "Green Hour" has the genre Jazz. "First Coffee" has no genre.
genre is any of Rock       -> matches "Slow Kettle"
genre is any of Pop, Jazz  -> matches "Slow Kettle" and "Green Hour"
genre is none of Rock      -> matches "Green Hour" and "First Coffee"
```

The BPM, length, and year filters can match a range with "is between", which takes a lowest and a highest value. Both ends are in the range. A range with only one end has no limit on the other side. A range whose lowest value is above its highest matches no track. A track with no value is never in a range.

```text
"Slow Kettle" has 120 BPM. "Green Hour" has 140 BPM. "First Coffee" has no BPM.
BPM is between 120 and 140         -> matches "Slow Kettle" and "Green Hour"
BPM is between 121 and 139         -> matches no track
BPM is between 130 and no highest  -> matches "Green Hour"
BPM is between no lowest and 130   -> matches "Slow Kettle"
BPM is between 140 and 120         -> matches no track
```

A track in the list also shows each other value that a finished filter or a sort uses, in the order of the filters and then the sorts. A value shows once, and a tag that the track does not have is left out. The details of a track show all its values, with "None" for each one that it does not have.

```text
"Slow Kettle" by Mara Lindqvist has 88 BPM, the year 2020, and no mood.
no filter and no sort                        -> Mara Lindqvist
BPM is between 80 and 90                     -> Mara Lindqvist · 88 BPM
BPM is at least 80 AND year is at least 2000 -> Mara Lindqvist · 88 BPM · 2020
BPM is at least 80, sorted by mood and BPM   -> Mara Lindqvist · 88 BPM
BPM is between no lowest and no highest      -> Mara Lindqvist
```

The library also lists its artists, albums, and genres, from A to Z, with the number of tracks of each. A track with several genres counts in each of them. Tracks with no artist, album, or genre are together in the last entry of that list. Names that differ only in capital letters are one name, with the most common spelling. Search in one of these lists finds text in its names. The filters and the sorts of the tracks do not change these lists.

Tracks with the same album name and the same album artist are one album. A track with no album artist uses its artist instead. An album shows the year that most of its tracks have. When two years are equally common, it shows the earlier one.

An album shows its tracks in order of disc number and then track number. A track with no disc number counts as disc 1. Tracks with no track number come last, by title. An artist shows their tracks by album, with the oldest album first. Albums with no year come after the others, and tracks with no album come last. The tracks of a genre, and the tracks with no album, are in order of title.

```text
"Under Glass" by Queen Anne, album Greatest Hits, track 2
"Old Harbor" by Queen Anne, album Greatest Hits, track 1
"Blue Door" by Marlow, album Greatest Hits, no track number
"Snow Day" by Marlow, album Winter Mix, album artist Various Artists
"First Coffee" by Lumen Trio, album Winter Mix, album artist Various Artists
"Loose Thread" by Marlow, no album

albums  -> Greatest Hits by Marlow, 1 track
           Greatest Hits by Queen Anne, 2 tracks
           Winter Mix by Various Artists, 2 tracks
           No album, 1 track
artists -> Lumen Trio, 1 track; Marlow, 3 tracks; Queen Anne, 2 tracks
Greatest Hits by Queen Anne -> Old Harbor, Under Glass
```

The Missing metadata filter finds tracks by the tags they lack. You choose one or more of title, artist, album, genre, mood, year, BPM, key, and language. "is any of" matches a track that lacks at least one of the chosen tags. "is none of" matches a track that has all of them. A track with no title in its tags lacks its title, even though the library shows one.

```text
"Slow Kettle" has every tag except mood. "Green Hour" has every tag except artist.
missing metadata is any of artist, genre  -> matches "Green Hour"
missing metadata is any of artist, mood   -> matches both
missing metadata is none of artist        -> matches "Slow Kettle"
```

Run My Day plays only files that are stored on the device. In the browser, the music folders are on the browser's computer. Run My Day ships free music as samples. Run My Day suggests sync and download apps for copying files from cloud storage, such as Google Drive and OneDrive, to each device.

Playlists and play history sync between your devices. Each device matches a playlist track to its own file by title, artist, album, length, and file name without the folder. A file that is the same in all five is the match. Otherwise, the device plays the closest file. Each of the five counts the same, and the file with the smallest total difference is the closest. A track keeps its playlist places and its play history, whichever file plays. A device skips the track only when its catalog is empty.

After each scan, also one that ends early, the device finds the closest file for each track of every playlist, and saves the five values of that file. When the app closes during a scan, the next scan does this. Clearing the library leaves these values as they are. The next search for the track uses the saved values. The device also remembers the earlier files of the track. When its files from before are in the catalog, the device plays the one that is closest to the playlist track, so a track goes back to its original file when that file returns. All of this stays on that device, so the playlist and the other devices do not change. This works the same after a file is renamed, gets new tags, or is deleted. A track that you remove from a playlist and add again starts without saved values.

The Music library settings list each playlist track that the last scan changed, with its playlists, and the old and the new value of each difference. You can only read this list. A scan that changes nothing empties it.

```text
"Kitchen" has Open Road, 3:31, from the file "open-road.mp3".

you rename the file to "02 - Open Road.mp3" and scan
-> the device plays the renamed file
-> the list shows Open Road, file name "open-road.mp3" -> "02 - Open Road.mp3"
you scan again                             -> the list is empty
you delete the file and scan, and the closest file is Open Road (Live), 4:50
-> the device plays Open Road (Live), and the list shows each difference
-> "Kitchen" still shows Open Road, 3:31
you put the file back and scan             -> the device plays "02 - Open Road.mp3" again, and the list shows it
```

A playlist has a name. A name must contain text, and the app trims it the same way as a task title. Two playlists can have the same name.

A static playlist is an ordered list of tracks. It can hold the same track more than once, and each place in the list is an item of its own. A new track joins at the end. You can move and remove each place.

```text
"Kitchen": Sunday Socks, Second Cup

add Sunday Socks               -> Sunday Socks, Second Cup, Sunday Socks
move Second Cup to the top     -> Second Cup, Sunday Socks, Sunday Socks
remove the last Sunday Socks   -> Second Cup, Sunday Socks
rename "Kitchen" to " Cooking " -> "Cooking"
rename "Cooking" to "   "      -> refused, it stays "Cooking"
```

Each track in a playlist keeps its title, artist, album, length, and file name without the folder. Two files with the same five values are one track. A new scan, a changed tag, or a removed music folder never changes a playlist.

```text
"Kitchen" has Second Cup, by Lumen Trio, 3:26, from the file "second-cup.mp3".

you remove the music folder    -> "Kitchen" still shows Second Cup, Lumen Trio, 3:26
you add the same file from a copy in another folder -> it is the same track, twice in "Kitchen"
```

A playlist is archived, and never deleted. An archived playlist keeps its name and its tracks, and it cannot be edited until it is restored. The Playlists page hides archived playlists and leads to a list of them.

A playlist has an order, which is in order or shuffle. A new playlist plays in order. The order is part of the playlist, so it syncs between your devices. The order of an archived playlist cannot be changed. An archived playlist can still be played.

## Playing music

You can play a track from the library, or a playlist. The tracks that play next are set when you press play. A later change to the search, the filters, the sorts, or the playlist applies the next time you press play. The music stops after the last track, and it does not start again.

A track from the library is followed by the tracks below it in the list, with the search, the filters, and the sorts of that list. The list continues past the page that shows. The same goes for the tracks of an artist, an album, or a genre.

```text
Library sorted by title: First Coffee, Green Hour, Harbor Lights, Slow Kettle
play Green Hour -> Green Hour, Harbor Lights, Slow Kettle, then the music stops
```

A playlist in order plays its tracks from the first to the last. When you press a track of the playlist, it plays from that track on. A shuffled playlist plays in a random order, with a new order each time you play it, and no track repeats until every track has played. When you press a track of a shuffled playlist, it plays first, and the others follow in a random order.

```text
"Kitchen": Sunday Socks, Second Cup, First Coffee, Lindenstrasse

in order, press play            -> Sunday Socks, Second Cup, First Coffee, Lindenstrasse
in order, press First Coffee    -> First Coffee, Lindenstrasse
shuffle, press play             -> each of the 4 tracks once, in a random order
shuffle, press First Coffee     -> First Coffee, then each of the other 3 tracks once
```

The music skips a file that cannot be opened. When no track can play, nothing plays, and a message says why. When the app cannot open the library, the music that already plays goes on to its next tracks, and an error message says so.

```text
"Kitchen": Sunday Socks, Second Cup, First Coffee. The file of Second Cup cannot be opened.
press play        -> Sunday Socks, First Coffee
press Second Cup  -> First Coffee
```

Next plays the next track. Next on the last track stops the music. Previous starts the track again after its first 3 seconds. In its first 3 seconds, previous plays the track before it. Previous on the first track always starts it again.

```text
Second Cup plays after Sunday Socks
previous at 0:10  -> Second Cup from the start
previous at 0:02  -> Sunday Socks from the start
```

The music keeps playing while you move between pages. Starting, stopping, or finishing a run does not change music that you started yourself. Pausing a run pauses the music. Resuming the run resumes the music only when the pause of the run had paused it. You can start music yourself while a run is paused.

```text
music plays, you pause the run, you resume the run       -> the music plays again
you pause the music, you pause and resume the run        -> the music stays paused
music plays, you pause the run, you stop the run         -> the music stays paused
```

Reloading the app, or closing it and opening it again, keeps the track, the place in it, and the tracks that play next. The music is then paused until you press play. This is kept on the device and does not sync. Signing out stops the music and forgets it.

## Dynamic playlists, plays, and playlist files

A dynamic playlist is a saved filter with a sort and a limit, and it follows the catalog: its tracks are the matching tracks each time it plays. Filters combine with AND and OR, up to 3 levels deep. The limit is a number of tracks or a number of minutes.

A track counts as played once at least half of it has played, whatever its length. Dynamic playlists can filter and sort by play count and last played time.

You can export a playlist as an M3U file on a device. The file is UTF-8, starts with an `#EXTM3U` line, and lists the device's file path for each track. A device leaves out each track with no matching file.

You can import an M3U file on a device as a new static playlist. Each path in the file adds the catalog track for that file, in the file's order. The import lists each path with no file in the device's catalog and leaves it out.

```text
Phone: Music/Eye of the Tiger.mp3      Laptop: Rock/Survivor - Eye of the Tiger.flac
Playlist "Workout" includes "Eye of the Tiger" by Survivor
-> the phone plays the MP3, the laptop plays the FLAC

You rename the phone file to "Music/Gym/01 - Eye of the Tiger.mp3". The tags are unchanged.
-> after the next scan, the phone plays it, with its 12 plays kept
-> the phone lists the track with its old and its new file name; "Workout" does not change

Dynamic playlist "Fresh rock": genre is Rock AND not played yet, sorted by date added, limit 60 min
```
