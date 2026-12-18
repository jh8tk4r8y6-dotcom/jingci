# 鲸词 JINGCI · 6000 英语

一款给 iPhone 用的英语学习 PWA：**6000 个核心词、单词朗读、12 节语法课、48 句口语跟读与语音识别评分**。
全部进度只存在手机上，不需要注册或登录。界面按 iPhone 尺寸设计，可以「添加到主屏幕」当作 App 使用。

**在线使用：** <https://jh8tk4r8y6-dotcom.github.io/jingci/>

> **v1.1.0 更新：** 6000 词改成洗牌乱序；48 句口语 + 36 条语法例句改用 6 位神经音色（Ava / Andrew / Emma / Brian / Hollie / Oliver），700 个缺录音单词也补上美/英神经配音；新增口语评分：浏览器语音识别 → 逐词标对错 → 0–100 分（准确度 / 完整度 / 流利度）与最高分/均分。

![鲸词首页](docs/01-home.png)

## 在 iPhone 上安装

1. 用 iPhone 的 **Safari** 打开上面的链接；
2. 点地址栏的 **分享**（方框向上箭头）；
3. 往下滑，点 **添加到主屏幕** → 右上角 **添加**；
4. 回到桌面点「鲸词」图标，就是全屏 App 模式。

装好后可以离线打开：App 外壳与 6000 词词库都会被 Service Worker 缓存。配音为预生成文件：48 句口语 + 36 条语法例句（6 位神经音色）、700 个缺录音词的美/英音，以及 5300 词的 endict 真人录音；只有音频加载失败时才退回系统语音。

## 功能

### 学单词 · 6000 词

- **6000 个唯一英语单词**（纯字母词头，全部带中文释义；5993 个带美/英音标）。**乱序排列**：列表与今日新词都按一份固定洗牌顺序（`order`）展示，不再 A→Z。
- **发音**：5300 个词使用 endict 真人录音；其余 700 个词的美/英音也有预生成的神经网络配音（Ava / Hollie）。每个词都有美国音 / 英国音按钮，例句也可以点读。
- **词条详情**：释义（带词性）、例句 + 中文译文、常用搭配、收藏、标记已掌握、下一次复习时间。
- **今日计划**：每日新词默认 20 个，可在「我的」里改 10 / 20 / 30 / 50。
- **间隔复习（SRS）**：卡片评分「不认识 / 模糊 / 认识」；不认识的 5 分钟后再来，模糊的 12 小时后再来，认识的按 10 分钟 → 1 天 → 3 天 → 7 天 → 15 天 → 30 天往后排。连续答对 5 次记为「已掌握」。
- **单词列表**：搜索英文或中文释义，按 全部 / 未学 / 学习中 / 已掌握 / 收藏 筛选；列表每次 30 个分页渲染，6000 词在手机上也轻。
- **记录**：已学 / 掌握 / 待复习 / 正确率、连续学习天数、最近 7 天足迹、学习积分。

### 学语法 · 12 节核心语法课

句子骨架、名词冠词与主谓一致、情态动词、比较级、一般时态、进行时与完成时、被动语态、非谓语动词、定语从句、名词性从句、状语从句与倒装、虚拟语气。

每一课都有：**核心公式 → 拆开来讲 → 例句（Ava / Andrew / Emma / Brian / Hollie / Oliver 真人感神经配音可点读）→ 易错点 → 3 题随堂测（作答即出解析）**。做完自动记录完成状态和最好成绩；「语法地图」显示 0/12 进度。

### 学口语 · 48 句场景跟读

8 个场景 × 6 句：初次见面、咖啡店与餐厅、机场与旅行、问路与出行、工作与面试、表达观点、情绪与社交、紧急求助。

- **听示范**：6 位「配音演员」神经语音预生成——Ava（美式女声）、Andrew（美式男声）、Emma（美式女声）、Brian（美式男声）、Hollie（英式女声）、Oliver（英式男声），每个场景固定一位；支持正常速度 / 慢速 0.75×；
- **跟读录音**：点一下开始录音，再点停止；用浏览器 `MediaRecorder` 录下自己的声音，马上回放自检（iPhone 上录音只保存在本机，不上传）；
- **口语评分**：点「开始说 · 给这句话打分」读完后，调用浏览器 `SpeechRecognition / webkitSpeechRecognition` 把语音转成英文文本，再与目标句逐词对齐。读对的词标绿、漏读/读错的词标红；给出 **0–100 总分 + 准确度 / 完整度 / 流利度** 和「识别正确 / 基本正确 / 有些出入 / 识别有误」的判定，最高分与平均分都会记录。
- **每日一句**：按日期轮换一条口语，可一键进入跟读；
- 每练一句记录一条，页面显示「x/48 句已开口 · 均分」。

> 评分依据是语音识别文本与目标句的匹配度、完整度和语速，是练习参考，不是音素级发音测评。没有接入付费云评测；浏览器不提供语音识别时会明确提示（可回到 Safari 重试），不会伪造分数。

### 我的

学习档案（连续天数、积分、已学、已掌握、语法完成、已开口、口语平均分）、每日新词、美音/英音偏好、iPhone 添加到主屏幕指引、导出学习记录 JSON、二次确认清除记录。

## 界面

| | | |
| --- | --- | --- |
| ![学习卡正面](docs/02-study-front.png) | ![学习卡释义](docs/03-study-back.png) | ![单词列表](docs/04-words.png) |
| ![词条详情](docs/05-word-sheet.png) | ![语法课](docs/07-grammar-detail.png) | ![口语跟读](docs/10-practice-sheet.png) |
| ![口语评分 99 分](docs/16-score-result.png) | ![口语评分：读错一个词](docs/17-score-retry.png) | ![录音回放](docs/12-recording-ready.png) |

更多截图见 [`docs/`](docs/)：首页、乱序单词列表、语法地图、口语页、口语评分、录音回放、安装指引等 17 张。

## 技术说明

- 纯静态 PWA：HTML + CSS + 原生 ES Modules，**无框架、无构建步骤、无外部字体或图片依赖**。
- `index.html` — App 外壳、PWA meta、iOS `apple-mobile-web-app-*`、`viewport-fit=cover`；按域名自动选本地资源（开发）或 jsDelivr `@v1.1.0` 资源（GitHub Pages 线上）。
- `src/main.js` — 视图与事件；5 个 Tab + 沉浸式学习/语法详情/底部抽屉。
- `src/store.js` — localStorage 状态、SRS 队列、日程统计、连续天数。
- `src/speech.js` — 真人录音 / 神经配音播放（失败 → speechSynthesis）、录音 `MediaRecorder`、`SpeechRecognition` 启动、英文规范化 + 词级对齐评分。
- `src/grammar.js` / `src/speaking.js` — 12 节语法课与 48 句口语数据。
- `data/words.json` — 6000 词 + `order` 洗牌顺序（约 1.88 MB，gzip 约 0.74 MB）。
- `audio/` — 48 句口语 + 36 条语法例句（6 位神经音色）+ 700 个缺录音单词的美/英神经配音；5300 个有 endict 真人录音的词仍直接在线播放。
- `sw.js` + `manifest.webmanifest` + `icons/` — 离线缓存、安装图标、standalone 显示。
- 响应式安全区：`env(safe-area-inset-top/bottom)`，底部 Tab 固定且带 iOS home indicator 留白；所有输入框字号 16px（避免 iOS 自动放大）。在 375×667、390×844、430×932 三种 iPhone 逻辑宽度下无横向溢出。
- **线上加速：** GitHub Pages 源站对这台机器的单连接只有约 4–8 KB/s，所以线上页面仍由 Pages 提供 `index.html`/`sw.js`/`manifest`/图标，而较重的 `src/*`、`data/words.json` 与 `audio/*` 由 jsDelivr 的 `jingci@v1.1.0` 提供；Service Worker 也预缓存核心 CDN 资源，断网可回放。本地 `127.0.0.1` 仍然全部走本地文件，便于开发。

### 本地跑

```powershell
# 任意静态服务器都行，例如：
python -m http.server 5181 --bind 127.0.0.1 --directory jingci
# 打开 http://127.0.0.1:5181/
```

### 自动测试

测试用 Playwright + 本机 Chrome，iPhone 视口 390×844、DPR 2、`isMobile/hasTouch`，并开启 Chrome 的假麦克风设备来验证真实录音流程。

```powershell
$node = 'D:\DeepSeekHarness\home\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
cd jingci
& $node scripts/e2e.mjs http://127.0.0.1:5181/
```

最近一次本机结果：**66 项全部通过，无运行时报错**；线上 HTTPS 同一套也全部通过。覆盖：6000 词数据完整性、**洗牌 order（6000 个唯一下标）校验**、今日学习闪卡、SRS 到期复习、搜索/筛选/收藏/详情、真人 mp3 URL、700 缺录音词的神经配音 URL、音频加载失败时 TTS fallback、语法课 12 节顺序编号 + 随堂测 + 完成记录、口语 8 场景/48 句、假麦克风真实录音 + 回放 blob、**语音识别模拟：全对 92 分 / 错一词 83 分 / 全错 25 分**、评分写入最高分/均分、设置、导出、刷新后持久化、二次确认重置、manifest 图标、Service Worker 接管、**断网重载仍可进入首页并加载 6000 词**。

另有 `scripts/smoke.mjs`、`scripts/peek.mjs`、`scripts/shots.mjs` 用于快速冒烟与生成截图。

### PWA 与 iPhone 注意点

- `display: standalone` + `apple-mobile-web-app-status-bar-style: black-translucent` + `viewport-fit=cover`。
- 图标：`apple-touch-icon` 180、192、512、maskable 512；favicon SVG。
- Service Worker `jingci-v1.1.0`：同源页面外壳、CSS/JS、词库与图标缓存优先；导航网络优先失败回缓存。预生成配音在 jsDelivr 上按需播放；跨域录音/音频不进 SW 缓存，离线时由系统 TTS 兜底。
- iOS 需要 HTTPS 才能注册 Service Worker / 使用麦克风；GitHub Pages 提供 HTTPS。iPhone 浏览器只有 Safari（以及基于 WebKit 的浏览器）能真正「添加到主屏幕」。
- 首次使用录音需要在弹窗允许「麦克风」；若拒绝，页面会提示，可只用听示范跟读。

## 数据来源与许可

词库为公开开源词表整理而来，仅用于个人英语学习：

| 来源 | 用途 | 许可 |
| --- | --- | --- |
| [RealKai42/qwerty-learner](https://github.com/RealKai42/qwerty-learner) 的 `Oxford3000` / `Oxford5000` / `coca20000` 公开词典 | 词头与中文释义（Oxford 核心词 + COCA 高频词补足到 6000） | 见 `licenses/qwerty-learner-LICENSE.txt` (GPL-3.0) |
| [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)（BSD-3-Clause） | 结构化释义、完整例句 + 中文翻译、常用搭配 | 见 `licenses/KyleBing-english-vocabulary-LICENSE.txt` |
| [ismartcoding/endict](https://github.com/ismartcoding/endict) | 5300 个词的真人美/英音 mp3（通过 jsDelivr 按需播放） | 见 `licenses/endict-LICENSE.txt` (MIT) |
| [edge-tts](https://github.com/rany2/edge-tts) + Microsoft Edge 神经语音（Ava / Andrew / Emma / Brian / Hollie / Oliver） | 48 句口语示范、36 条语法例句、700 个缺录音单词的美/英音（离线生成放进 `audio/`） | 开源库 LGPL-3.0-only / MIT；语音仅用于学习朗读 |
| [Tatoeba](https://tatoeba.org)（CC BY 2.0 FR）与 [4000 Essential English Words](https://github.com/RealKai42/qwerty-learner) 例句 | 补充部分缺失的例句 | 遵守原许可并在此致谢 |

界面、文案、语法讲解、口语话题、代码与图标均为本项目原创；没有复制任何第三方 App 的界面、品牌名或素材。

## 已知边界

- 不能直接上架 App Store 安装包：本项目是 **PWA**，iPhone 上用 Safari 添加到主屏幕即可全屏使用（需要 macOS/Xcode 签名才能打原生 IPA）。
- 例句覆盖 5135 / 6000 个词（少量屈折词/派生词没有合适例句，词条仍完整）；带中文译文例句 4641 个，其余例句为英文。
- 标为 5300 的真人录音来自 endict；其余 700 个词改用 `audio/words` 里预生成的 Ava/Hollie 神经配音。再失败（例如断网）时才回退系统语音；不同 iOS 设备的英文语音包可能略有差异。单词详情里的「朗读例句」仍是浏览器语音合成（没有为 5000 条例句生成并托管音频，以控制包体积）。
- 口语评分依赖浏览器 Web Speech API（Chrome 桌面版可用；iOS 14.5+ Safari 提供 `webkitSpeechRecognition`，但部分 iOS 版本会限制主屏幕 WebView 的语音识别或要求联网）。若主屏幕图标里评分不可用，请直接用 Safari 打开同一链接；界面会显示原因并保留录音回放。它不是音素级发音评测，不做声纹、情绪或口音判别。不做社交、排行榜、登录、云同步。
- 所有学习记录在 localStorage（键 `jingci_state_v1`）；「我的 → 导出学习记录」可以保存 JSON 备份，清除浏览器数据会丢失记录。
