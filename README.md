# MyNovel iPhone 小说下载器 V1.0

## 文件
- `index.html`：应用主体
- `manifest.webmanifest`：添加到主屏幕配置
- `sw.js`：基础离线缓存
- `icon.svg`：应用图标

## 推荐运行方式（iPhone）
1. 在 iPhone Safari 打开 GitHub，登录或创建账号。
2. 创建一个 Public repository，例如 `mynovel`。
3. 将本压缩包解压，在仓库中上传这 4 个文件（index.html、manifest.webmanifest、sw.js、icon.svg），放在仓库根目录。
4. 打开仓库 Settings → Pages。
5. 在 Build and deployment 中选择 Deploy from a branch；Branch 选 `main`，Folder 选 `/ (root)`，保存。
6. 等待 GitHub Pages 发布完成，打开显示的 `https://你的用户名.github.io/mynovel/` 地址。
7. 在 Safari 分享菜单中选择“添加到主屏幕”。

也可以使用支持 HTTPS 静态站点部署的其他托管服务。请勿把含有私人信息或未经授权的付费内容上传到公开仓库。

## 功能说明
- 添加小说：手动录入书名、作者、分类和来源网址。
- 添加章节：可粘贴正文（可离线阅读），也可填写章节网址尝试在线读取。
- TXT：将已保存章节导出为 TXT。
- EPUB：选择本机 EPUB 文件导入；首次使用 EPUB 解析需要联网加载 JSZip CDN。
- 排行榜：按本机阅读次数排序，不是全网榜单。
- 自动更新：仅在网页打开期间尝试检查；iOS 不保证后台定时运行。不同网站的目录结构不同，V1.0 不自动解析网站章节目录。
- 数据：IndexedDB 保存在当前浏览器/网站数据中。请保留原始 TXT/EPUB 备份。

## 重要限制
浏览器受到同源策略（CORS）限制。第三方网站可能拒绝网页直接读取，或要求登录/订阅。此时请使用网站允许的下载/复制功能，再导入文件或粘贴章节。此应用不会绕过登录、付费墙、DRM 或访问控制。


## V3 联网搜索（Cloudflare Worker + Brave Search）

### 重要说明
- GitHub Pages 继续托管前端；搜索请求通过 Cloudflare Worker 转发。
- Brave Search API 的密钥必须配置为 Cloudflare Worker Secret：`BRAVE_API_KEY`。不要写入 `index.html`、`worker.js` 或公开仓库。
- Cloudflare Workers Free 当前包含每日 100,000 次 Worker 请求；Brave Search API 并非完全免注册/免卡的免费服务，官方目前为每个 Search 计划每月提供 5 美元额度，启用时需要绑定信用卡。超出额度可能产生费用，请在 Brave 控制台检查用量和预付设置。
- 搜索仅返回指定正版平台域名下的公开网页标题、摘要和链接；不抓取付费章节、不绕过登录、DRM 或平台访问限制。搜索到平台页面不等于平台已确认该作品当前授权状态。

### 部署步骤
1. 在 Cloudflare 注册/登录，进入 Workers & Pages，创建 Worker，名称可设为 `mynovel-search`。
2. 将仓库中的 `worker.js` 全部复制到 Worker 编辑器，部署。
3. 在 Worker 的 Settings → Variables and Secrets 中添加 Secret：名称 `BRAVE_API_KEY`，值为 Brave Search API Dashboard 生成的 API Key。
4. 重新部署 Worker，然后打开 `https://你的-worker.workers.dev/health`，看到 `{"ok":true,...}` 即连接正常。
5. 打开 MyNovel → 设置 → 联网搜索配置，填写 Worker 的 `https://...` 地址，保存并测试连接。
6. 返回书架搜索小说名称。若搜索结果为空，可尝试书名加作者名，或使用正版平台快捷搜索。

### Brave Search API
- 官方说明与端点：https://api-dashboard.search.brave.com/documentation/services/web-search
- 额度说明：https://api-dashboard.search.brave.com/documentation/resources/help-feedback
- Cloudflare Workers 限额：https://developers.cloudflare.com/workers/platform/limits/
