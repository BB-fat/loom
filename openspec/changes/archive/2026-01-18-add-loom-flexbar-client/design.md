# 设计文档: Loom Flexbar 客户端集成

## Context

Loom 是一个 AI 驱动的浏览器扩展,提供智能文本补全功能。LoomFlexbarPlugin 是一个 Flexbar 设备插件,通过 WebSocket 服务器在 Flexbar 设备上显示建议。现在需要在 Loom 扩展中添加 WebSocket 客户端,实现与 Flexbar 的双向通信。

### 架构图

```
┌─────────────────────────────────────────────┐
│       Loom Browser Extension                │
│  ┌───────────────────────────────────────┐  │
│  │       Background Script               │  │
│  │  ┌────────────┐    ┌───────────────┐ │  │
│  │  │ LoomAgent  │───►│FlexbarClient │ │  │
│  │  │            │    │  (WebSocket) │ │  │
│  │  └────────────┘    └───────┬───────┘ │  │
│  │        │                   │          │  │
│  └────────┼───────────────────┼──────────┘  │
│           │                   │              │
│           │ dispatchSuggestion│              │
│           ▼                   │              │
│  ┌─────────────────┐          │              │
│  │ Content Script  │          │              │
│  │   (Hint UI)     │◄─────────┘              │
│  └─────────────────┘   acceptSuggestion      │
└─────────────────────────────────────────────┘
                        │
              WebSocket │ ws://localhost:7788
                        │
┌───────────────────────▼─────────────────────┐
│      LoomFlexbarPlugin                      │
│  ┌────────────────────────────────────────┐ │
│  │    WebSocket Server (port 7788)        │ │
│  └────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────┐ │
│  │    Flexbar Renderer                    │ │
│  └────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘
                        │
                        ▼
              ┌─────────────────┐
              │ Flexbar Device  │
              └─────────────────┘
```

## Goals / Non-Goals

### Goals
- 在 Loom 扩展的 background script 中实现 WebSocket 客户端
- 当生成建议时,自动发送到 Flexbar 设备
- 接收 Flexbar 的用户点击事件,执行输入操作
- 提供 Flexbar 集成的启用/禁用开关
- 显示连接状态(已连接/未连接)
- 支持自动重连

### Non-Goals
- 不修改 LoomAgent 的核心建议生成逻辑
- 不修改 Flexbar 插件的实现
- 不支持远程连接(仅 localhost)
- 暂不支持多个 Flexbar 设备

## Decisions

### Decision 1: WebSocket 客户端位置

**选择**: 将 WebSocket 客户端实现为独立模块 `flexbar-client.ts` 放在 `src/background/` 目录

**理由**:
- Background script 是唯一持久运行的脚本,适合维护 WebSocket 长连接
- LoomAgent 也在 background script 中,便于集成
- 独立模块便于测试和维护

**替代方案**:
- ~~放在 LoomAgent 内部~~ - 会增加 LoomAgent 的复杂度,违反单一职责原则

### Decision 2: 消息协议

**选择**: 使用 JSON 消息格式,遵循 Flexbar 插件已定义的协议

```typescript
// Loom → Flexbar: 建议更新
{
  type: "suggestions_update",
  data: {
    suggestions: Suggestion[],
    visible: boolean
  }
}

// Loom → Flexbar: 状态更新
{
  type: "status_update",
  data: {
    connected: true,
    version: "1.0.0"
  }
}

// Flexbar → Loom: 用户点击
{
  type: "suggestion_clicked",
  data: {
    suggestionId: string
  }
}
```

**理由**:
- 与 Flexbar 插件保持协议一致
- JSON 易于调试和扩展

### Decision 3: 建议同步时机

**选择**: 在 LoomAgent.sendSuggestion() 之后,通过 tap operator 同步发送到 Flexbar

```typescript
tap((suggestion) => {
  this.sendSuggestion(suggestion, tabId);
  flexbarClient.sendSuggestions([suggestion], true); // 发送到 Flexbar
})
```

**理由**:
- 确保 content script 和 Flexbar 同时收到建议
- 不影响现有的建议生成流程
- tap operator 的副作用不会阻塞主流程

**替代方案**:
- ~~只在 content script 显示时才发送~~ - 会增加复杂度,需要监听 content script 状态

### Decision 4: 点击事件处理

**选择**: Flexbar 发送点击事件后,由 Loom 扩展的 content script 执行实际输入

**流程**:
1. 用户在 Flexbar 上点击建议
2. Flexbar 插件发送 `suggestion_clicked` 消息到 Loom WebSocket 客户端
3. FlexbarClient 根据 suggestionId 查找对应的建议文本
4. 通过 sendMessage 发送 `acceptSuggestion` 消息到当前活动 tab
5. Content script 接收消息,执行文本插入

**理由**:
- 输入控制统一由 Loom 扩展管理
- Flexbar 只负责显示和事件通知
- 符合浏览器安全模型

### Decision 5: 连接管理

**选择**: 实现自动重连机制,重连延迟采用指数退避策略

```typescript
reconnectDelay = Math.min(1000 * Math.pow(2, attempt), 30000)
```

**理由**:
- Flexbar 插件可能在 Loom 扩展启动后才启动
- 网络波动可能导致连接断开
- 指数退避避免频繁重连消耗资源

**配置**:
- 初始延迟: 1 秒
- 最大延迟: 30 秒
- 最大重试次数: 无限制(直到用户禁用)

### Decision 6: 配置存储

**选择**: 使用 WXT storage API 存储 Flexbar 集成配置

```typescript
export const flexbarEnabled = storage.defineItem<boolean>(
  'local:flexbarEnabled',
  { defaultValue: false }
);

export const flexbarServerUrl = storage.defineItem<string>(
  'local:flexbarServerUrl',
  { defaultValue: 'ws://localhost:7788' }
);
```

**理由**:
- 与现有配置管理方式一致
- 支持跨浏览器同步(如需要)
- 类型安全

## Risks / Trade-offs

### Risk 1: WebSocket 连接失败

**风险**: Flexbar 插件未启动或端口被占用,导致连接失败

**缓解措施**:
- 实现自动重连机制
- 在 popup 中显示连接状态
- 添加详细的错误日志
- 连接失败不影响 Loom 的核心功能(浏览器中的建议显示)

### Risk 2: 消息同步延迟

**风险**: WebSocket 消息传输延迟导致 Flexbar 显示滞后

**缓解措施**:
- WebSocket 是本地连接,延迟极低(<1ms)
- 如有必要,可以添加消息队列和优先级机制

### Risk 3: 建议状态不一致

**风险**: Loom 和 Flexbar 显示的建议不一致

**缓解措施**:
- Loom 作为权威状态源
- 每次发送完整建议列表,而非增量更新
- 连接建立时发送当前状态

### Risk 4: 安全性

**风险**: WebSocket 服务器可能被其他程序连接

**缓解措施**:
- Flexbar WebSocket 服务器绑定到 localhost only
- 未来可以添加简单的握手验证(如 token)
- 记录所有操作日志

## Migration Plan

### Phase 1: 基础实现
1. 创建 FlexbarClient 类
2. 实现连接、断开、重连逻辑
3. 实现消息发送和接收
4. 集成到 LoomAgent

### Phase 2: UI 集成
1. 在 popup 中添加 Flexbar 开关
2. 显示连接状态
3. 添加配置选项(服务器地址)

### Phase 3: 测试和优化
1. 端到端测试
2. 错误处理优化
3. 性能监控

### Rollback Plan
如果出现严重问题:
1. 在 popup 中禁用 Flexbar 集成
2. FlexbarClient 自动断开连接
3. Loom 核心功能不受影响

## Open Questions

1. **是否需要支持多个建议显示?**
   - 当前 LoomAgent 只发送第一个建议到 content script
   - Flexbar 可以显示多个建议
   - 建议: 先实现单建议同步,后续扩展

2. **建议隐藏时是否通知 Flexbar?**
   - 当用户按 Escape 或切换焦点时,content script 隐藏建议
   - 是否需要同步到 Flexbar?
   - 建议: 暂不同步,保持 Flexbar 显示上一次的建议

3. **是否需要 Flexbar 特定的建议格式?**
   - Flexbar 屏幕较小,可能需要更短的建议
   - 建议: 先使用相同建议,后续可以添加截断逻辑

4. **连接状态如何持久化?**
   - 浏览器重启后是否自动连接?
   - 建议: 如果 flexbarEnabled 为 true,自动尝试连接
