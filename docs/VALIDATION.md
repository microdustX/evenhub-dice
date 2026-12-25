# Validation / 验证说明 / 検証

## English

The type-check, 39 automated tests and production build pass in GitHub Actions. Automated tests cover geometry, collision and settling, random-result consistency, dice counts, grayscale encoding and synthetic IMU input. The official Even Hub simulator provides touch-input and display validation, including the multiple-D6, D20 and D100 screenshots in the README.

Head-motion control is experimental. Physical G2/R1 testing has not yet been performed; evaluate actual IMU sampling units and axes, unintended triggers, Bluetooth update latency, device readability, and background/lock-screen lifecycle before relying on hardware behavior. The phone and touch controls provide an alternative if motion data is unavailable.

## 简体中文

GitHub Actions 中的 TypeScript 类型检查、39 项自动化测试和生产构建均通过。测试覆盖几何、碰撞与落正、随机结果一致性、骰子数量、灰度编码及模拟 IMU 输入。README 截图来自官方 Even Hub 模拟器，验证了多颗 D6、D20、D100 等投骰结果和触控交互。

头动操作为实验性功能。目前未进行 G2/R1 实机测试；应在实机上验证传感器单位与轴向、误触发、蓝牙刷新延迟、显示清晰度以及锁屏与后台生命周期。IMU 不可用时可通过手机与触控操作。

## 日本語

GitHub Actions で TypeScript の型チェック、39 件の自動テスト、ビルドが成功しています。多面体の形状、衝突と着地、乱数の一貫性、ダイスの個数、グレースケール処理、模擬 IMU 入力をテストしています。README の画面は公式 Even Hub シミュレーターで取得したもので、複数の D6、D20、D100 の出目とタッチ操作を確認できています。

頭の動きによる操作は実験的な機能です。G2/R1 の実機検証は未実施のため、IMU の単位と軸、誤検知、Bluetooth の更新遅延、視認性、ロック画面・バックグラウンド時の挙動を確認する必要があります。IMU が利用できない場合はタッチ操作またはスマートフォンを使用できます。
