# 我的 AI 学习笔记

用 [Astro](https://astro.build) 搭建的个人学习记录网站，支持 Markdown、代码高亮和数学公式（KaTeX）。

## 目录结构

```
src/
├── consts.ts                 # 网站名称、作者、左侧目录板块（先改这里）
├── content/posts/
│   ├── overview/             # 概述
│   ├── hardware/             # 硬件
│   ├── compute/              # 编程与计算架构
│   └── inference/            # 推理系统
├── pages/about.md            # “关于”页面
└── styles/global.css         # 全站样式
templates/log-template.md     # 写文章可参考的模板
.github/workflows/deploy.yml  # 自动部署到 GitHub Pages
```

## 写一篇新文章

1. 在 `src/content/posts/<板块>/` 下新建一个 `.md` 文件，文件名就是网址，例如 `overview/transformer.md` → `/overview/transformer/`。
2. 文件开头写上信息头：

   ```markdown
   ---
   title: 标题
   description: 一句话摘要（可选）
   pubDate: 2026-12-08
   tags: [机器学习, 数学]
   draft: false        # 设为 true 时不发布
   ---
   ```

3. 正文用 Markdown 写。公式用 `$E = mc^2$`（行内）或 `$$ ... $$`（独立一行）。
4. 提交并推送到 GitHub，一两分钟后网站自动更新。

## 本地运行（可选）

需要 Node.js 22.23 或更高版本。

```bash
npm install
npm run dev      # 打开 http://localhost:4321 预览
npm run build    # 生成静态网站到 dist/
```

## 部署到 GitHub Pages

1. 把这个项目推送到 GitHub 仓库的 `main` 分支。
2. 打开仓库 **Settings → Pages**，在 **Build and deployment → Source** 选择 **GitHub Actions**。
3. 到 **Actions** 页面查看部署进度，完成后网址会显示在 Pages 设置页。

网址会自动适配：

- 仓库名是 `用户名.github.io` → `https://用户名.github.io/`
- 其他仓库名，例如 `ai-notes` → `https://用户名.github.io/ai-notes/`
