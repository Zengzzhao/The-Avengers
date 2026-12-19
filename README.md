# IRON MAN | 曼哈顿防御行动

一款用 Three.js 制作的第三人称 3D 空战游戏。你将操控钢铁侠，在曼哈顿的街道和楼宇之间穿行，击败 **13 名步兵、6 辆飞行战车和 1 头利维坦巨兽**。

## 快速开始

游戏入口是 [index.html](./index.html)，无需安装 npm 依赖或构建。请使用支持 WebGL 2 的桌面浏览器，并准备好键盘和鼠标。

如果已安装 Python 3，在仓库根目录运行以下命令即可启动本地静态服务器。

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

打开 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)，等按钮从「装甲加载中」变为「启动装甲」后点击进入战斗。结束后在终端按 `Ctrl+C` 停止服务器。

> **离线运行** 需要保留 `index.html`、`js/`、`assets/` 和 `vendor/`，通过本地 HTTP 服务器打开。游戏不依赖外部 CDN。直接双击 HTML 时，浏览器可能拦截 GLB 模型请求。

## 机甲与目标定位

默认机甲来自 [shamus 的 IRON MAN](https://sketchfab.com/3d-models/iron-man-16848ba0aa564fa1aa68f6b64c82e81f)。[iron-man.glb](./assets/iron-man.glb) 已内嵌两张 4K 贴图。模型以中立姿势绑定，移动、悬停、开火、头部瞄准与脚部推进器由游戏实时驱动。加载失败时自动切回原有的程序化机甲。

- **雷达** 位于左上角，正上方代表镜头朝向。红点代表步兵，紫色菱形代表战车，金色菱形代表巨兽。雷达会扩大范围以容纳远处的目标，底部数字代表半径。
- **屏幕标记** 显示目标距离与血条，靠近准星、受到攻击的敌人以及巨兽还会显示当前血量和最大血量。虚线代表被遮挡，边缘箭头指向视野外的敌人。
- **快速降落** 在空中按一次 `F` 加速下落，到达下方的屋顶、车顶或地面后停下。途中再次按 `F` 或按空格可中止。按住空格会重新爬升。

## 战斗与场景破坏

- **受击反馈** 随来弹方向显示红色晕影。装甲完整度降至 28% 或更低时边缘持续脉动。系统启用「减少动态效果」时会关闭受击震动和低血量脉动。
- **空中目标** 飞行战车会随玩家改变高度。巨兽沿街区上空巡游并发射三连弹，头部和各节身体共享生命值。
- **场景破坏** 手心炮命中同一辆车 2 次可引爆车辆，命中同一栋楼 6 次可使其坍塌。胸口炮可以一击摧毁它们。楼体和车辆会阻挡射击，坍塌后的瓦砾可以穿过。远景天际线是背景。
- **路面** 弹坑由焦痕、裂纹和隆起的碎石组成，不会改变地面通行高度。场景最多保留最近 128 处弹痕。重新部署会恢复街区和车辆。

## 操作指南

在主菜单或暂停界面右上角点击「按键设置」，选择操作后按下新键，菜单和战斗提示会立即更新。若新键已被占用，可换一个键或按 `Esc` 取消。点击「恢复默认」可一次还原下表中的键位。

键位按键盘物理位置记录，左右 `Shift` 通用，左右 `Ctrl` 通用。鼠标瞄准、左键手心炮和 `Esc` 暂停固定。设置保存在当前浏览器的本站数据中，若浏览器禁止保存，界面会提示改动仅本次有效。

| 操作 | 按键 | 说明 |
| --- | --- | --- |
| 移动 | `W` `A` `S` `D` | 相对镜头方向前后左右移动，按住 `Shift` 加速 |
| 跳跃与飞行 | 空格 | 轻按跳跃，按住超过 0.35 秒进入飞行，继续按住上升，松开悬停 |
| 下降 | `Ctrl` | 按住缓慢下降 |
| 快速降落 | `F` | 按一次开始，再按一次或按空格中止 |
| 敌人定位 | `V` | 在完整标记、仅雷达和关闭之间切换 |
| 瞄准 | 移动鼠标 | 转动视角，用屏幕中央的准星瞄准 |
| 手心炮 | 鼠标左键 | 按住连续射击 |
| 胸口炮 | `J` | 沿瞄准方向发射光束，可同时命中多个目标，冷却 7 秒 |
| 追踪导弹 | `K` | 自动锁定距离最近的最多 5 个目标，冷却 10 秒 |
| 声音 | `M` | 在战斗中切换静音，菜单右上角也可以切换 |
| 暂停 | `Esc` | 点击「继续战斗」返回，切换到其他窗口也会暂停 |

左上角显示击败数量，左下角显示装甲完整度和飞行高度，右下角显示武器冷却时间。击败全部 20 个目标后，屏幕会显示「任务完成」。装甲完整度降至 0% 时，点击「重新部署」可从头开始。

如果画面卡顿，可在主菜单或暂停界面的右上角将「高画质」切换为「流畅」，降低渲染分辨率并关闭动态阴影和积水倒影。

## 源码导览

[index.html](./index.html) 包含界面、街区生成、玩家装甲和战斗主循环。街区使用固定随机种子，每次加载时布局一致。

| 想调整的内容 | 在文件中搜索 |
| --- | --- |
| 默认键位、改键界面与输入状态 | [js/controls.js](./js/controls.js) |
| 城市建筑、立面和地标 | `building()`、`facade()`、`landmark()` |
| 装甲骨骼、炮口与推进器 | [js/armor.js](./js/armor.js)、`animateArmor()` |
| 雷达、屏幕方向和敌方血条 | [js/tracking.js](./js/tracking.js) |
| 快速降落与着陆反馈 | `floorBelow()`、`hardLanding()` |
| 飞行速度与跟随镜头 | `updatePlayer()`、`followCamera()` |
| 敌人出生点与追击行为 | `spawns`、`updateEnemies()` |
| 武器冷却与命中判定 | `BEAM_DELAY`、`MISSILE_DELAY`、`beam()`、`updateShots()` |
| 任务重置与每帧更新 | `resetMission()`、`tick()`、`renderer.setAnimationLoop()` |
| 音效、推力声和混音 | [js/audio.js](./js/audio.js) |
| 车辆、城市雾和积水倒影 | [js/city.js](./js/city.js) |
| 步兵、战车和巨兽的建模 | [js/invaders.js](./js/invaders.js) |
| 弹道遮挡、坍塌、碎块和烟尘 | [js/destruction.js](./js/destruction.js) |

## 部署与素材

用 GitHub Pages 发布时，将整个项目作为静态站点发布，保留目录结构及文件名大小写。所有资源使用相对路径，可在 `/The-Avengers/` 等项目子目录运行。声音由 Web Audio 在点击「启动装甲」后实时合成。

| 资源 | 来源与许可 |
| --- | --- |
| `vendor/three.r170.min.js` | [Three.js 0.170.0](https://github.com/mrdoob/three.js/tree/r170)，含 GLTFLoader、RGBELoader 和 mergeGeometries，[MIT 许可](./vendor/three.LICENSE.txt) |
| `assets/taxi.glb`、`sedan.glb`、`ambulance.glb` | [Kenney Car Kit](https://kenney.nl/assets/car-kit)，[GLB 来源](https://github.com/Papyszoo/CC0-Public-Domain-Models/tree/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models)，CC0 |
| `assets/asphalt-nor_gl.jpg`、`asphalt-rough.jpg` | [Poly Haven · Asphalt 02](https://polyhaven.com/a/asphalt_02)，1K 法线与粗糙度贴图，[CC0](https://polyhaven.com/license) |
| `assets/iron-man.glb` | [IRON MAN](https://sketchfab.com/3d-models/iron-man-16848ba0aa564fa1aa68f6b64c82e81f) by [shamus](https://sketchfab.com/consistent_models)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，[原始授权说明](./assets/iron-man.LICENSE.txt)。本项目调整了绑定姿势、骨骼轴向、尺寸与材质，合并网格并封装贴图。 |
| `assets/asphalt_02.jpg`、`brick_wall_02.jpg`、`concrete_pavement.jpg` | Poly Haven 的 [Asphalt 02](https://polyhaven.com/a/asphalt_02)、[Brick Wall 02](https://polyhaven.com/a/brick_wall_02) 和 [Concrete Pavement](https://polyhaven.com/a/concrete_pavement)，[CC0](https://polyhaven.com/license) |
| `assets/rooftop.hdr` | Poly Haven 的 [Hotel Rooftop Balcony](https://polyhaven.com/a/hotel_rooftop_balcony)，用于环境反射，[CC0](https://polyhaven.com/license) |

## 后续写实素材建议

优先选择允许在公开仓库中分发的 GLB，附上作者、下载页面及许可文件。材质最好包含基础色、法线、粗糙度和金属度贴图。分开的 glTF 需要一起保留 BIN 和贴图目录。

1. **可拆分楼宇** 首选纽约砖楼、写字楼、底层商铺和屋顶设备。按楼层或模块分开的网格方便保留坍塌效果。
2. **城市车辆** 黄色出租车、轿车、厢式车、救护车，优先选择带车窗、轮胎和独立车门的低面数版本。
3. **行道树和街道设施** 带透明叶片的悬铃木，配套消防栓、垃圾桶、路灯和交通信号灯。
4. **敌军** 带骨骼的步兵、独立战车、可分节运动的巨兽。步兵如有待机、跑动和开火动画，可直接进行动作适配。
