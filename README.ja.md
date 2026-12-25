# Orbit Dice · 体感ダイス

[简体中文](README.zh-CN.md) · **日本語** · [English](README.md)

[![CI](https://github.com/microdustX/evenhub-dice/actions/workflows/ci.yml/badge.svg)](https://github.com/microdustX/evenhub-dice/actions/workflows/ci.yml)

**Even Realities G2** 向けのテーブルゲーム用ダイスツールです。グラスのタッチ操作、スマートフォン、またはキャリブレーション後の頭の動きでダイスを振れます。TypeScript、Vite、Even Hub SDK を使用し、スマートフォンとグラスで同じ物理シミュレーションの状態を共有します。

## スクリーンショット

<p align="center">
  <img src="docs/screenshots/phone-d6.png" width="43%" alt="スマートフォン画面、D6を4個振った結果は16" />
  <img src="docs/screenshots/phone-d100.png" width="43%" alt="スマートフォン画面、D100の結果は68" />
</p>

| 6面ダイス × 4 | D20 |
| --- | --- |
| ![グラス画面の6面ダイス](docs/screenshots/glasses-d6.png) | ![グラス画面のD20](docs/screenshots/glasses-d20.png) |
| **D100（パーセンタイルダイス）** | **ダイス選択メニュー** |
| ![グラス画面のD100](docs/screenshots/glasses-d100.png) | ![グラスでダイスを選択](docs/screenshots/glasses-menu.png) |

Even Hub シミュレーターで表示したスマートフォンとグラスの画面。

## 特徴

- **多面ダイス：** D4、D6（ドット版・数字版）、D8、D10、D12、D20、D100。
- **ダイス選択：** グラスの選択メニューとスマートフォンの両方から、ダイスの種類・個数を指定できます。
- **体感操作：** 頭の動きのキャリブレーション、左右・上下の反転、3 段階の感度。IMU を利用できない場合はタッチ・スマートフォン操作に切り替え可能。
- **描画と物理：** 軽量な 3D ベクトル投影、2D 衝突、減速と着地。Web Crypto の棄却サンプリングで結果を決め、追加の動きによって抽選済みの結果を変更しません。
- **オフライン：** 日本語・中国語・英語対応。セッション中はダイスタイプ・個数ごとに直近 8 件の結果を保持し、設定は端末内で保存します。外部アカウント、サーバー、API キー、ネットワーク権限は不要です。

## 操作方法

1. グラスのタッチパッドでスワイプするとダイスを振れます。停止中にタップすると選択メニューが開き、スワイプで選択、タップで確定します。ダブルタップでサブメニューを閉じるか、メイン画面ではシステムの終了確認を開きます。
2. スマートフォンからはダイスの種類、個数、ダイスを振る操作、履歴、設定を操作できます。
3. 頭の動きで振るには、設定でキャリブレーションを選択し、正面を向いて静止、右を向いて戻し、下を向いて戻す手順を確認しながら実行してください。各ステップを確認して調整します。

| ダイス | 通常 | ダイス追加 | 出目 |
| --- | ---: | ---: | --- |
| D4 | 1 | 1〜4 | 1〜4 |
| ドット版 D6 | 1〜4 | 1〜6 | 1〜6 |
| 数字版 D6、D8、D10、D12、D20 | 1 | 1〜4 | 各 1〜N |
| D100 | 固定 2 | 固定 2 | 1〜100（00+0=100） |

## 開発・ビルド

Node.js 24 LTS を推奨します。SDK、CLI、シミュレーターのバージョンはロックファイルで固定しています。

```sh
npm ci
npm run check     # TypeScript の型チェック
npm test          # 自動テスト
npm run build     # Web アプリのビルド
npm run pack      # orbit-dice.ehpk を作成
```

別々のターミナルで実行します。

```sh
npm run dev       # http://127.0.0.1:5175
npm run simulate  # 公式シミュレーター、ポート9898
```

シミュレーターの自動スモークテストは、新しく起動したシミュレーターを初期のダイスモードにし、「ダイス追加」をオフにしてから `npm run test:sim` を実行してください。テスト中の手動操作は避けてください。

## プロジェクト構成

| パス | 役割 |
| --- | --- |
| `src/main.ts` | 画面・SDK 接続・イベント・描画スケジューリング |
| `src/motion.ts` | IMU キャリブレーションと動作判定 |
| `src/dice.ts` | 乱数による出目の決定 |
| `src/core/` | 多面体、衝突、物理、描画、メニュー、方向 |
| `src/canvas.ts` | Canvas アダプター |
| `src/frame-encoding.ts` | 16階調量子化とタイル変更検出 |
| `tests/`・`scripts/smoke.mjs` | 自動テスト・シミュレーターの確認 |
| `docs/screenshots/` | シミュレーターから取得した実画面 |
| `app.json` | Even Hub マニフェスト（英・中・日） |

物理計算は20ミリ秒周期を目安に実行します。グラスの 576 × 240 の描画領域を 288 × 120 の4タイルに分割し、下部48ピクセルはステータス・結果の表示に使用します。階調の量子化とハッシュを利用し、必要なタイルのみ順次送信し、古い中間フレームを統合します。

## テスト

[GitHub Actions](https://github.com/microdustX/evenhub-dice/actions) で型チェック、単体テスト、ビルドを自動実行します。シミュレーターの検証範囲と実機の互換性確認項目は [検証ドキュメント](docs/VALIDATION.md#日本語) を参照してください。

## プライバシーと出典

動作センサーのデータを端末内で処理し、キャリブレーションと設定をローカルストレージに保存します。直近の結果はメモリ内のみです。これらを外部サーバーに送信せず、アプリ独自のログイン、分析、広告機能はありません。

[RayNeo 版](https://github.com/microdustX/rayneo-dice) からの独立した移植プロジェクトです。[Even Hub 公式テンプレート](https://github.com/even-realities/evenhub-templates) と SDK を利用しています。第三者ライセンスは [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) を参照してください。オリジナルのアプリコード © microdustX。第三者のライセンス・著作権表示は上記の文書に記載しています。

[Even Hub 開発ドキュメント](https://hub.evenrealities.com/docs/get-started/overview) · [デバイス API](https://hub.evenrealities.com/docs/build/device-apis) · [審査・公開ガイド](https://hub.evenrealities.com/docs/ship/app-submission)
