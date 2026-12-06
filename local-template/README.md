# concept2video-local (lives on Rakib's own computer, NOT in git)
Create this folder once on your computer and share it with Claude (Claude desktop app → Settings → Claude Code → Remote Control). Claude only reads it, apart from the tiny writes listed in START.md.

```
concept2video-local/
  voices/
    bn_male_ref/ref.wav   your Bangla narrator reference (6-12 s, clean)
    bn_male_ref/ref.txt   the exact words spoken in ref.wav
    <emotion clips later, e.g. question/ref.wav + ref.txt>
  context/
    profile.md            products (Solarynth, Periscale, MITA), brand colours, channels, preferences
    video-log.md          one line per finished video: date | slug | look | seed | language
```
Keep the whole folder under 50 MB. No models, renders, caches or copies in it.
