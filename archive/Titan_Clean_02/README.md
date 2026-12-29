# Titan_Clean_02 原始资源包

五个分卷已合并为项目外的 `../Titan_Clean_02.zip`（相对项目根目录）。已核对各分卷、整包 SHA-256 和 ZIP 内 283 个条目。游戏运行只需要项目内的 `assets/thanos/`。迁移开发环境时，请另行携带原包。

- 大小为 410,880,043 字节。
- SHA-256 为 `a60e7a4302dc84bc274262d2ec9b6fef613ad58fe7601acf54047a7e6509c75b`。
- 解压后可从 `00_资源清单.html` 浏览原始动作、特效和拟音。
- `manifest.json` 和 `parts.py` 保留供核对旧分卷，使用完整 ZIP 无需运行脚本。

若仅有 Git 仓库，可在项目根目录运行以下命令，从历史提交恢复原始分卷到独立目录并校验合并。需要 Python 3 和完整的历史提交。

```bash
git worktree add --detach ../titan-source da347f3d880b56b9408b8f10f9521d5f30c61563
python3 ../titan-source/archive/Titan_Clean_02/parts.py --output ../Titan_Clean_02.zip
```

原始模型由 [JonnyMANSON](https://sketchfab.com/3d-models/thanos-4k-retextured-33a76fa5ad654715acc2eef792f6832a) 制作，响指预览中的钢铁侠由 [shamus](https://sketchfab.com/3d-models/iron-man-16848ba0aa564fa1aa68f6b64c82e81f) 制作，均为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。改编、环境与 Three.js 的署名详见原包 README 和许可证。
