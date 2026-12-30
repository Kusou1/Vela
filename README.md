# Vela

为实时视觉作品开发的美术调试工具。第一轮用 Vision 的白鹰验证参数快照。

## 设计边界

原生 JavaScript 核心负责读取、订阅、写回参数和管理快照。可选界面使用 React JSX 和 SCSS。宿主作品负责相机、时间、随机种子和实际渲染，核心无需依赖 Three.js。

## 第一次对照

1. 在翼尖展开时暂停，锁住机位、振翅相位与随机种子，保存 A。
2. 改变色块尺度、翼缘拖尾与配色，保存 B。
3. 切换遮罩和成片，确认 A/B 只改变外观。
4. 刷新后恢复 A，检查墨纹位置，再继续播放。

## 本地准备

使用 Node.js 22.22.2 和 npm 10。克隆后在仓库根目录运行以下命令。

```sh
npm ci
npm ls --depth=0
```

## 在 Vision 中调试

当前由同级 Vision 的开发服务器加载 src/Panel.jsx。进入 Vision 运行 `npm run dev -- --port 5310`，打开右上角 Vela。生产构建移除面板。

src/snapshots.js 提供独立的本地存储接口。面板接收宿主 store、storageKey、参数列表 controls 与视图列表 views。controls 支持字符串键名（默认 0–1）或带 key 的描述对象。group 和 label 定义分组和展示名，min、max、step 定义滑杆范围和步进，type 为 color 时展示十六进制色标。legacyKey 可指定旧快照中对应的参数名，legacyValue 可指定旧快照缺少该字段时的回退值。

`hidden: true` 隐藏当前模式用不到的控件，并在匹配色板时跳过这些控件。隐藏的参数仍参与 A/B 对照和 Reset。

`type: 'select'` 用 `options` 对象定义下拉选项，键是写入 store 的字符串，值为显示名。镜头进度等只随整帧保存的字段可标记 `frameOnly: true`。Look 和 Reset 保持这些字段不变，Restore 按快照恢复。

色标可通过 `alphaKey` 绑定独立的不透明度参数。例如 `{ type: 'color', key: 'mint', alphaKey: 'mintAlpha' }` 对应宿主的十六进制颜色和 0–1 数值。色标左半显示原色，右半在棋盘格上预览透明度。快照缺少此通道时使用宿主初始值。

宿主可传入可选的 `palettes` 对象。每个键是色板名，值是按控件 key 存放十六进制颜色的对象。只有包含全部可见的 `type: 'color'` 控件的色板才会显示在 View 下方。切换色板只写颜色，保留独立的 Alpha 和其他参数。手调颜色后切到预设，Custom 可找回上一次自选的颜色。关闭面板会清除这份临时记录，需要保留时用 Save 存入 A/B。

拖动控件时保持当前播放状态。Reset 用 store.getInitialState() 还原外观参数。Save 暂停并保存，Look 仅切换外观，Restore 恢复完整状态并回到合成视图。
