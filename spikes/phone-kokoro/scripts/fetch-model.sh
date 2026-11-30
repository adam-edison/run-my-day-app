#!/bin/sh
# Downloads the sherpa-onnx Kokoro models into model/ (not committed):
# kokoro-int8-en-v0_19 and kokoro-multi-lang-v1_0 (fp32, sherpa-onnx has no int8 build of v1.0).
set -e
cd "$(dirname "$0")/.."
mkdir -p model
for name in kokoro-int8-en-v0_19 kokoro-multi-lang-v1_0; do
  if [ ! -d "model/$name" ]; then
    curl -L -o model/kokoro.tar.bz2 "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/$name.tar.bz2"
    tar xjf model/kokoro.tar.bz2 -C model
    rm model/kokoro.tar.bz2
  fi
done
