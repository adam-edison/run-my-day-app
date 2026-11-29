#!/bin/sh
# Downloads the sherpa-onnx Kokoro int8 English model into model/ (not committed).
set -e
cd "$(dirname "$0")/.."
mkdir -p model
curl -L -o model/kokoro.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-en-v0_19.tar.bz2
tar xjf model/kokoro.tar.bz2 -C model
rm model/kokoro.tar.bz2
