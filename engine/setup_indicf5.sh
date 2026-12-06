#!/usr/bin/env bash
# One-time setup of the free local Bangla voice (IndicF5, MIT) on a fresh machine. CPU is enough; ~6 GB disk, ~10 min.
# Needs: python3.11+, internet to PyPI, GitHub and Hugging Face (the IndicF5 repo is gated: your HF token must have access).
set -e
python3 -m venv ~/indicf5-venv
P=~/indicf5-venv/bin/pip
$P install -q torch torchaudio                                             # from PyPI (download.pytorch.org may be blocked)
$P install -q "git+https://github.com/ai4bharat/IndicF5.git" torchcodec soundfile
$P install -q "numpy>=2.1,<2.4" "transformers>=4.50,<5" "huggingface_hub<1.0" "datasets<4" safetensors scipy   # IndicF5 pins numpy 1.26: re-pin after
$P install -q faster-whisper librosa                                 # talk.py speech recognition (Whisper turbo, int8, ~2.2 GB RAM) and bn_qa.py (take checker)
~/indicf5-venv/bin/python -c "import torch,transformers,numpy;print('IndicF5 env OK',torch.__version__,transformers.__version__,numpy.__version__)"
echo "Now set config.json: indicf5_python = $HOME/indicf5-venv/bin/python (already the default path)."
