# 实现任务清单

## 1. 创建 FlexbarClient 模块

- [x] 1.1 创建 `src/background/flexbar-client.ts` 文件
- [x] 1.2 定义 FlexbarClient 类的基础结构 (constructor, private members)
- [x] 1.3 定义 WebSocket 消息类型接口 (FlexbarMessage, SuggestionsUpdateMessage, etc.)
- [x] 1.4 实现配置加载逻辑 (从 storage 读取 flexbarEnabled 和 flexbarServerUrl)
- [x] 1.5 添加连接状态管理 (connected/disconnected/connecting)

## 2. 实现 WebSocket 连接管理

- [x] 2.1 实现 `connect()` 方法 - 建立 WebSocket 连接
- [x] 2.2 实现 `disconnect()` 方法 - 关闭 WebSocket 连接
- [x] 2.3 监听 WebSocket 事件 (open, close, error, message)
- [x] 2.4 在 `onOpen` 事件中更新连接状态为 "connected"
- [x] 2.5 在 `onClose` 事件中更新连接状态为 "disconnected" 并触发重连
- [x] 2.6 在 `onError` 事件中记录错误日志
- [x] 2.7 添加初始化方法,根据配置决定是否连接

## 3. 实现自动重连机制

- [x] 3.1 实现 `scheduleReconnect()` 方法 - 使用 setTimeout 延迟重连
- [x] 3.2 实现指数退避算法 (初始 1秒, 最大 30秒)
- [x] 3.3 跟踪重连尝试次数 (reconnectAttempts)
- [x] 3.4 在成功连接后重置重连计数器
- [x] 3.5 在禁用 Flexbar 时取消所有重连定时器
- [x] 3.6 添加重连日志记录

## 4. 实现建议发送功能

- [x] 4.1 实现 `sendSuggestions(suggestions, visible)` 方法
- [x] 4.2 构造 `suggestions_update` 消息格式
- [x] 4.3 使用 `ws.send()` 发送 JSON 字符串
- [x] 4.4 检查连接状态,未连接时记录日志但不抛出错误
- [x] 4.5 添加建议缓存 (currentSuggestions), 用于重连后同步
- [x] 4.6 在连接建立时发送当前缓存的建议

## 5. 实现点击事件处理

- [x] 5.1 实现 `onMessage` 事件处理器
- [x] 5.2 解析收到的 JSON 消息
- [x] 5.3 处理 `suggestion_clicked` 消息类型
- [x] 5.4 根据 suggestionId 从缓存中查找对应的建议
- [x] 5.5 获取当前活动 tab
- [x] 5.6 通过 sendMessage 发送 `acceptSuggestion` 到 content script
- [x] 5.7 处理未找到建议或无活动 tab 的情况

## 6. 消息验证

- [x] 6.1 实现 `validateMessage(message)` 方法
- [x] 6.2 检查消息是否为有效 JSON
- [x] 6.3 检查消息是否有 "type" 字段
- [x] 6.4 验证 "type" 是否为已知类型
- [x] 6.5 对于 suggestion_clicked, 验证 data.suggestionId 存在
- [x] 6.6 无效消息记录警告日志并忽略

## 7. 配置存储

- [x] 7.1 在 `src/lib/storage.ts` 中定义 `flexbarEnabled` storage item
- [x] 7.2 定义 `flexbarServerUrl` storage item (默认 "ws://localhost:7788")
- [x] 7.3 在 FlexbarClient 中监听配置变化 (storage.watch)
- [x] 7.4 当 flexbarEnabled 从 false 变为 true 时,自动连接
- [x] 7.5 当 flexbarEnabled 从 true 变为 false 时,断开连接

## 8. 集成到 LoomAgent

- [x] 8.1 在 `src/background/loom-agent/index.ts` 中导入 FlexbarClient
- [x] 8.2 创建 FlexbarClient 单例实例
- [x] 8.3 在 LoomAgent 构造函数中初始化 FlexbarClient
- [x] 8.4 在 `sendSuggestion()` 之后添加 tap operator
- [x] 8.5 在 tap 中调用 `flexbarClient.sendSuggestions([suggestion], true)`
- [x] 8.6 确保 Flexbar 发送不影响主流程 (使用 try-catch)

## 9. Popup UI 集成

- [x] 9.1 在 `src/popup/App.tsx` 中添加 "Flexbar 集成" section
- [x] 9.2 添加启用/禁用 Flexbar 的 Switch 组件
- [x] 9.3 使用 useWXTStorage hook 绑定 flexbarEnabled
- [x] 9.4 显示连接状态指示器 (已连接/未连接)
- [x] 9.5 使用消息通信获取实时连接状态
- [x] 9.6 添加配置说明文本

## 10. 消息通信扩展

- [x] 10.1 在 `src/lib/message.ts` 中添加 `getFlexbarStatus` 消息类型
- [x] 10.2 在 `src/lib/message.ts` 中添加 `acceptSuggestion` 消息类型 (如果不存在)
- [x] 10.3 在 background script 中实现 `getFlexbarStatus` 消息处理器
- [x] 10.4 返回当前连接状态对象 { connected: boolean, enabled: boolean }

## 11. Content Script 支持

- [x] 11.1 检查 content script 是否已有 `acceptSuggestion` 消息处理器
- [x] 11.2 如果没有,在 `src/content/main.tsx` 或相关文件中添加
- [x] 11.3 实现文本插入逻辑 (与 Tab 键接受建议相同)
- [x] 11.4 处理无焦点元素或不支持的元素类型

## 12. 错误处理

- [x] 12.1 在所有异步方法中添加 try-catch
- [x] 12.2 WebSocket 错误不抛出,仅记录日志
- [x] 12.3 连接失败不影响 LoomAgent 正常工作
- [x] 12.4 建议发送失败不影响 content script 显示
- [x] 12.5 点击事件处理失败记录错误但不崩溃

## 13. 日志和调试

- [x] 13.1 添加详细的连接状态变化日志
- [x] 13.2 记录所有发送和接收的消息 (调试模式)
- [x] 13.3 记录重连尝试和延迟时间
- [x] 13.4 使用统一的日志前缀 "[flexbar-client]"

## 14. 单元测试 (可选)

- [ ] 14.1 测试消息验证逻辑
- [ ] 14.2 测试重连延迟计算
- [ ] 14.3 测试建议缓存管理
- [ ] 14.4 Mock WebSocket 进行集成测试

## 15. 集成测试

- [ ] 15.1 启动 LoomFlexbarPlugin (WebSocket 服务器)
- [ ] 15.2 启动 Loom 扩展并启用 Flexbar 集成
- [ ] 15.3 验证连接成功,popup 显示 "已连接"
- [ ] 15.4 在浏览器中触发建议生成
- [ ] 15.5 验证建议出现在 Flexbar 设备上
- [ ] 15.6 在 Flexbar 上点击建议
- [ ] 15.7 验证文本插入到浏览器输入框
- [ ] 15.8 关闭 LoomFlexbarPlugin
- [ ] 15.9 验证 Loom 显示 "未连接" 并尝试重连

## 16. 边缘场景测试

- [ ] 16.1 测试 Flexbar 插件未启动时的行为 (自动重连)
- [ ] 16.2 测试在建议生成过程中禁用 Flexbar 集成
- [ ] 16.3 测试快速启用/禁用 Flexbar 集成
- [ ] 16.4 测试网络波动导致的连接断开和恢复
- [ ] 16.5 测试收到格式错误的消息
- [ ] 16.6 测试点击不存在的 suggestionId

## 17. 文档

- [ ] 17.1 更新 README.md 说明 Flexbar 集成功能
- [ ] 17.2 添加 Flexbar 集成配置说明
- [ ] 17.3 添加故障排查指南 (连接失败、点击无响应等)
- [ ] 17.4 添加架构图说明数据流
- [ ] 17.5 在代码中添加 JSDoc 注释

## 18. 性能优化

- [x] 18.1 确保建议发送不阻塞主流程 (异步处理)
- [x] 18.2 限制建议缓存大小 (只保留最新 N 个)
- [x] 18.3 避免频繁的 storage 读写
- [ ] 18.4 测量 WebSocket 消息延迟

## 19. 验收测试

- [ ] 19.1 场景: 启动扩展 → 启用 Flexbar → 状态显示 "已连接"
- [ ] 19.2 场景: 输入文本 → 建议生成 → Flexbar 显示建议
- [ ] 19.3 场景: Flexbar 点击建议 → 浏览器插入文本
- [ ] 19.4 场景: 禁用 Flexbar → 连接关闭 → 状态显示 "未连接"
- [ ] 19.5 场景: 关闭 Flexbar 插件 → Loom 自动重连
- [ ] 19.6 场景: 重启浏览器 → 配置保持 → 自动连接
