# IRON MAN | 曼哈顿防御行动

一款用 Three.js 制作的第三人称 3D 空战游戏。你将操控钢铁侠，在曼哈顿的街道和楼宇之间穿行，击败 **13 名步兵、6 辆飞行战车和 1 头利维坦巨兽**，最后迎战拥有六颗无限宝石的灭霸。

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

- **脱战修复** 连续 4 秒没有开火、也没有受到伤害，钢铁侠会每秒恢复 20 点装甲，直至满血。左下角显示修复倒计时，开始恢复时血条变绿。开火或受伤会重新计时。移动、飞行和队友攻击不会打断修复。暂停和时间冻结期间，修复计时也会暂停。
- **受击反馈** 随来弹方向显示红色晕影。装甲完整度降至 28% 或更低时边缘持续脉动。系统启用「减少动态效果」时会关闭受击震动和低血量脉动。
- **街区地标** 从出生点沿主街向前，左边是有钟面和拱窗的车站，右前方的高塔带有悬挑停机坪。周边街区还分布着退台办公楼和带弧形玻璃顶的高层建筑。
- **敌人** 步兵 75 点生命，飞行战车 100 点，巨兽 1,100 点。敌人会预判玩家移动方向，紫光提示即将射击。
- **巨兽追击** 巨兽转向追踪玩家，橙红闪光后沿锁定方向冲锋。头部和脊节共享生命，半血后飞行和射击加快，三发齐射变成五发。头部、翼尖和身体撞上建筑时会撞塌楼体。看到蓄力提示后向侧面加速，可以引导巨兽冲向建筑。
- **击败与坠落** 骑手与战车分离下坠，巨兽分节爆炸。敌人和残骸会翻滚、碰撞和反弹，落在街面、车顶或屋顶上，支撑物损毁后继续下落。
- **行人** 沿人行道活动，在爆炸、坍塌或快速降落时跑开。行人不参与战斗，不会被导弹锁定。
- **场景破坏** 手心炮命中同一辆车 2 次可引爆车辆，命中同一栋楼 6 次可使其坍塌。胸口炮可以一击摧毁它们。楼体按受击面分段向街道两侧倾倒。断墙、钢筋和楼板留在落点，玩家可以穿过这些碎块。楼体和车辆在摧毁前会阻挡射击。远景天际线是背景。
- **路面** 弹坑由焦痕、裂纹和隆起的碎石组成，不会改变地面通行高度。场景最多保留最近 128 处弹痕。重新部署会恢复街区、车辆与行人，并清除残骸。

## 最终战

首波 20 个目标全部击败后，装甲恢复至 100%，武器冷却清零。灭霸从蓝色传送门入场，生命值为 3,600。在生命降至 65% 和 30% 时进入下一阶段，移动加快，施法和齐射间隔缩短。屏幕上方显示阶段、血量、当前宝石和倒计时，雷达上的大号金色菱形指向真身。

**美国队长** 在最终战自动加入，雷达上的绿色星标指示他的位置，左下角显示武器状态。他会跟随钢铁侠换位，交替投掷盾牌和雷神之锤，命中分别造成 45 点和 75 点伤害。武器击中灭霸或撞到障碍物后自动飞回手中。队长的攻击也能帮助打断时间回溯。他不占用敌方目标名额，无需玩家操控。

**原地复活** 每局仅在灭霸战中可用一次。首次阵亡后点击「原地复活」，装甲恢复至 100%，武器冷却清零，空中复活时自动悬停。灭霸保留当前血量和阶段，街区破坏也会保留。复活会清除敌弹、幻象和持续技能，灭霸在 3 秒后恢复攻击。再次阵亡后点击「重新部署」从首波开始。

| 宝石 | 攻击方式 | 应对方法 |
| --- | --- | --- |
| 蓝 · 空间 | 通过成对的传送门瞬移，出门时齐射 | 观察另一扇门，提前横移 |
| 黄 · 心灵 | 在黄圈内造成伤害并眩晕 0.95 秒 | 加速离开范围或升空 |
| 红 · 现实 | 两个幻象交替开火，战场上出现持续 6 秒的伤害区域 | 避开红色裂隙，按雷达追踪真身 |
| 紫 · 力量 | 沿指示线发射激光，终点产生范围爆炸 | 同时离开光束和爆心，掩体可能被摧毁 |
| 绿 · 时间 | 冻结玩家和弹道 1.1 秒，按约 4 秒前的血量回溯，最多回血 3 次，每次上限 275 点 | 蓄力期间累计造成 150 点伤害可打断，可配合胸口炮和手心炮 |
| 橙 · 灵魂 | 命中后按实际伤害的 6 倍恢复生命 | 在橙色冲击抵达前飞出标记范围 |

击败第 14 个目标时，游戏开始预载灭霸和美国队长。如果出现加载提示，请确认使用 HTTP 打开，且保留了 `assets/thanos.glb` 和 `assets/captain.glb`。队长加载失败时会单独重试，最终战仍会继续。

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

左上角显示击败数量，左下角显示装甲完整度和飞行高度，右下角显示武器冷却时间。击败第 21 个目标灭霸后，屏幕会显示「灭霸已击败 · 任务完成」。首波阵亡或用完复活机会后，点击「重新部署」可从头开始。

如果画面卡顿，可在主菜单或暂停界面的右上角将「高画质」切换为「流畅」，降低渲染分辨率并关闭动态阴影和积水倒影。

## 源码导览

[index.html](./index.html) 包含界面、街区生成、玩家装甲和战斗主循环。街区使用固定随机种子，每次加载时布局一致。

| 想调整的内容 | 在文件中搜索 |
| --- | --- |
| 默认键位、改键界面与输入状态 | [js/controls.js](./js/controls.js) |
| 城市建筑、立面和地标 | `building()`、`facade()`、[js/architecture.js](./js/architecture.js) |
| 装甲骨骼、炮口与推进器 | [js/armor.js](./js/armor.js)、`animateArmor()` |
| 雷达、屏幕方向和敌方血条 | [js/tracking.js](./js/tracking.js) |
| 快速降落与着陆反馈 | `floorBelow()`、`hardLanding()` |
| 飞行速度与跟随镜头 | `updatePlayer()`、`followCamera()` |
| 敌人出生点、巨兽追踪和冲锋 | `spawns`、[js/combat.js](./js/combat.js) |
| 灭霸骨骼、幻象、六颗宝石与阶段切换 | [js/thanos.js](./js/thanos.js)、[js/finale.js](./js/finale.js) |
| 美国队长的跟随、投掷和召回 | [js/captain.js](./js/captain.js) |
| 装甲修复延迟与恢复速度 | `REPAIR_DELAY`、`REPAIR_RATE`、`repairArmor()` |
| 爆炸、坠落和地面碰撞 | [js/wreckage.js](./js/wreckage.js) |
| 路人行走与避险 | [js/pedestrians.js](./js/pedestrians.js) |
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
| `assets/captain.glb` | [Avengers - Endgame](https://sketchfab.com/3d-models/avengers-endgame-df0ab2d8550b430e96819e1d3967bdcf) by [Veysel Gök](https://sketchfab.com/veysel.gok.vg)，原文件元数据标注 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。提取队长、盾牌、雷神之锤及相应贴图，调整尺寸、材质和武器旋转中心，新增躯干与手臂骨骼和蒙皮。 |
| `vendor/three.r170.min.js` | [Three.js 0.170.0](https://github.com/mrdoob/three.js/tree/r170)，含 GLTFLoader、RGBELoader 和 mergeGeometries，[MIT 许可](./vendor/three.LICENSE.txt) |
| `assets/taxi.glb`、`sedan.glb`、`ambulance.glb` | [Kenney Car Kit](https://kenney.nl/assets/car-kit)，[GLB 来源](https://github.com/Papyszoo/CC0-Public-Domain-Models/tree/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models)，CC0 |
| `assets/asphalt-nor_gl.jpg`、`asphalt-rough.jpg` | [Poly Haven · Asphalt 02](https://polyhaven.com/a/asphalt_02)，1K 法线与粗糙度贴图，[CC0](https://polyhaven.com/license) |
| `assets/thanos.glb` | [Thanos 4K Retextured](https://sketchfab.com/3d-models/thanos-4k-retextured-33a76fa5ad654715acc2eef792f6832a) by [JonnyMANSON](https://sketchfab.com/JonnyMANSON)，原文件元数据标注 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。项目副本将旧版高光材质转换为金属度与粗糙度材质，保留骨骼、贴图和落败动画，游戏中调整尺寸与施法姿势。 |
| `assets/iron-man.glb` | [IRON MAN](https://sketchfab.com/3d-models/iron-man-16848ba0aa564fa1aa68f6b64c82e81f) by [shamus](https://sketchfab.com/consistent_models)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，[原始授权说明](./assets/iron-man.LICENSE.txt)。本项目调整了绑定姿势、骨骼轴向、尺寸与材质，合并网格并封装贴图。 |
| `assets/asphalt_02.jpg`、`brick_wall_02.jpg`、`concrete_pavement.jpg` | Poly Haven 的 [Asphalt 02](https://polyhaven.com/a/asphalt_02)、[Brick Wall 02](https://polyhaven.com/a/brick_wall_02) 和 [Concrete Pavement](https://polyhaven.com/a/concrete_pavement)，[CC0](https://polyhaven.com/license) |
| `assets/rooftop.hdr` | Poly Haven 的 [Hotel Rooftop Balcony](https://polyhaven.com/a/hotel_rooftop_balcony)，用于环境反射，[CC0](https://polyhaven.com/license) |

## 后续写实素材建议

优先选择允许在公开仓库中分发的 GLB，附上作者、下载页面及许可文件。材质最好包含基础色、法线、粗糙度和金属度贴图。分开的 glTF 需要一起保留 BIN 和贴图目录。

1. **可拆分楼宇** 首选纽约砖楼、写字楼、底层商铺和屋顶设备。按楼层或模块分开的网格方便保留坍塌效果。
2. **城市车辆** 黄色出租车、轿车、厢式车、救护车，优先选择带车窗、轮胎和独立车门的低面数版本。
3. **行道树和街道设施** 带透明叶片的悬铃木，配套消防栓、垃圾桶、路灯和交通信号灯。
4. **敌军** 带骨骼的步兵、独立战车、可分节运动的巨兽。步兵如有待机、跑动和开火动画，可直接进行动作适配。
