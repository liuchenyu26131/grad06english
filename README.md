# 六年级上册英语跟读视频

人教版小学英语六年级上册跟读视频页面，仓库地址：
<https://github.com/liuchenyu26131/grad06english>

## 在线访问

- 页面地址：<https://liuchenyu26131.github.io/grad06english/>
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
videos/                30 个 MP4，全部平铺，使用稳定 ASCII 文件名
posters/               30 张真实视频封面
tools/build_catalog.py 扫描视频并重新生成 catalog.js
```

视频文件名规则为 `u01-words.mp4` 至 `u06-b-talk.mp4`。平铺可以避免中文目录、空格和撇号进入 URL。

## 页面功能

- 六个单元切换，每个单元 5 条课程按跟读顺序排列。
- 播放器根据每条视频的真实宽高比自适应，横屏、竖屏和超宽屏都不裁切课本内容。
- 上一课、下一课、单条下载、0.75×、1×、1.25× 跟读速度。
- 地址栏支持直接定位，例如 `#u03-words`，方便发给学生。
- 视频加载失败时可直接重新加载；播放速度会记在本机浏览器中。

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
