$ErrorActionPreference = 'Stop'

stellar contract build `
  --manifest-path contracts\Cargo.toml `
  --out-dir target\wasm
