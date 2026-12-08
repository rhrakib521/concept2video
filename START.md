# START HERE: Rakib's video system (read this first in every new chat)

You are in a fresh cloud container. Everything heavy happens HERE; Rakib's own computer is only a small read-mostly store. Follow these steps in order, then do the job he asked for. Do not ask him questions the files already answer.

**His local folder (one place for everything on his PC, 2026-12-07):** `D:\E DRIVE\AI Video Editing\concept2video` (Git Bash: `/d/E DRIVE/AI Video Editing/concept2video`). It is his clone of this repo plus his own `voices/` and `context/` folders, which are gitignored and never committed. It replaces the old separate folder `concept2video-local`. If you are running ON his PC in that folder (not in a cloud container), see "Local session" below.

## Rakib's rules for every video (his list, 2026-12-07; these override any habit)
**Voices**
- Bangla = IndicF5 with his own voice clip (`bn_voice` = `indicf5:bn_male_ref`, clip at `voices/bn_male_ref/` in his local folder). English = Google Chirp 3 HD Sadaltager at normal speed (`chirp:Sadaltager`, `chirp_speed` 1.0 in `config.json`; second choice Rasalgethi, `chirp:Rasalgethi`; free for the first 1 million characters a month, about 300 videos; his switch on 2026-12-08, because ElevenLabs' 10,000 credits ran out after about 3 videos). Use ElevenLabs Brian only when he names it for that video. Never swap Bangla and English voices, and never use ZipVoice, Chatterbox or CosyVoice2.
- Before any `tts`: `python3 engine/c2v.py voice-route projects/<p>` must show IndicF5 for Bangla and Chirp for English (for English it also checks the Chirp sign-in and prints `STOP` if it fails). Check that the first `tts` log line names the right voice. A Bangla `tts` that finishes in seconds is wrong: stop it.

**Bangla videos**
- Use a new look and a new seed for every video (see `context/video-log.md`).
- After `tts`, run `python3 engine/c2v.py bn-qa projects/<p>` and tell Rakib which lines never passed (every `best-effort (never passed)` line it prints).
- Say সোলার with the soft dental স (never "Sholar") and spell it the same everywhere. Voice respellings (`config.json` `bn_say`): সোলার→স্সোলার, লালমনিরহাট→লাল্‌মনিরহাট, চুয়াডাঙ্গা→চুয়াডাঙগা.
- Say place names as one smooth word. Lines ending in "?" must rise like a question (`"tone": "question"`).
- Never read the sources aloud. End with a comment hook, for example "আপনার এলাকায় কি সোলার পাম্প আছে? কমেন্টে জানান।"
- Details: "Bangla delivery rules" in the `bangla-story-video` skill.

**Real data only**
- Check the internet for every number, price and assumption, and note the source and date. Never use dummy or example numbers. If a figure can't be verified, leave it out or ask Rakib. Details: `formats/real-data-rule.md`.

**No clutter**
- No extra installs, caches or duplicate files, and no extra branches or commits unless he asks. Details: "Clutter rules" below.

## What lives where (state of the system)
| Piece | Where | Size | Rule |
|---|---|---|---|
| Skills + engine code (this repo, `rhrakib521/concept2video`, private) | GitHub | ~3 MB text | cloned into this container each chat; his PC keeps exactly ONE clone, his local folder (never a second one) |
| Voice clips (`voices/<name>/ref.wav` + `ref.txt`) and personal context (`context/*.md`) | his local folder `D:\E DRIVE\AI Video Editing\concept2video` on his PC (gitignored; shared with cloud chats through Remote Control) | whole folder <50 MB | READ-only, copy only the few small files the job needs |
| IndicF5 weights, venv, Chromium, node tools | downloaded into THIS container by the setup scripts | GBs | ephemeral, gone with the container; fine |
| Renders, audio, builds (`projects/`) | THIS container | GBs | deliver with SendUserFile; not stored anywhere else unless he asks |
| API keys: Google TTS for Chirp (host `texttospeech.googleapis.com`, header `X-Goog-Api-Key`, value = the Google API key, no prefix); ElevenLabs (`api.elevenlabs.io`, header `xi-api-key`) | cloud: environment network secrets. His PC: Chirp signs in with the service-account key `C:\Users\admin\tts-key.json` through the Windows user variable `GOOGLE_APPLICATION_CREDENTIALS` | n/a | never write a key into any file; never copy the JSON key into a container or the repo |

## Steps
1. **Get the repo** (skip if `~/concept2video/START.md` exists): attach it to this chat with the `add_repo` tool (owner `rhrakib521`, repo `concept2video`, access `push` only if you will commit), then ONE plain clone: `git clone --depth 1 https://github.com/rhrakib521/concept2video ~/concept2video`. Do NOT use `gh repo clone` or `gh` GraphQL (blocked in these sessions). Before the clone run `find . -maxdepth 1 -name '*:*'` in the folder you clone from. If add_repo or the clone is refused, tell Rakib to reconnect GitHub at claude.ai/customize/connectors (and install the Claude GitHub App on the repo) and start a new chat. Then `mkdir -p ~/.claude/skills && cp -r ~/concept2video/.claude/skills/* ~/.claude/skills/` and read the skill you need directly with Read (a skill copied mid-chat may not appear in the skill list, so read `~/.claude/skills/<name>/SKILL.md`).
2. **Pick the skill** from the request: Bangla story → `bangla-story-video`; English story → `english-story-video`; product launch → `product-unveil-video`; SaaS explainer/demo → `saas-explainer-video`; his own footage → `talking-head-edit`. Read that SKILL.md fully and `HANDOFF.md` (latest rules, bugs fixed, what was tried). Their rules override any habit.
3. **Set up tools once per container** (only what the job needs; each script is safe to re-run): `bash ~/concept2video/engine/setup_tools.sh` (always, for rendering) and `bash ~/concept2video/engine/setup_indicf5.sh` (only for Bangla voice, or Whisper/bn-qa). Use `export CHROME_PATH=/opt/pw-browsers/chromium`. If a host is blocked, read the environment docs; do not work around.
4. **Fetch the local files the job needs, nothing more.**
   - Bangla voice needs `voices/bn_male_ref/ref.wav` + `ref.txt` (0.5 MB). English narrator (Chirp) needs nothing local, only the Google network secret.
   - Also read `context/video-log.md` (look and seed of past videos: never repeat the last look) and `context/profile.md` (his products, brand colours, preferences) if the job touches them.
   - How: `list_computer_folders` → pick his local folder `D:\E DRIVE\AI Video Editing\concept2video` → `request_computer_folder` (he approves) → on that computer run `base64 <file>` in that folder (Bash with `_host`), decode here into `~/concept2video/voices/...` or `~/concept2video/context/...`. Check with `ls -la`.
   - If the folder is missing, the file is not there, or the computer is `online: false`: STOP and tell him in one line what to open or where to put the file (Claude desktop app, Settings, Claude Code, Remote Control, share `D:\E DRIVE\AI Video Editing\concept2video`). Never swap in another voice, never ship a silent video, never invent the missing context.
5. **Guard, then work.** `python3 engine/c2v.py voice-route projects/<p>` must print IndicF5 for Bangla and Chirp for English, plus `Chirp reachable`. If it STOPs on the Chirp sign-in, tell Rakib in one line that this environment needs the network secret on `texttospeech.googleapis.com` (header `X-Goog-Api-Key`) and stop; never fall back to another English voice. Then follow the skill (real-data rule first: check the internet for every number, price and assumption). Bangla: `tts` then `bn-qa` (tell Rakib every line that never passed), then render, music, assemble, loudness and frame check.
6. **Deliver** with SendUserFile (mp4 share copy, srt, SOURCES.md).
7. **Close the loop (tiny):** append ONE line to `context/video-log.md` in his local folder (date, slug, look, seed, language), only after he has the video. Any new lesson goes into the skill/HANDOFF in the repo: propose it, and when he agrees make ONE commit straight to `main` (no new branches, repos or PRs), authored as `rhrakib521 <rhrakib521@gmail.com>` with no Claude co-author line. Then bring his local folder up to date: `git -C "/d/E DRIVE/AI Video Editing/concept2video" pull --ff-only` (Bash with `_host`).

## Local session (Claude Code running on his PC, in his local folder)
- Start with `git pull --ff-only` so the folder matches GitHub. `voices/` and `context/` are already here: nothing to fetch.
- English voice (Chirp) signs in with `GOOGLE_APPLICATION_CREDENTIALS` = `C:\Users\admin\tts-key.json` (a Windows user variable; a Claude session started before it was set does not see it, so open a new terminal). `engine/c2v.py` reruns itself in UTF-8 mode on Windows, so no `-X utf8` or `PYTHONUTF8` is needed.
- Repo changes are made here, committed once to `main` (author `rhrakib521`, no Claude co-author) and pushed, so GitHub and the folder stay the same.
- Heavy work (model weights, venvs, renders, `projects/`) still does not go on his PC unless he asks; it runs in a cloud container.

## Clutter rules (his computer, his memory space, Claude memory)
- Never install, download models or render on his computer, and never make a second clone or copy of the repo there: the only clone is his local folder. Never write caches, logs, temp files, timestamped copies or `_v2` variants there.
- Allowed writes to his computer, all inside his local folder: (a) one appended line in `context/video-log.md`; (b) a new voice/emotion clip he has just recorded, saved ONCE under its final name (`voices/<name>/ref.wav` + `ref.txt`), overwrite in place if it exists; (c) `git pull --ff-only` after a commit to `main`; (d) nothing else without his OK. Look first (`ls`, `du -sh` of the folder) and overwrite instead of creating a second file. If the folder is over 50 MB, tell him and stop writing.
- Copy files from his computer one at a time, only the ones named in step 4; never mirror the folder.
- Claude memory: do not save per-chat facts or progress. Save only a durable correction from him as ONE feedback note, and update the existing note instead of adding another (read the memory list first).
- GitHub: no per-job commits. One commit only when a rule or script genuinely improved and he agreed.
