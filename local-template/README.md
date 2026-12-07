# Rakib's local folder: `D:\E DRIVE\AI Video Editing\concept2video` (his PC)
This one folder holds everything on his PC. It is his clone of this repo, plus his own `voices/` and `context/` folders, which are gitignored and never committed. It replaces the old separate folder `concept2video-local`. To let cloud chats read it, share the folder with Claude (Claude desktop app → Settings → Claude Code → Remote Control). Claude only reads it, apart from the tiny writes listed in START.md ("Clutter rules").

```
D:\E DRIVE\AI Video Editing\concept2video\      (git clone of rhrakib521/concept2video)
  START.md, engine/, formats/, ...              repo files, kept in sync with git pull --ff-only
  voices/                                       gitignored, his voice clips
    bn_male_ref/ref.wav   your Bangla narrator reference (6-12 s, clean)
    bn_male_ref/ref.txt   the exact words spoken in ref.wav
    <emotion clips later, e.g. question/ref.wav + ref.txt>
  context/                                      gitignored, start from local-template/context/
    profile.md            products (Solarynth, Periscale, MITA), brand colours, channels, preferences
    video-log.md          one line per finished video: date | slug | look | seed | language
```
Keep the whole folder under 50 MB. Put no models, renders, caches, second clones or copies in it.
