# 六年级上册英语跟读视频

人教版小学英语六年级上册跟读视频页面，仓库地址：
<https://github.com/liuchenyu26131/grad06english>

## 在线访问

- 页面地址：<https://liuchenyu26131.github.io/grad06english/>
- 单文件部署地址：<https://sps.yy-gp.com/h5kmt/i.html>，上传本项目的 `i.html` 即可。
- 仓库公开，视频与页面均可直接访问。
- 六个单元各有 5 条视频：单元单词、A Let's learn、A Let's talk、B Let's learn、B Let's talk。

## 为什么用一个仓库

共 30 个 H.264 MP4，全部带音轨，总计约 243 MiB，最大单个约 31.7 MiB。

- GitHub 单文件上限为 100 MB，每个视频都低于上限。
- 整个页面和媒体总量低于 GitHub Pages 约 1 GB 的发布体积限制。
- GitHub Pages 直接提供 MP4 的 `video/mp4` 类型与分段读取，浏览器可以边下边播。
- 物品索引拆成三个图片仓库，是因为小图片通过 jsDelivr 分发，受单个包约 50 MB 的限制。这里不能照搬该方案：32 MB 的单个视频已经不适合 jsDelivr 的小文件分发模式，拆成几个单元仓也绕不开单文件大小问题。

只有将来单文件超过 100 MB，或整个站点接近 1 GB 时，才需要转码压缩、改用 Releases，或按年级/学期拆成独立站。当前规模没有拆仓必要。

## 目录

```text
index.html             页面结构
styles.css             响应式样式
app.js                 单元切换、播放、倍速、下载和 URL 定位
catalog.js             由脚本生成的课程目录
i.html                 自动生成的单文件部署版，供只支持上传一个 HTML 的静态站点使用
videos/                30 个 MP4，全部平铺，使用稳定 ASCII 文件名
posters/               30 张真实视频封面
tools/build_catalog.py 扫描视频并重新生成 catalog.js
tools/build_standalone.py 把样式、脚本、目录内嵌到 i.html
```

视频文件名规则为 `u01-words.mp4` 至 `u06-b-talk.mp4`。平铺可以避免中文目录、空格和撇号进入 URL。

## 页面功能

- 六个单元切换，每个单元 5 条课程按跟读顺序排列。
- 播放器根据每条视频的真实宽高比自适应，横屏、竖屏和超宽屏都不裁切课本内容。
- 视频支持顺时针旋转 90°，每条视频独立记忆角度；旋转后使用始终保持水平的播放、进度、静音和全屏控件。
- 上一课、下一课、单条下载、0.75×、1×、1.25× 跟读速度。
- 地址栏支持直接定位，例如 `#u03-words`，方便发给学生。
- 视频加载失败时可直接重新加载；播放速度会记在本机浏览器中。

## 单文件静态站点部署

`sps.yy-gp.com/h5kmt/` 这类静态空间只托管 `i.html`，不会同时托管 `styles.css`、`app.js`、`catalog.js` 和媒体目录。直接上传普通 `index.html` 会出现“只有文字、没有样式”，脚本也不会运行。

为此项目生成独立的 `i.html`：

```powershell
python tools\build_catalog.py
python tools\build_standalone.py
```

`i.html` 具有以下特点：

- CSS、应用脚本和课程目录全部内嵌，不再请求同目录静态资源。
- 封面、视频和单条下载使用 `https://liuchenyu26131.github.io/grad06english/` 上的媒体文件。
- 跨域下载通过浏览器读取媒体 Blob 后保存，文件名保持为 `u01-words.mp4` 这类稳定名称。
- 只需把项目根目录的 `i.html` 上传并覆盖 `https://sps.yy-gp.com/h5kmt/i.html`，不需要在 IIS 上创建其他目录。

修改页面、脚本、样式、视频或封面后，都要依次运行两个生成脚本并重新上传 `i.html`。

## 缓存与版本哈希

GitHub Pages 对 HTML、CSS、JS 返回 `Cache-Control: max-age=600`，浏览器可能复用 10 分钟内的旧文件；`sps.yy-gp.com` 返回 `Cache-Control: private` 且没有 ETag 或 Last-Modified。因此每次发布都要处理缓存键：

- `tools/build_standalone.py` 会按内容计算哈希，自动把 `index.html` 中的资源改成 `styles.css?v=...`、`app.js?v=...`、`catalog.js?v=...`。
- 脚本同时输出单文件版的 `standalone cache-busting: i.html?v=...`。上传 `i.html` 后，用这个带 `?v=` 的完整地址访问，可绕过旧 HTML 缓存。
- 如果 GitHub Pages 的首页 HTML 仍在 10 分钟缓存期内，可在首页地址后追加本次提交号，例如 `?v=2e1da12`，或等待缓存过期。
- 不要把版本参数写死成日期；样式、脚本或目录内容一变，内容哈希就会自动变化。

## 更新视频

1. 将新视频编码为 H.264 + AAC 的 MP4，保持单文件小于 100 MB。
2. 按现有规则替换 `videos/` 中的文件。
3. 使用 ffmpeg 从视频第 2 秒生成封面：

   ```powershell
   ffmpeg -y -ss 2 -i videos\u01-words.mp4 -frames:v 1 -vf "scale=min(960\,iw):-2" -q:v 4 posters\u01-words.jpg
   ```

4. 重新生成目录：

   ```powershell
   python tools\build_catalog.py
   python tools\build_standalone.py
   ```

5. 检查本地页面后提交并推送：

   ```powershell
   git add .
   git commit -m "更新英语跟读视频"
   git push
   ```

GitHub Pages 会从 `main` 分支根目录自动发布。若线上仍是旧版，先确认 Actions/Pages 已完成部署，再强制刷新浏览器缓存。

## 注意

这是公开仓库。新增视频前应确认内容适合公开，且不含学生姓名、学校、住址等个人信息。
