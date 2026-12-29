# Titan_Clean_02 原始资源包

五个分卷是原 ZIP 的连续字节。前四份各 80 MiB，最后一份 75,335,723 字节。游戏直接读取项目中的 `assets/thanos/`，无需还原原包。

在仓库根目录运行以下命令（Python 3.7 或更新版本，无第三方依赖）。

```powershell
python archive/Titan_Clean_02/parts.py
```

脚本按编号拼接，逐卷校验 SHA-256，再校验整包大小和 SHA-256。成功后在此目录生成 `Titan_Clean_02.zip`（410,880,043 字节）。如已有同名文件，使用 `--output` 指定新路径。解压后从 `00_资源清单.html` 浏览原始动作、特效和拟音。

原始模型由 [JonnyMANSON](https://sketchfab.com/3d-models/thanos-4k-retextured-33a76fa5ad654715acc2eef792f6832a) 制作，响指预览中的钢铁侠由 [shamus](https://sketchfab.com/3d-models/iron-man-16848ba0aa564fa1aa68f6b64c82e81f) 制作，均为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。改编、环境与 Three.js 的署名详见原包 README 和许可证。
