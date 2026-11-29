#!/bin/sh
# Copies kokoro-js and the ONNX runtime files into public/, and downloads the Kokoro model files once,
# so the web app serves all of them itself.
set -e

MODEL=onnx-community/Kokoro-82M-v1.0-ONNX
SOURCE=https://huggingface.co/$MODEL/resolve/main
TARGET=public/hf/$MODEL/resolve/main

mkdir -p public/kokoro "$TARGET/onnx" "$TARGET/voices"

cp node_modules/kokoro-js/dist/kokoro.web.js public/kokoro/kokoro.web.js
cp node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.mjs public/kokoro/
cp node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm public/kokoro/

for FILE in config.json tokenizer.json tokenizer_config.json onnx/model_quantized.onnx onnx/model.onnx voices/af_heart.bin; do
  if [ ! -f "$TARGET/$FILE" ]; then
    curl -fL -o "$TARGET/$FILE" "$SOURCE/$FILE"
  fi
done
