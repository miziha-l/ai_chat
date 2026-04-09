<div align="center">

# 🤖 Agent.ai - 终极 AI 智能助手

**这是一个基于 Next.js 和 Material-UI 构建的下一代、全功能、超智能的 AI 聊天平台，由强大的 GLM-4.6V-Flash 驱动！**

[**English**](./README.md) | [**简体中文**](./README_zh.md)

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Zustand](https://img.shields.io/badge/Zustand-State_Management-yellow?style=flat-square&logo=react)](https://github.com/pmndrs/zustand)
[![Material UI](https://img.shields.io/badge/Material_UI-5.0-007FFF?style=flat-square&logo=mui)](https://mui.com/)

</div>

---

## ✨ 为什么这个项目如此酷炫？

Agent.ai 绝对不仅仅是一个只能“吐”出文字的聊天框。它是一个全功能、具备上下文感知能力，并且**能帮你做事**的 AI 智能体 (Agent)！这就像是把一个超级聪明的全能搭档直接塞进了你的屏幕里。

### 🚀 核心超能力

*   **⚡ 极速流式输出**: 由智谱的 `GLM-4.6V-Flash` 模型和我们手写的底层原生 `fetch` SSE 流式解析驱动。你可以实时看着 AI 思考并飞速打字，零卡顿！
*   **🛠️ 工具调用 (Function Calling) 魔法**: 这个 AI 长了“手”！它能在和你聊天的时候，自己决定并调用各种工具：
    *   **🎨 AI 图像生成**: 让它画点什么，高质量图片瞬间生成。
    *   **🎥 视频生成**: 没错，它甚至能生成炫酷的短视频片段！
    *   **🌍 实时联网搜索**: 想知道最新的新闻？AI 会自动上网搜刮最新的实时数据来回答你。
    *   **🧮 数学与代码沙盒**: 它能在后台安全的沙盒里直接运行代码片段，帮你解决复杂的逻辑和数学题。
*   **📚 RAG (检索增强生成)**: 打开“RAG”开关，AI 会在回答之前先去翻阅深度的本地知识库，让它的回答在特定领域变得极其精准。

### 🎨 极致打磨的 UI/UX 体验

我们死磕每一个细节，只为让你用得爽：

*   **📱 响应式 & 迷你侧边栏**: 颜值极高的可折叠侧边栏，收起后会变成圆润的“迷你模式”（仅显示图标），把最大的空间留给你的对话！
*   **🛑 “停止生成”控制**: 嫌 AI 啰嗦？点击聊天框上方浮现的 Stop 按钮，让它立刻闭嘴。
*   **📋 消息快捷操作**: 鼠标悬停在你的消息上，**一键复制**内容，或者点击**重试**让 AI 重新给你换个回答。
*   **💻 极客风代码块**: 沉浸式深色极客质感的代码块，带语言标签，还有点完会变成绿色对钩的超爽一键复制按钮 ✅。
*   **↕️ 智能悬浮滚动**: “直达底部”和“回到顶部”按钮极其聪明，只有在你真正需要它们的时候才会悄悄浮现。
*   **🌐 双语无缝切换**: 点一下设置，界面在中文和 English 之间丝滑切换。

---

## 🎮 如何跑起来把玩一下？

### 1. 环境准备

确保你电脑上装了 Node.js。强烈推荐 `node >= 18`。

### 2. 安装依赖

```bash
npm install
# 或者
pnpm install
```

### 3. 配置你的 API 钥匙

在项目根目录下建一个 `.env.local` 文件，把你的智谱 AI 密钥（以及其他你配置的工具密钥）放进去：

```env
ZHIPU_API_KEY=在此处填入你尊贵的API_KEY
```
*(注：项目里有个保底的测试 Key，但为了稳定体验，强烈建议换成你自己的！)*

### 4. 点火启动！ 🔥

```bash
npm run dev
# 或者
pnpm dev
```

打开浏览器访问 [http://localhost:3000](http://localhost:3000)，开始你的 AI 之旅吧！

---

## 🛠️ 底层科技栈

*   **前端框架**: Next.js 14 (App Router 模式)
*   **开发语言**: TypeScript (严格模式)
*   **组件库**: Material-UI (MUI) v5 + Lucide React 图标库
*   **状态管理**: Zustand (带本地持久化)
*   **Markdown 解析**: React Markdown + Remark GFM + React Syntax Highlighter
*   **AI 核心层**: 原生 Fetch API + Server-Sent Events (SSE) 字节流解析

---

## 🎯 接下来做什么？ (画个饼/路线图)

- [ ] 纯正黑夜模式 (True OLED Dark Mode)
- [ ] 语音输入 / 播报 (Whisper 语音集成)
- [ ] 支持拖拽上传文件的视觉大模型 (Vision Model)
- [ ] 自定义 AI 人格 (系统提示词画廊)

---

<div align="center">
  <i>由一个 AI 编程助手和它的人类好朋友 用 ❤️ 共同打造。</i>
</div>