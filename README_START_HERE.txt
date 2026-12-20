ECHO MUSIC PLAYER — START HERE
==============================

WHAT ECHO DOES:
- Plays online music from Audius (free public music catalog).
- Saves songs by name (only Audius tracks that allow downloads).
- Saves your own music files from this device (mp3, wav, flac, m4a, ogg, aac).
- Works on phone and laptop in the browser.
- Plays your saved music on any device when Echo runs on this computer and
  you open the public link (see DEPLOY_ONLINE.txt).

START ON THIS COMPUTER:
- For a quick local check: open a terminal in Echo and run: npm run dev
  Then open http://localhost:3000 in the browser.
- For any network / any device (public link): double-click GO_PUBLIC.command.
  See DEPLOY_ONLINE.txt for details.

HOW TO USE:
- EXPLORE (wheel left): trending online tracks.
- SEARCH (wheel right): type a song name, tap a result to play or pause.
- LIBRARY (heart button): CATALOG, SAVED, STATUS tabs.
  SAVED tab: type a song name and press SAVE, or press
  "ADD MY MUSIC FROM THIS DEVICE" to add your own files.
- SOUND (wheel top): equalizer.
- Center of wheel or Space key: play / pause.

SAVED SONGS LOCATION:
- Echo/library in this folder (file library.json + audio files).
- To change it, set LIBRARY_DIR before starting the server.

MORE HELP:
- DEPLOY_ONLINE.txt  -> public link, fixed website, Google listing steps.
- ONLINE_AUDIUS_NOTES.txt -> how the online music source works.
