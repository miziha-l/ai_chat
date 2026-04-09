# AI 智能对话平台技术架构文档

## 1. 架构设计

```mermaid
graph TD
    A[用户浏览器] --> B[Next.js 前端应用]
    B --> C[Zustand 状态管理]
    B --> D[MUI 组件库]
    B --> E[Next.js API Routes]
    E --> F[智谱 GLM API]
    E --> G[技能执行引擎]
    E --> H[向量数据库]
    E --> I[文件存储服务]
    
    subgraph "前端层"
        B
        C
        D
    end
    
    subgraph "服务端层"
        E
        G
    end
    
    subgraph "数据层"
        H[(Pinecone/Milvus)]
        I[(对象存储)]
    end
    
    subgraph "外部服务"
        F
        J[天气 API]
        K[地理位置 API]
    end
    
    G --> J
    G --> K
```

## 2. 技术描述

- **前端框架**: Next.js@14 + React@18 + TypeScript
- **状态管理**: Zustand@4（全局状态）+ React Query@5（服务端状态）
- **UI 组件库**: MUI@5 (Material-UI) + MUI Icons
- **初始化工具**: create-next-app
- **后端**: Next.js API Routes（Serverless 函数）
- **向量数据库**: Pinecone 或 Milvus Cloud（RAG 检索）
- **文件存储**: Supabase Storage 或 AWS S3
- **大模型**: 智谱 GLM-4 / GLM-4-Flash API
- **文本嵌入**: 智谱 Embedding API
- **技能 HTTP 客户端**: Axios

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| /login | 登录页面，用户身份认证 |
| /register | 注册页面，新用户注册 |
| /chat | 对话主页，核心对话界面 |
| /chat/[id] | 特定对话会话页面 |
| /knowledge | 知识库管理页，文档上传和管理 |
| /skills | 技能中心页，技能配置和市场 |
| /settings | 设置页，个人偏好和系统配置 |
| /api/chat | 对话 API，流式响应接口 |
| /api/skills/[name] | 技能执行 API |
| /api/knowledge/upload | 文档上传 API |
| /api/knowledge/search | 知识库检索 API |

## 4. API 定义

### 4.1 核心 API

#### 对话接口

```
POST /api/chat
```

请求参数：

| 参数名 | 参数类型 | 是否必填 | 描述 |
|--------|----------|----------|------|
| messages | array | 是 | 对话历史消息数组 |
| model | string | 否 | 模型名称，默认 glm-4-flash |
| sessionId | string | 是 | 会话唯一标识 |
| knowledgeBaseIds | array | 否 | 启用的知识库 ID 列表 |
| enableSkills | boolean | 否 | 是否启用技能检测 |

请求示例：

```json
{
  "messages": [
    { "role": "user", "content": "北京今天天气怎么样？" }
  ],
  "model": "glm-4-flash",
  "sessionId": "sess_123456",
  "knowledgeBaseIds": ["kb_001"],
  "enableSkills": true
}
```

#### 技能执行接口

```
POST /api/skills/execute
```

请求参数：

| 参数名 | 参数类型 | 是否必填 | 描述 |
|--------|----------|----------|------|
| skillName | string | 是 | 技能名称 |
| parameters | object | 是 | 技能执行参数 |

请求示例：

```json
{
  "skillName": "weather",
  "parameters": {
    "location": "北京"
  }
}
```

响应示例：

```json
{
  "success": true,
  "data": {
    "location": "北京",
    "temperature": "25°C",
    "condition": "晴天",
    "humidity": "45%"
  }
}
```

#### 知识库检索接口

```
POST /api/knowledge/search
```

请求参数：

| 参数名 | 参数类型 | 是否必填 | 描述 |
|--------|----------|----------|------|
| query | string | 是 | 检索查询文本 |
| knowledgeBaseId | string | 是 | 知识库 ID |
| topK | number | 否 | 返回结果数量，默认 5 |

#### 文档上传接口

```
POST /api/knowledge/upload
```

请求参数：

| 参数名 | 参数类型 | 是否必填 | 描述 |
|--------|----------|----------|------|
| file | File | 是 | 上传的文档文件 |
| knowledgeBaseId | string | 是 | 目标知识库 ID |
| chunkSize | number | 否 | 分块大小，默认 500 |
| overlap | number | 否 | 重叠大小，默认 50 |

## 5. 服务端架构图

```mermaid
graph TD
    A[Client Request] --> B[Next.js API Route]
    B --> C[Middleware Layer]
    C --> D[Auth Guard]
    C --> E[Rate Limiter]
    D --> F[Controller Layer]
    F --> G[Chat Service]
    F --> H[Skill Service]
    F --> I[Knowledge Service]
    G --> J[Zhipu LLM Client]
    H --> K[Skill Registry]
    H --> L[Weather API Client]
    H --> M[Geocode API Client]
    I --> N[Document Parser]
    I --> O[Embedding Service]
    I --> P[Vector Store Client]
    N --> Q[PDF Parser]
    N --> R[Text Parser]
    O --> S[Zhipu Embedding API]
    
    subgraph "API Layer"
        B
        C
    end
    
    subgraph "Service Layer"
        F
        G
        H
        I
    end
    
    subgraph "Integration Layer"
        J
        K
        L
        M
        N
        O
        P
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    USER ||--o{ CHAT_SESSION : owns
    USER ||--o{ KNOWLEDGE_BASE : creates
    CHAT_SESSION ||--|{ MESSAGE : contains
    KNOWLEDGE_BASE ||--|{ DOCUMENT : contains
    KNOWLEDGE_BASE ||--|{ CHUNK : contains
    USER ||--o{ SKILL_CONFIG : configures
    
    USER {
        string id PK
        string email
        string name
        string avatar
        string plan
        datetime created_at
    }
    
    CHAT_SESSION {
        string id PK
        string user_id FK
        string title
        string model
        jsonb settings
        datetime created_at
        datetime updated_at
    }
    
    MESSAGE {
        string id PK
        string session_id FK
        string role
        text content
        jsonb metadata
        datetime created_at
    }
    
    KNOWLEDGE_BASE {
        string id PK
        string user_id FK
        string name
        string description
        jsonb config
        boolean is_active
        datetime created_at
    }
    
    DOCUMENT {
        string id PK
        string kb_id FK
        string filename
        string file_type
        int file_size
        string storage_path
        string status
        datetime created_at
    }
    
    CHUNK {
        string id PK
        string kb_id FK
        string doc_id FK
        text content
        vector embedding
        int index
        jsonb metadata
    }
    
    SKILL_CONFIG {
        string id PK
        string user_id FK
        string skill_name
        boolean is_enabled
        jsonb parameters
        jsonb custom_config
    }
```

### 6.2 数据定义语言

#### 用户表 (users)

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    avatar TEXT,
    plan VARCHAR(20) DEFAULT 'free' CHECK (plan IN ('free', 'premium')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
```

#### 对话会话表 (chat_sessions)

```sql
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) DEFAULT '新对话',
    model VARCHAR(50) DEFAULT 'glm-4-flash',
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX idx_chat_sessions_updated_at ON chat_sessions(updated_at DESC);
```

#### 消息表 (messages)

```sql
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_messages_session_id ON messages(session_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
```

#### 知识库表 (knowledge_bases)

```sql
CREATE TABLE knowledge_bases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    config JSONB DEFAULT '{"chunkSize": 500, "overlap": 50}',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_knowledge_bases_user_id ON knowledge_bases(user_id);
```

#### 文档表 (documents)

```sql
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kb_id UUID NOT NULL REFERENCES knowledge_bases(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size INTEGER NOT NULL,
    storage_path TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_documents_kb_id ON documents(kb_id);
CREATE INDEX idx_documents_status ON documents(status);
```

#### 技能配置表 (skill_configs)

```sql
CREATE TABLE skill_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_name VARCHAR(50) NOT NULL,
    is_enabled BOOLEAN DEFAULT true,
    parameters JSONB DEFAULT '{}',
    custom_config JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, skill_name)
);

CREATE INDEX idx_skill_configs_user_id ON skill_configs(user_id);
```

### 6.3 技能注册表定义

技能配置采用代码层面的注册表模式，便于扩展：

```typescript
// types/skill.ts
interface SkillDefinition {
  name: string;
  description: string;
  triggerKeywords: string[];
  parameters: JSONSchema;
  execute: (params: any, context: SkillContext) => Promise<SkillResult>;
}

// skills/registry.ts
export const skillRegistry: Map<string, SkillDefinition> = new Map();

export function registerSkill(skill: SkillDefinition): void {
  skillRegistry.set(skill.name, skill);
}

// skills/weather.ts
registerSkill({
  name: 'weather',
  description: '查询指定位置的天气信息',
  triggerKeywords: ['天气', 'weather', '气温'],
  parameters: {
    type: 'object',
    properties: {
      location: { type: 'string', description: '城市名称' }
    },
    required: ['location']
  },
  execute: async (params, context) => {
    // 调用天气 API
  }
});
```

## 7. 项目目录结构

```
my-app/
├── app/                          # Next.js App Router
│   ├── api/                      # API 路由
│   │   ├── chat/
│   │   │   └── route.ts          # 对话接口
│   │   ├── skills/
│   │   │   └── execute/
│   │   │       └── route.ts      # 技能执行接口
│   │   └── knowledge/
│   │       ├── upload/
│   │       │   └── route.ts      # 文档上传
│   │       └── search/
│   │           └── route.ts      # 知识库检索
│   ├── login/
│   │   └── page.tsx              # 登录页
│   ├── register/
│   │   └── page.tsx              # 注册页
│   ├── chat/
│   │   └── page.tsx              # 对话主页
│   ├── knowledge/
│   │   └── page.tsx              # 知识库管理
│   ├── skills/
│   │   └── page.tsx              # 技能中心
│   ├── settings/
│   │   └── page.tsx              # 设置页
│   ├── layout.tsx                # 根布局
│   └── page.tsx                  # 首页重定向
├── components/                   # 公共组件
│   ├── common/                   # 通用组件
│   ├── chat/                     # 对话相关组件
│   ├── knowledge/                # 知识库相关组件
│   └── skills/                   # 技能相关组件
├── hooks/                        # 自定义 Hooks
├── stores/                       # Zustand 状态管理
│   ├── chatStore.ts              # 对话状态
│   ├── userStore.ts              # 用户状态
│   └── settingsStore.ts          # 设置状态
├── services/                     # 服务端逻辑
│   ├── llm/                      # 大模型客户端
│   │   └── zhipuClient.ts
│   ├── skills/                   # 技能执行引擎
│   │   ├── registry.ts
│   │   ├── weather.ts
│   │   └── geocode.ts
│   ├── knowledge/                # 知识库服务
│   │   ├── parser.ts
│   │   ├── embedding.ts
│   │   └── vectorStore.ts
│   └── storage/                  # 文件存储
├── types/                        # TypeScript 类型定义
├── utils/                        # 工具函数
├── lib/                          # 第三方库配置
│   ├── supabase.ts
│   └── mui.ts
└── public/                       # 静态资源
```

## 8. 扩展性设计

### 8.1 Agent 扩展预留

为后续 Agent 功能预留以下扩展点：

1. **工具调用协议**: 基于 OpenAI Function Calling 标准设计技能接口
2. **记忆系统**: 对话历史 + 长期记忆向量存储架构
3. **任务规划**: 预留任务分解和执行链的接口
4. **多 Agent 协作**: 支持多角色 Agent 定义和消息路由

### 8.2 模块化原则

1. **技能插件化**: 每个技能独立文件，通过注册表动态加载
2. **模型可切换**: LLM 客户端抽象接口，支持多模型接入
3. **存储可替换**: 向量数据库和文件存储通过接口抽象
4. **状态分层**: 本地状态、服务端状态、持久化状态分层管理
