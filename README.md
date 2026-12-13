# 星愿圣诞树 · Starlit Christmas Tree

张开手掌，圣诞树会散成一片星河。握拳，星光又落回枝头。你还可以挂照片、写心愿，把雪夜里的这一刻存成一张贺卡。

**[下载离线体验包（ZIP）](https://github.com/AByteRookie/starlit-christmas-tree/releases/download/v1.0.0/starlit-christmas-tree-v1.0.0.zip)** · [单独下载 HTML](https://github.com/AByteRookie/starlit-christmas-tree/releases/download/v1.0.0/starlit-christmas-tree.html) · [所有版本](https://github.com/AByteRookie/starlit-christmas-tree/releases)

![星愿圣诞树的桌面预览，树顶的金星、环绕松枝的灯带和礼盒映着雪夜的极光](docs/preview.png)

## 开始体验

下载上方体验包并解压，用新版 Chrome 或 Edge 打开 `星愿圣诞树.html`。模型、字体与背景均已内嵌，无需安装 Node.js，断网也能玩。建议打开浏览器图形加速，设备需支持 WebGL 2。

直接下载 HTML 也可以。GitHub 的绿色 **Code → Download ZIP** 下载的是源码，运行方法见下方。

## 隔空控制

选择右上角的「开启手势」，点击「开启摄像头」并允许访问。让整只手入镜，每个动作稍停片刻。

| 手势 | 效果 |
| --- | --- |
| 单手张开 | 散成旋转星河 |
| 握拳 | 聚回圣诞树 |
| 食指和中指比 V | 变成一颗跳动的爱心 |
| 只伸食指并移动 | 转动视角，划出星光 |
| 拇指与食指捏合，其他手指伸展 | 在指尖放烟花，松开后可以再放 |
| 两手同时入镜，再拉开或靠近 | 放大或缩小 |

摄像头默认关闭。开启后，画面仅在本机实时处理，不录制、不上传。点击预览上的 × 或「关闭手势」即可停止。若自行部署到网站，请使用 HTTPS，本地开发可用 localhost。

## 探索圣诞树

- **转动和缩放**　拖动或单指滑动旋转，滚轮或双指缩放。按 R 复位，空格放烟花。点击问号可以暂停自动旋转。
- **寻找惊喜**　拆开十个礼盒，看看里面藏着的祝福。点树顶的星星召唤流星雨，开启音乐后点彩球可以弹奏音符。
- **换个颜色**　在左下角选择鎏金圣诞、冰雪蓝调或玫瑰星梦。底部按钮也能切换星河、爱心和树形，无需摄像头。
- **制作贺卡**　点「挂照片」或「写心愿」，最多挂 12 份回忆。点击照片或信封可以翻看、取下或制成 PNG 贺卡。贺卡会包含当前树上可见的挂件，分享前请检查画面。

照片和心愿仅保留在当前页面，刷新或关闭后会清空。想留作纪念，记得先保存贺卡。

## 从源码构建

使用 Node.js 20 或更高版本，在项目目录运行以下命令。

```sh
npm ci
node build.mjs
```

生成的 `星愿圣诞树.html` 可单独移动。运行 `node build.mjs --quick` 会生成不含手势模型的 `demo.html`，用于调试视觉效果。

| 文件 | 内容 |
| --- | --- |
| [src/tree.js](src/tree.js) | 程序化松枝、彩球和礼盒，树形、螺旋星系和爱心之间的着色器插值 |
| [src/hand.js](src/hand.js) | MediaPipe 手部关键点、指节伸展与手势稳定时间判断 |
| [src/magic.js](src/magic.js) | 雪花、流星、烟花和 Web Audio 八音盒 |
| [src/keepsakes.js](src/keepsakes.js) | 照片挂件、心愿信封和贺卡导出 |
| [src/app.js](src/app.js) | 界面、视角、交互与渲染循环 |
| [build.mjs](build.mjs) | 将资源、脚本和模型打包成单个 HTML |

## 灵感与第三方许可

参考 [moleculemmeng020425/christmas-tree](https://github.com/moleculemmeng020425/christmas-tree) 的粒子聚散和摄像头交互方法。场景、界面和控制代码独立实现，雪夜山谷背景由图像生成工具制作。

- [Three.js](https://threejs.org/) 使用 MIT 许可。
- [Great Vibes](https://github.com/google/fonts/tree/main/ofl/greatvibes) 使用 SIL Open Font License。
- [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) 和 [Hand Landmarker 模型](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) 使用 [Apache 2.0 许可](assets/Apache-2.0.txt)。

第三方许可文本也包含在生成的 HTML 末尾。
