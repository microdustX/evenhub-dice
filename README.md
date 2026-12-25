# Orbit Dice

[简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **English**

A hands-free dice roller for **Even Realities G2** smart glasses. Roll tabletop dice with touch controls, the phone interface, or calibrated head movements. Built with TypeScript, Vite and the Even Hub SDK, with a shared physics model for the phone and glasses.

> **Status:** v0.1.0 submitted to Even Hub for review on 25 Dec 2026. Simulator validation completed; physical-device validation is still pending. Head-motion control is experimental.

## Screenshots

<p align="center">
  <img src="docs/screenshots/phone-d6.png" width="34%" alt="Phone interface showing four D6 dice and a total of 16" />
  <img src="docs/screenshots/phone-d100.png" width="34%" alt="Phone interface showing percentile dice and a total of 68" />
</p>

| D6 × 4 | D20 |
| --- | --- |
| ![Four pip dice on the glasses](docs/screenshots/glasses-d6.png) | ![D20 on the glasses](docs/screenshots/glasses-d20.png) |
| **D100** | **Dice selector** |
| ![Percentile dice on the glasses](docs/screenshots/glasses-d100.png) | ![Glasses dice selector](docs/screenshots/glasses-menu.png) |

Actual screenshots captured from the official Even Hub simulator; the 576 × 288 HUD PNGs retain their original transparency. Japanese phone UI shown here. These are not photographs of physical glasses.

## Features

- **Complete dice set:** D4, pip and numbered D6, D8, D10, D12, D20 and percentile D100.
- **Multiple dice:** pip D6 supports 1–4 by default and 1–6 with More dice enabled. All other dice types support 1–4 with More dice enabled, except D100, which always uses a fixed pair of ten-sided dice.
- **Motion and touch controls:** guided head-motion calibration, independent axis reversal, three sensitivity presets, touch gestures, and phone fallback.
- **Animated rolling:** lightweight 3D projection, custom vector glyphs, 2D collisions, gradual deceleration and settling.
- **Random results:** rejection sampling with Web Crypto; each result is sampled before animation. Continuation of the roll does not change the result.
- **Local-first:** English, Chinese and Japanese; recent eight results per dice mode/count during the session; settings stored on-device. No required external account, server, API key or app network permission.

## Controls

1. On the glasses, swipe to roll; tap while stopped to open the dice selector, swipe to change and tap to confirm. Double-tap closes a submenu or opens the system exit dialog at the root.
2. The phone interface provides roll, dice type, count, recent results, language and settings.
3. For experimental head gestures, open **Calibrate head motion**. Follow the three prompts: hold still facing forward, turn right and return, then nod down and return. Confirm each step. Use touch controls if IMU data is unavailable.

## Supported dice

| Dice | Default count | More dice enabled | Result |
| --- | ---: | ---: | --- |
| D4 | 1 | 1–4 | 1–4 per die |
| D6 (pips) | 1–4 | 1–6 | 1–6 per die |
| D6 (numbers), D8, D10, D12, D20 | 1 | 1–4 | 1–N per die |
| D100 | 2 (fixed) | 2 (fixed) | 1–100; 00 + 0 = 100 |

## Development

Use Node.js 24 LTS (recommended) and npm. The SDK, CLI and simulator versions are pinned in the lockfile.

```sh
npm ci
npm run check     # TypeScript type-check
npm test          # 39 automated tests
npm run build     # Build the browser app
npm run pack      # Create orbit-dice.ehpk
```

Start the development server and simulator in separate terminals:

```sh
npm run dev       # http://127.0.0.1:5175
npm run simulate  # Official simulator; automation port 9898
```

For the automated simulator smoke test, start with a fresh simulator in default dice mode with **More dice** disabled, then run `npm run test:sim` in a third terminal. Do not interact during the test.

## Implementation

```text
src/
  main.ts            Phone UI, SDK bridge, rendering schedule and input
  motion.ts          IMU calibration and gesture detection
  dice.ts            Unbiased random result generation
  canvas.ts          Canvas drawing adapter
  frame-encoding.ts  16-level grayscale quantization and dirty-tile hash
  core/
    cube.ts          Polyhedron geometry and face data
    physics.ts       Rolling, collisions and result settling
    draw.ts          Vector projection and rendering
    menu.ts          Dice selection and count rules
    direction.ts     Direction helpers
tests/               Unit tests for random draws, physics, IMU and menus
scripts/smoke.mjs    Official simulator interaction smoke test
docs/screenshots/    Actual simulator captures
app.json             Even Hub manifest (en, zh, ja)
```

The phone and glasses share one state. Physics advances at a nominal 20 ms interval. The 576 × 240 HUD region is divided into four 288 × 120 image tiles, with the remaining 48 px used for status and results. Frames are quantized, hashed and coalesced; only changed tiles are sent sequentially. This minimizes unnecessary updates without claiming a particular real-device frame rate.

## Validation and limitations

- TypeScript and 39 automated tests passed, including geometry, collision, random-result consistency and synthetic IMU cases.
- Official simulator interaction verified D6 (multiple dice), D20 and D100, as shown above.
- Physical G2/R1 behavior, IMU units and axes, motion-trigger thresholds, Bluetooth rendering speed, and background/lock-screen behavior still require hardware verification. The simulator is not a hardware emulator.

## Privacy and attribution

Motion samples are processed locally. Calibration and settings are retained in local storage; recent dice results remain in memory. The app does not send those data to an external server. No account, analytics or advertising is implemented by the app.

This is the independent Even Hub port of [rayneo-dice](https://github.com/microdustX/rayneo-dice). The official [Even Hub templates](https://github.com/even-realities/evenhub-templates) and SDK provide the platform integration. See [third-party notices](THIRD_PARTY_NOTICES.md) for attribution. The author's original application code remains subject to the author's rights; the third-party notice is not a license grant for the entire project.

[Even Hub developer documentation](https://hub.evenrealities.com/docs/get-started/overview) · [Device APIs](https://hub.evenrealities.com/docs/build/device-apis) · [Submission guidelines](https://hub.evenrealities.com/docs/ship/app-submission)
