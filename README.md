<div align="center">

# 🤖 Agent.ai - The Ultimate AI Assistant

**A next-generation, feature-packed, hyper-intelligent AI chat platform built with Next.js, Material-UI, and powered by GLM-4.6V-Flash!**

[**English**](./README.md) | [**简体中文**](./README_zh.md)

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Zustand](https://img.shields.io/badge/Zustand-State_Management-yellow?style=flat-square&logo=react)](https://github.com/pmndrs/zustand)
[![Material UI](https://img.shields.io/badge/Material_UI-5.0-007FFF?style=flat-square&logo=mui)](https://mui.com/)

</div>

---

## ✨ What makes this so cool?

Agent.ai isn't just a text box that spits out words. It's a fully-fledged, context-aware AI agent that can *do* things! It's like having a super-smart buddy right on your screen.

### 🚀 Core Superpowers

*   **⚡ Blazing Fast Streaming**: Powered by Zhipu's `GLM-4.6V-Flash` model and custom-built native `fetch` SSE streaming. You watch the AI think and type in real-time, zero stutter!
*   **🛠️ Tool Calling (Function Calling) Magic**: This AI has *hands*! It can trigger tools mid-conversation:
    *   **🎨 AI Image Generation**: Ask it to draw something, and it will instantly conjure up high-quality images.
    *   **🎥 Video Generation**: Yep, it can even generate short video clips!
    *   **🌍 Real-Time Web Search**: Need the latest news? The AI automatically searches the web to fetch live data.
    *   **🧮 Math & Code Sandbox**: It can securely execute code snippets to solve complex math or logic puzzles on the fly.
*   **📚 RAG (Retrieval-Augmented Generation)**: Flip the "RAG" switch, and the AI taps into a deep local knowledge base before answering, making it hyper-accurate for specific domains.

### 🎨 Hyper-Polished UX/UI

We obsessed over the details so you don't have to:

*   **📱 Responsive & Mini-Sidebar**: A gorgeous, collapsible sidebar that turns into a sleek "mini-mode" (icons only) to maximize your chat space.
*   **🛑 "Stop Generation"**: AI rambling too much? Hit the floating Stop button to instantly cut it off.
*   **📋 Message Quick Actions**: Hover over your messages to **Copy** them instantly or hit **Retry** to resend a prompt when you want a different answer.
*   **💻 Geek-Chic Code Blocks**: Beautiful, dark-themed code blocks with auto-detected language badges and satisfying one-click copy buttons (they turn green! ✅).
*   **↕️ Smart Scroll Controls**: Floating scroll-to-top and scroll-to-bottom buttons appear *only* when you need them.
*   **🌐 Bilingual Support**: Seamlessly switch between English and Chinese (中文) UI at the click of a button.

---

## 🎮 How to play with it?

### 1. Prerequisites

Make sure you have Node.js installed. We recommend `node >= 18`.

### 2. Install Dependencies

```bash
npm install
# or
pnpm install
```

### 3. Set up your API Keys

Create a `.env.local` file in the root directory and add your Zhipu AI API Key (and any other tool keys if configured):

```env
ZHIPU_API_KEY=your_super_secret_api_key_here
```
*(Note: The project has a fallback mock key for testing, but you really should use your own!)*

### 4. Fire it up! 🔥

```bash
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

---

## 🛠️ Tech Stack Under the Hood

*   **Framework**: Next.js 14 (App Router)
*   **Language**: TypeScript (Strict mode)
*   **UI Library**: Material-UI (MUI) v5 + Lucide React Icons
*   **State Management**: Zustand (Persisted locally)
*   **Markdown Parsing**: React Markdown + Remark GFM + React Syntax Highlighter
*   **AI Integration**: Native Fetch API + Server-Sent Events (SSE) stream parsing

---

## 🎯 What's Next? (Roadmap)

- [ ] Dark Mode (True OLED Black)
- [ ] Voice Input / Output (Whisper integration)
- [ ] Drag-and-drop file uploads for vision models
- [ ] Customizable AI Personalities (System Prompts gallery)

---

<div align="center">
  <i>Built with ❤️ by an AI coding assistant and its human friend.</i>
</div>