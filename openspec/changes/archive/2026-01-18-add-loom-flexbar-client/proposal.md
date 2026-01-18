# Change: 在 Loom 扩展中添加 Flexbar WebSocket 客户端集成

## Why

LoomFlexbarPlugin 已经实现了 WebSocket 服务器,可以在 Flexbar 设备上显示建议。但是 Loom 浏览器扩展端还没有实现 WebSocket 客户端来与 Flexbar 通信。需要在 background script 中添加 WebSocket 客户端,实现建议的双向同步和用户点击事件的处理。

## What Changes

- 在 `src/background/` 中添加 `flexbar-client.ts` 模块,实现 WebSocket 客户端
- 连接到 Flexbar 插件的 WebSocket 服务器 (`ws://localhost:7788`)
- 当 LoomAgent 生成建议时,通过 WebSocket 发送到 Flexbar
- 接收 Flexbar 发送的用户点击事件 (`suggestion_clicked`)
- 根据点击事件通过 content script 执行实际的输入操作
- 在 popup UI 中添加 Flexbar 集成开关和连接状态显示
- 支持自动重连和错误处理

## Impact

- **Affected specs**: 新增 `flexbar-loom-integration` capability
- **Affected code**:
  - `src/background/flexbar-client.ts` - 新增 WebSocket 客户端模块
  - `src/background/loom-agent/index.ts` - 集成 Flexbar 客户端,发送建议
  - `src/popup/App.tsx` - 添加 Flexbar 集成开关和状态显示
  - `src/lib/storage.ts` - 添加 Flexbar 集成配置存储
  - `src/lib/message.ts` - 可能需要添加新的消息类型

## Dependencies

- 依赖已完成的 `flexbar-websocket-integration` 规范 (Flexbar 插件端)
- 依赖现有的 LoomAgent 建议生成流程
- 依赖现有的 content script 消息通信机制
