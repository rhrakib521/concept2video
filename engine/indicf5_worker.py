"""IndicF5 (ai4bharat, MIT) worker. Run with the torch venv's python, NOT the engine's.
  python indicf5_worker.py --ref voices/<name>/ref.wav --ref-text voices/<name>/ref.txt --jobs jobs.json [--speed 1.0]
jobs.json = [{"text": "...", "out": "/path/line1.wav"}, ...]. Loads the model once; writes 24 kHz mono wavs.
Do NOT use AutoModel.from_pretrained (meta-device error): build INF5Model from the config and load safetensors."""
import argparse, json, os, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
R = "ai4bharat/IndicF5"

def _windows_audio():
    """Windows: torchaudio's loader needs FFmpeg DLLs that are not there, so read wavs with soundfile instead."""
    import torch, torchaudio
    def load_wav(path, *a, **k):
        x, sr = sf.read(path, dtype="float32", always_2d=True); return torch.from_numpy(x.T.copy()), sr
    torchaudio.load = load_wav
    torch.set_num_threads(os.cpu_count() or 4); torch.set_flush_denormal(True)   # speed only: about 7-8 s -> 4.2 s per model pass on a 4-core laptop (2026-12-25)
if os.name == "nt": _windows_audio()

def load(speed=1.0, nfe=32, cfg_strength=2.0):
    import torch
    from transformers import AutoConfig
    from transformers.dynamic_module_utils import get_class_from_dynamic_module
    from huggingface_hub import hf_hub_download
    from safetensors.torch import load_file
    cfg = AutoConfig.from_pretrained(R, trust_remote_code=True)
    cls = get_class_from_dynamic_module("model.INF5Model", R)
    cfg.speed = speed                       # IndicF5's own speed control (stretches the generated duration, not the audio)
    m = cls(cfg)
    mod = sys.modules[cls.__module__]; orig = mod.infer_process
    mod.infer_process = lambda *a, **k: orig(*a, **{**k, "nfe_step": nfe, "cfg_strength": cfg_strength})   # more steps / higher cfg = follows the text more closely
    miss = m.load_state_dict(load_file(hf_hub_download(R, "model.safetensors")), strict=False, assign=True)   # assign: use the weights straight from the file, no second copy in RAM (same numbers)
    print("loaded; missing", len(miss.missing_keys), "unexpected", len(miss.unexpected_keys), flush=True)
    return m.eval()

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--ref"); ap.add_argument("--ref-text"); ap.add_argument("--jobs"); ap.add_argument("--speed", type=float, default=1.0); ap.add_argument("--serve", action="store_true"); ap.add_argument("--nfe", type=int, default=32); ap.add_argument("--cfg", type=float, default=2.0)
    a = ap.parse_args()
    import bn_g2p
    ref_text = open(a.ref_text, encoding="utf-8").read().strip()
    m = load(a.speed, a.nfe, a.cfg)
    if a.serve:   # persistent mode for the engine: one JSON line in {"text","out"}, one line out {"ok":true}
        for line in sys.stdin:
            j = json.loads(line); text = bn_g2p.expand_numbers(j["text"]); m.config.speed = j.get("speed") or a.speed   # per-line speed (tone)
            rw, rt = j.get("ref") or a.ref, j.get("ref_text") or ref_text                                            # per-line reference clip (emotion)
            print("ref", rw, flush=True)
            w = np.asarray(m(text, ref_audio_path=rw, ref_text=rt), dtype=np.float32)
            if np.abs(w).max() > 1.5: w = w / 32768.0
            sf.write(j["out"], w, 24000); print(json.dumps({"ok": True}), flush=True)
        sys.exit(0)
    jobs = json.load(open(a.jobs, encoding="utf-8"))
    for j in jobs:
        text = bn_g2p.expand_numbers(j["text"]); m.config.speed = j.get("speed") or a.speed
        rw, rt = j.get("ref") or a.ref, j.get("ref_text") or ref_text; print("ref", rw, flush=True)
        w = m(text, ref_audio_path=rw, ref_text=rt)
        w = np.asarray(w, dtype=np.float32)
        if w.dtype.kind == "i" or np.abs(w).max() > 1.5: w = w / 32768.0
        sf.write(j["out"], w, 24000); print("wrote", j["out"], round(len(w) / 24000, 1), "s", flush=True)
