# LoomFlexbarPlugin 技术设计方案

## 1. 项目概述

### 1.1 目标

开发一个 Flexbar 插件，在 Flexbar 设备上实时显示来自 Loom AI
的智能输入建议，用户点击建议后通知 Loom 扩展进行输入。

### 1.2 核心功能

- 通过 WebSocket 与 Loom 浏览器扩展保持实时连接
- 显示 Loom 连接状态（已连接/未连接）
- 在 Flexbar 设备上同步显示 Loom 中正在显示的建议
- 用户点击建议时通知 Loom 扩展执行输入操作
- 提供视觉反馈和状态指示

## 2. 架构设计

### 2.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                    Loom Browser Extension                    │
│  ┌──────────────┐        ┌─────────────────┐               │
│  │  Background  │───────►│ Content Script  │               │
│  │   (Agent)    │        │   (Hint UI)     │               │
│  │  ┌────────┐  │        └─────────────────┘               │
│  │  │WebSocket│  │                                          │
│  │  │ Client │  │                                           │
│  └──┴────┬───┴──┘                                          │
│         │                                                    │
│         │ Generate Suggestion                               │
│         └─────────────────────────┐                         │
└───────────────────────────────────┼─────────────────────────┘
                                    │
                          ┌─────────▼──────────┐
                          │   Supabase Edge    │
                          │    Function        │
                          └─────────┬──────────┘
                                    │
                          ┌─────────▼──────────┐
                          │  Suggestions DB    │
                          └────────────────────┘
                                    
                 WebSocket (双向通信)
                 ┌─────────────────────┐
                 │ Loom → Flexbar:     │
                 │ • 建议更新          │
                 │ • 连接状态          │
                 │                     │
                 │ Flexbar → Loom:     │
                 │ • 用户点击事件      │
                 └──────────┬──────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│                  LoomFlexbarPlugin                           │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Plugin Backend (Node.js)                 │  │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  │  │
│  │  │ WebSocket   │  │ Suggestion   │  │ Connection │  │  │
│  │  │   Server    │  │   Manager    │  │  Status    │  │  │
│  │  └──────┬──────┘  └──────┬───────┘  └─────┬──────┘  │  │
│  │         │                │                 │          │  │
│  │         └────────────────┴─────────────────┘          │  │
│  │                          │                             │  │
│  └──────────────────────────┼─────────────────────────────┘│
│                             │                              │
│  ┌──────────────────────────▼─────────────────────────────┐│
│  │            Flex SDK (@eniac/flexdesigner)              ││
│  │  • plugin.on('plugin.alive')                          ││
│  │  • plugin.on('plugin.data')                           ││
│  │  • plugin.draw() / plugin.dynamickey.*                ││
│  └────────────────────────────────────────────────────────┘│
└──────────────────────────┬──────────────────────────────────┘
                           │
                ┌──────────▼───────────┐
                │   Flexbar Device     │
                │  (Display & Input)   │
                └──────────────────────┘
```

### 2.2 通信方案：WebSocket

**方案描述**：

1. Flexbar 插件启动本地 WebSocket 服务器（`ws://localhost:7788`）
2. Loom 浏览器扩展在 background 中作为 WebSocket 客户端连接到 Flexbar 插件
3. 双向实时通信：
   - **Loom → Flexbar**：发送建议更新、状态变化
   - **Flexbar → Loom**：发送用户点击事件、连接状态

**方案优势**：

- **双向实时通信**：支持双向消息传递，实时响应
- **状态同步**：Loom 可以主动推送建议状态到 Flexbar
- **低延迟**：WebSocket 连接保持长连接，无需重复握手
- **架构清晰**：Flexbar 作为硬件设备的服务端，浏览器扩展作为客户端
- **输入控制**：Flexbar 只负责显示和事件通知，输入由 Loom 扩展统一控制

**消息协议**：

```json
// Loom → Flexbar: 建议更新
{
  "type": "suggestions_update",
  "data": {
    "suggestions": [...],
    "visible": true
  }
}

// Loom → Flexbar: 连接状态
{
  "type": "status_update",
  "data": {
    "connected": true,
    "version": "1.0.0"
  }
}

// Flexbar → Loom: 用户点击建议
{
  "type": "suggestion_clicked",
  "data": {
    "suggestionId": "uuid-xxx"
  }
}
```

## 3. 模块设计

### 3.1 目录结构

```
LoomFlexbarPlugin/
├── src/
│   ├── plugin.js                    # 插件主入口
│   ├── modules/
│   │   ├── websocket-server.js      # WebSocket 服务器
│   │   ├── suggestion-manager.js    # 建议状态管理
│   │   ├── flexbar-renderer.js      # Flexbar UI 渲染
│   │   └── connection-status.js     # 连接状态管理
│   ├── config/
│   │   └── default.js               # 默认配置
│   └── utils/
│       ├── logger.js                # 日志工具
│       └── debounce.js              # 防抖工具
├── com.bbfat.loomflexbarplugin.plugin/
│   ├── backend/
│   │   └── plugin.cjs               # 编译后的插件
│   ├── manifest.json                # 插件清单
│   ├── config.json                  # 插件配置
│   └── ui/
│       └── suggestions.vue          # 配置界面（可选）
├── package.json
├── rollup.config.mjs
├── Design.md                        # 本文档
└── README.md
```

### 3.2 核心模块

#### 3.2.1 WebSocket Server 模块 (`websocket-server.js`)

**职责**：

- 启动本地 WebSocket 服务器监听连接（默认端口 7788）
- 接受来自 Loom 扩展的客户端连接
- 接收来自 Loom 的建议更新和状态变化消息
- 发送用户点击事件到 Loom 客户端
- 管理多个客户端连接（如果支持多个 Loom 实例）
- 维护连接状态

#### 3.2.2 Suggestion Manager 模块 (`suggestion-manager.js`)

**职责**：

- 同步和管理来自 Loom 的建议列表状态
- 确保 Flexbar 显示的建议与 Loom 中正在显示的建议一致
- 处理建议文本截断和格式化
- 通知 UI 更新

#### 3.2.3 Flexbar Renderer 模块 (`flexbar-renderer.js`)

**职责**：

- 使用 Flex SDK 在 Flexbar 上渲染建议列表
- 渲染 Loom 连接状态指示器
- 管理 dynamic keys 的创建和清除
- 处理按键样式、布局和视觉反馈
- 显示占位符和加载状态

#### 3.2.4 Connection Status 模块 (`connection-status.js`)

**职责**：

- 监控与 Loom 扩展的 WebSocket 连接状态
- 管理连接状态的变化（已连接/连接中/已断开）
- 提供连接状态查询接口
- 通知 UI 更新连接状态显示

### 3.3 主插件文件 (`plugin.js`)

**职责**：

- 初始化所有核心模块
- 启动 WebSocket 服务器监听 Loom 连接
- 监听 Flex SDK 事件（plugin.alive、plugin.data）
- 处理 WebSocket 消息并更新 UI
- 处理用户点击事件并通知 Loom

**工作流程**：

1. **插件启动**：
   - 初始化 WebSocket 服务器、建议管理器、渲染器等模块
   - 启动 WebSocket 服务器监听端口 7788
   - 等待 Flexbar 设备连接（`plugin.alive` 事件）
   - 等待 Loom 扩展客户端连接

2. **接收建议更新**：
   - 从 WebSocket 接收 Loom 发送的 `suggestions_update` 消息
   - 更新建议管理器状态
   - 渲染建议列表到 Flexbar

3. **处理用户点击**：
   - 监听 `plugin.data` 事件（用户点击 Flexbar 按键）
   - 通过 WebSocket 发送 `suggestion_clicked` 消息到 Loom 客户端
   - Loom 扩展负责执行实际的输入操作
   - 显示视觉反馈

4. **连接状态管理**：
   - 监听 WebSocket 客户端连接/断开事件
   - 更新连接状态指示器（已连接/未连接）
   - 当客户端断开时清除建议显示

## 4. Loom 浏览器扩展集成

### 4.1 Background Script 改造

在 `src/background/` 中添加 WebSocket 客户端模块：

**职责**：

- 连接到 Flexbar 插件的 WebSocket 服务器（`ws://localhost:7788`）
- 当生成新建议时，通过 WebSocket 发送到 Flexbar 服务器
- 接收来自 Flexbar 的用户点击事件
- 根据点击事件执行实际的输入操作（通过 content script）
- 同步建议显示/隐藏状态
- 处理连接断开和重连逻辑

### 4.2 建议状态同步

**关键点**：

- Loom 扩展维护当前建议的显示状态（visible/hidden）
- 当建议在浏览器中显示时，同步发送到 Flexbar
- 当建议在浏览器中隐藏时，通知 Flexbar 清除显示
- 确保 Flexbar 显示的建议与浏览器中一致

### 4.3 配置选项

在 Popup UI 中添加 Flexbar 集成开关和配置：

- 启用/禁用 Flexbar 集成
- WebSocket 端口配置（默认 7788）
- 连接状态显示

## 5. 配置文件

### 5.1 默认配置 (`src/config/default.js`)

**配置项说明**：

- **websocketPort**: WebSocket 服务器监听端口（默认 7788）
- **websocketHost**: WebSocket 服务器绑定地址（默认 `localhost`）
- **maxSuggestions**: 最大建议显示数量
- **maxTextLength**: 建议文本最大长度（超出部分截断）
- **logLevel**: 日志级别（debug/info/warn/error）
- **ui.colors**: UI 配色方案
  - primary: 主色调
  - connected: 已连接状态颜色
  - disconnected: 未连接状态颜色
  - success: 成功反馈颜色
- **ui.keyWidth**: 按键宽度
- **ui.showConnectionStatus**: 是否显示连接状态指示器

### 5.2 Manifest 配置 (`manifest.json`)

**关键配置项**：

- **name**: 插件名称 "LoomFlexbarPlugin"
- **uuid**: 唯一标识符 "com.bbfat.loomflexbarplugin"
- **entry**: 入口文件 "backend/plugin.cjs"
- **sdk.version**: 要求 Flex SDK 版本
- **os**: 支持的操作系统（macOS 10.15+, Windows 10+）
- **device**: 支持的设备（flexbar）

**keyLibrary 配置**：

包含两类按键：

1. **连接状态指示器**：
   - cid: `com.bbfat.loomflexbarplugin.status`
   - 显示 Loom 连接状态
   - 不可点击，仅用于状态展示

2. **建议容器**：
   - cid: `com.bbfat.loomflexbarplugin.suggestions`
   - keyType: `container`
   - 动态显示建议列表
   - 支持点击交互

**多语言支持**：

- 英文（en）
- 中文（zh）

## 6. 依赖管理

### 6.1 核心依赖

- **@eniac/flexdesigner**: Flex SDK，用于与 Flexbar 设备交互
- **ws**: WebSocket 客户端库，用于连接 Loom 扩展

### 6.2 开发依赖

- **rollup**: 模块打包工具
- **@rollup/plugin-commonjs**: CommonJS 模块支持
- **@rollup/plugin-node-resolve**: Node 模块解析
- **@rollup/plugin-json**: JSON 文件导入支持

## 7. 技术挑战与解决方案

### 7.1 WebSocket 连接管理

**挑战**：

- 网络不稳定导致连接断开
- Loom 扩展可能未启动或已关闭
- 多个客户端连接管理
- 需要处理客户端断开重连

**解决方案**：

- 服务器端维护客户端连接列表
- 显示连接状态指示器（已连接/未连接）
- 心跳检测维持连接活性
- 客户端断开时自动清除建议显示
- 支持客户端重连后恢复状态同步

### 7.2 状态同步问题

**挑战**：

- Flexbar 显示的建议需要与 Loom 中的建议保持同步
- 建议的显示/隐藏状态需要实时同步
- 可能存在消息延迟或丢失

**解决方案**：

- Loom 扩展维护建议的权威状态
- 每次状态变化都通过 WebSocket 广播
- Flexbar 被动接收更新，不主动修改状态
- 实现消息确认机制

### 7.3 用户交互响应

**挑战**：

- 用户在 Flexbar 点击建议后需要快速反馈
- 输入操作由 Loom 执行，存在延迟
- 需要处理输入失败的情况

**解决方案**：

- 点击后立即显示视觉反馈（颜色变化）
- 通过 WebSocket 快速发送点击事件
- Loom 执行输入后返回结果消息
- 根据结果更新 UI（成功/失败状态）

### 7.4 安全性

**挑战**：

- WebSocket 服务器可能被其他程序连接
- 恶意程序可能发送伪造的建议或点击事件

**解决方案**：

- WebSocket 服务器绑定到 localhost only
- 可选：添加简单的握手验证
- 限制消息频率，防止洪泛攻击
- 记录所有操作日志

## 8. 测试策略

### 8.1 单元测试

**测试目标**：

- Suggestion Manager 的状态管理逻辑
- Connection Status 的状态变化
- 文本截断和格式化功能
- WebSocket 消息解析

### 8.2 集成测试

**测试目标**：

- WebSocket 服务器启动和客户端接入
- 建议更新消息的接收和处理
- 用户点击事件的发送
- 客户端断开和重连处理
- Flexbar 渲染逻辑

### 8.3 端到端测试

**测试流程**：

1. 启动 Flexbar 插件（WebSocket 服务器）
2. 启动 Loom 浏览器扩展（WebSocket 客户端连接到 Flexbar）
3. 验证 Flexbar 上连接状态显示为"已连接"
4. 在浏览器中触发建议生成
5. 验证建议显示在 Flexbar 上
6. 点击 Flexbar 上的建议
7. 验证文本输入到浏览器的目标输入框
8. 关闭 Loom 扩展，验证连接状态变为"未连接"

## 9. 部署与发布

### 9.1 构建流程

**开发模式**：

- 运行 `npm run dev` 进行增量编译
- 支持热重载，方便调试

**生产构建**：

- 运行 `npm run build` 生成优化后的代码
- 输出到 `com.bbfat.loomflexbarplugin.plugin/backend/` 目录

### 9.2 安装指南

**Flexbar 插件安装**：

1. 将构建后的 `com.bbfat.loomflexbarplugin.plugin` 文件夹复制到 Flexbar 插件目录
2. 在 FlexDesigner 中刷新插件列表
3. 将 "连接状态" 和 "AI Suggestions" 按键添加到 Profile
4. 保存并同步到 Flexbar 设备

**Loom 扩展配置**：

1. 在 Loom 浏览器扩展设置中启用 Flexbar 集成
2. 配置 WebSocket 服务器地址（默认 `ws://localhost:7788`）
3. 重启扩展以连接到 Flexbar WebSocket 服务器

### 9.3 系统要求

**操作系统**：

- macOS 10.15+
- Windows 10+

**网络**：

- 确保 localhost 端口 7788 未被占用
- 防火墙允许本地回环连接（通常默认允许）

## 10. 未来优化方向

### 10.1 功能增强

- [ ] 支持建议预览（显示完整文本）
- [ ] 支持建议历史记录浏览
- [ ] 支持用户自定义建议显示顺序
- [ ] 支持多语言建议
- [ ] 支持建议分类标签

### 10.2 用户体验

- [ ] 添加动画效果（建议出现/消失、连接状态切换）
- [ ] 支持主题自定义
- [ ] 添加声音/震动反馈
- [ ] 显示建议元数据（生成时间、来源等）
- [ ] 支持手势操作（滑动切换建议）

### 10.3 性能优化

- [ ] 优化 WebSocket 消息传输（压缩、批处理）
- [ ] 优化 Flexbar 渲染性能（减少重绘）
- [ ] 减少内存占用
- [ ] 实现增量更新（仅更新变化的建议）

### 10.4 集成扩展

- [ ] 支持多个 Flexbar 设备同时连接
- [ ] 支持其他硬件设备（Stream Deck、Macro Pad）
- [ ] 支持远程连接（通过云服务）
- [ ] 支持 IDE 集成（VSCode、JetBrains）

## 11. 参考资料

- [Flex SDK 官方文档](https://flexdocumentation.readthedocs.io/)
- [Loom 项目设计规范](../../DESIGN_SPEC.md)
- [WebSocket (ws) 库文档](https://github.com/websockets/ws)
- [WebSocket 协议规范](https://tools.ietf.org/html/rfc6455)

## 12. FAQ

### Q1: 为什么使用 WebSocket 而不是 HTTP？

A: WebSocket 方案的优势：

1. **双向实时通信**：支持 Loom 向 Flexbar 推送建议，也支持 Flexbar 向 Loom
   发送点击事件
2. **状态同步**：保持长连接，可以实时同步建议的显示/隐藏状态
3. **低延迟**：无需重复建立连接，减少握手开销
4. **架构清晰**：Flexbar 作为硬件设备插件的服务端，Loom 扩展作为客户端连接

### Q2: Flexbar 插件为什么不直接控制输入？

A: 采用"通知 Loom 执行输入"的方案有以下好处：

1. **统一管理**：输入逻辑集中在 Loom 扩展中，便于维护和更新
2. **跨平台兼容**：避免在 Flexbar 插件中处理复杂的系统输入 API
3. **权限管理**：浏览器扩展的输入权限更容易获取和管理
4. **状态一致性**：Loom 知道输入的结果，可以更新 UI 状态

### Q3: 如何处理 Loom 扩展未启动的情况？

A: Flexbar 插件会显示连接状态指示器：

- **未连接**：显示灰色/红色状态，提示用户启动 Loom 扩展并连接
- **已连接**：显示绿色状态，表示 Loom 扩展已成功连接
- **等待连接**：Flexbar WebSocket 服务器持续运行，等待客户端连接

### Q4: 是否支持多个 Loom 扩展实例同时连接？

A: 当前设计支持多个 WebSocket 客户端（Loom 扩展）连接到同一个 Flexbar
服务器。服务器会广播建议更新到所有连接的客户端。未来可以支持客户端筛选和独立控制。

### Q5: 如何确保建议状态同步？

A: 采用以下机制：

1. **Loom 为权威状态源**：所有状态变化都由 Loom 发起
2. **Flexbar 被动更新**：只根据收到的消息更新显示，不主动修改状态
3. **完整状态推送**：每次更新都发送完整的建议列表，避免增量同步的复杂性
4. **连接建立时同步**：Flexbar 连接时，Loom 发送当前状态

---

**文档版本**: v2.1\
**最后更新**: 2026-01-18\
**作者**: BBfat\
**更新内容**:

- 通信方案从 HTTP 改为 WebSocket
- 修正架构：Flexbar 插件作为 WebSocket 服务器，Loom 扩展作为客户端
- 输入控制从 Flexbar 移至 Loom
- 新增连接状态显示
- 新增建议状态同步机制
- 简化实现细节，保留架构设计
