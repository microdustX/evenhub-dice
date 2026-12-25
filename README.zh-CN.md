# 随动掷骰子 · Orbit Dice

**简体中文** · [日本語](README.ja.md) · [English](README.md)

[![CI](https://github.com/microdustX/evenhub-dice/actions/workflows/ci.yml/badge.svg)](https://github.com/microdustX/evenhub-dice/actions/workflows/ci.yml)

面向 **Even Realities G2** 智能眼镜的桌游多面骰工具。通过镜腿触控、手机界面或校准后的头部动作投骰。基于 TypeScript、Vite 和 Even Hub SDK，手机端与眼镜端共享同一个物理状态。

## 实际截图

<p align="center">
  <img src="docs/screenshots/phone-d6.png" width="43%" alt="手机端四颗 D6，点数合计 16" />
  <img src="docs/screenshots/phone-d100.png" width="43%" alt="手机端百分骰 D100，结果 68" />
</p>

| 普通 D6 × 4 | D20 |
| --- | --- |
| ![眼镜端四颗普通骰](docs/screenshots/glasses-d6.png) | ![眼镜端 D20](docs/screenshots/glasses-d20.png) |
| **百分骰 D100** | **眼镜端选骰菜单** |
| ![眼镜端百分骰](docs/screenshots/glasses-d100.png) | ![选骰菜单](docs/screenshots/glasses-menu.png) |

Even Hub 模拟器中的手机与眼镜端效果。

## 功能亮点

- 支持 D4、D6 普通点阵及数字线框版、D8、D10、D12、D20、D100。
- 可通过眼镜轮盘菜单或手机界面选择骰型与颗数。
- 支持头动方向校准、左右及上下独立反转、三档灵敏度；没有 IMU 时可使用触控和手机操作。
- 轻量 3D 矢量投影、2D 碰撞、滚动减速和落正结算；使用 Web Crypto 拒绝采样产生均匀随机值，动画与续投不改变已抽取的点数。
- 支持中、英、日三语界面，按骰型和颗数保留本次会话最近 8 次结果，本地存储设置；应用无需外部账号、API Key、服务器或联网权限。

## 使用方法

1. 镜腿滑动投骰，停稳后轻点打开骰型轮盘，滑动切换、轻点确认；双击关闭子菜单或在主界面调用系统退出确认。
2. 手机端支持选择骰型与数量、直接投骰、查看历史与设置。
3. 如需体验头动投骰，在设置中选择「校准头动」，依次平视静止、向右转头回正、低头回正，并在每一步按提示确认。若 IMU 无数据，仍可用触控。

| 骰型 | 默认颗数 | 开启更多骰子 | 点数 |
| --- | ---: | ---: | --- |
| D4 | 1 | 1–4 | 每颗 1–4 |
| 普通 D6 | 1–4 | 1–6 | 每颗 1–6 |
| 数字 D6、D8、D10、D12、D20 | 1 | 1–4 | 每颗 1–N |
| D100 | 固定 2 | 固定 2 | 1–100（00+0=100） |

## 本地开发与测试

推荐 Node.js 24 LTS，使用 npm 安装锁定版本的 SDK、CLI 和模拟器。

```sh
npm ci
npm run check     # TypeScript 类型检查
npm test          # 运行自动化测试
npm run build     # 构建网页应用
npm run pack      # 输出 orbit-dice.ehpk
```

分别在两个终端运行：

```sh
npm run dev       # http://127.0.0.1:5175
npm run simulate  # 官方模拟器，自动化端口 9898
```

第三个终端运行 `npm run test:sim` 前，应重新启动模拟器并使用默认骰型，关闭「更多骰子」，测试期间不要手动操作。

## 项目结构与实现

| 路径 | 用途 |
| --- | --- |
| `src/main.ts` | 双端界面、SDK 生命周期、事件与帧调度 |
| `src/motion.ts` | IMU 方向校准与动作检测 |
| `src/dice.ts` | 随机点数 |
| `src/core/` | 多面体几何、物理、字形、菜单与方向 |
| `src/canvas.ts` | Canvas 绘制适配器 |
| `src/frame-encoding.ts` | 16 级灰度量化与图块变化检测 |
| `tests/`、`scripts/smoke.mjs` | 自动化及模拟器测试 |
| `docs/screenshots/` | 实际截图 |
| `app.json` | Even Hub 清单，声明中英日三种语言 |

手机与眼镜使用同一份物理状态；物理循环标称 20ms。眼镜 576 × 240 渲染区域分为四块 288 × 120 图块，底部 48 像素显示点数和提示。对图块进行灰度量化、变化检测，串行发送必要更新且合并过时帧。

## 测试

[GitHub Actions](https://github.com/microdustX/evenhub-dice/actions) 自动运行类型检查、单元测试与生产构建。模拟器覆盖范围及实机兼容性检查见 [验证说明](docs/VALIDATION.md#简体中文)。

## 隐私与来源

本地处理动作传感器数据，保存校准及偏好设置，近期结果仅驻留于内存；不向外部服务发送上述数据。应用不实现登录、广告或数据分析。

本项目为 [雷鸟独立版本](https://github.com/microdustX/rayneo-dice) 的 Even Hub 移植版。使用官方 [Even Hub 模板](https://github.com/even-realities/evenhub-templates) 与 SDK，第三方许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。原创应用代码 © microdustX，第三方许可与署名详见上述文档。

[Even Hub 开发文档](https://hub.evenrealities.com/docs/get-started/overview) · [设备 API](https://hub.evenrealities.com/docs/build/device-apis) · [上架规范](https://hub.evenrealities.com/docs/ship/app-submission)
