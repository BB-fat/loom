# 实现任务清单

## 1. 创建 Flexbar Renderer 模块

- [x] 1.1 创建 `packages/LoomFlexbarPlugin/src/modules/flexbar-renderer.js` 文件
- [x] 1.2 实现 FlexbarRenderer 类的基础结构(constructor, 配置选项)
- [x] 1.3 实现建议文本截断方法 `_truncateText(text, maxLength)`
- [x] 1.4 实现建议文本格式化方法 `_formatSuggestionText(text)` (处理特殊字符)
- [ ] 1.5 添加单元测试验证文本处理功能

## 2. 实现建议列表渲染

- [x] 2.1 实现 `renderSuggestions(serialNumber, containerKey, suggestions)` 方法
- [x] 2.2 实现清除现有 dynamic keys 的逻辑
- [x] 2.3 实现创建新 dynamic keys 的逻辑(调用 Flex SDK API)
- [x] 2.4 为每个建议设置标题、样式、数据
- [x] 2.5 调用 `plugin.draw()` / `plugin.dynamickey.refresh()` 更新 Flexbar 显示
- [x] 2.6 实现最大建议数量限制逻辑
- [x] 2.7 添加日志记录(渲染开始、完成、截断警告)

## 3. 实现清除建议功能

- [x] 3.1 实现 `clearSuggestions(serialNumber, containerKey)` 方法
- [x] 3.2 清除所有 dynamic keys
- [x] 3.3 清理内部引用和状态
- [x] 3.4 调用 `plugin.dynamickey.refresh()` 更新为空状态

## 4. 实现连接状态渲染

- [x] 4.1 实现 `renderConnectionStatus(serialNumber, statusKey, isConnected)` 方法
- [x] 4.2 根据连接状态设置状态键的标题("Connected" / "Disconnected")
- [x] 4.3 根据连接状态设置背景颜色(绿色 / 红色)
- [x] 4.4 确保状态键设置为不可点击(display-only) - 在 manifest.json 中配置
- [x] 4.5 调用 `plugin.draw()` 更新状态显示

## 5. 实现建议点击反馈

- [x] 5.1 实现 `handleSuggestionClick(serialNumber, containerKey, index, userData)` 方法
- [x] 5.2 改变按键视觉状态为 "发送中"(蓝色背景 + "Sending..." 文本)
- [x] 5.3 调用 `plugin.dynamickey.draw()` 立即更新显示
- [x] 5.4 使用 setTimeout 在 500ms 后恢复按键状态
- [x] 5.5 实现防抖逻辑,防止重复点击
- [x] 5.6 添加点击状态追踪(Set)

## 6. 集成到主插件

- [x] 6.1 在 `plugin.js` 中导入 FlexbarRenderer 模块
- [x] 6.2 创建 FlexbarRenderer 实例(传入配置选项)
- [x] 6.3 修改 SuggestionManager 的回调,调用 renderer.renderSuggestionsDebounced()
- [x] 6.4 修改 ConnectionStatus 的回调,调用 renderer.renderConnectionStatus()
- [x] 6.5 在 `plugin.data` 事件处理中调用 renderer.handleSuggestionClick()
- [x] 6.6 确保传递正确的 serialNumber 和 key 对象

## 7. 错误处理

- [x] 7.1 在所有渲染方法中添加 try-catch 错误捕获
- [x] 7.2 处理 keyData 中找不到 key 的情况(log warning)
- [x] 7.3 处理 plugin.draw() 调用失败的情况
- [x] 7.4 处理 suggestions 数组格式错误的情况
- [x] 7.5 处理 dynamic keys API 调用失败的情况
- [x] 7.6 确保错误不会导致插件崩溃

## 8. 性能优化

- [x] 8.1 在渲染中添加防抖逻辑(renderSuggestionsDebounced, 100ms)
- [x] 8.2 实现建议对比,仅在实际变化时渲染(_suggestionsChanged)
- [x] 8.3 批量更新 dynamic keys,使用 refresh 减少 draw 调用次数
- [ ] 8.4 测量渲染时间,确保在 500ms 内完成
- [ ] 8.5 优化 keyData 查找(如有性能问题,考虑索引)

## 9. 配置文件

- [x] 9.1 在 plugin.js 中创建 CONFIG 对象集中管理配置
- [x] 9.2 添加 `maxSuggestions` 配置项(默认 5)
- [x] 9.3 添加 `maxTextLength` 配置项(默认 50)
- [x] 9.4 添加 `clickFeedbackDuration` 配置项(默认 500ms)
- [x] 9.5 添加 UI 颜色配置(connectedColor, disconnectedColor, sendingColor)
- [x] 9.6 在 FlexbarRenderer 构造函数中使用配置

## 10. Manifest 配置验证

- [x] 10.1 检查 `manifest.json` 中的 keyLibrary 配置
- [x] 10.2 添加 suggestions container 的 cid 和 keyType: "dynamic" 配置
- [x] 10.3 添加 status key 的 cid 和 clickable: false 配置
- [x] 10.4 添加中英文本地化字符串

## 11. 测试

- [ ] 11.1 单元测试: 文本截断功能
- [ ] 11.2 单元测试: 文本格式化(特殊字符处理)
- [ ] 11.3 集成测试: 建议渲染流程(接收消息 → 渲染)
- [ ] 11.4 集成测试: 建议清除流程(客户端断开 → 清除显示)
- [ ] 11.5 集成测试: 连接状态更新
- [ ] 11.6 集成测试: 点击反馈流程
- [ ] 11.7 端到端测试: Loom 扩展 → WebSocket → Flexbar 显示
- [ ] 11.8 边缘测试: 空建议、超长文本、快速更新、错误数据
- [ ] 11.9 性能测试: 渲染时间测量

## 12. 文档

- [ ] 12.1 更新 `README.md` 说明 UI 渲染功能
- [ ] 12.2 更新 `Design.md` 标记已实现的模块
- [ ] 12.3 添加配置选项说明文档
- [ ] 12.4 添加故障排查指南(常见问题和解决方案)
- [ ] 12.5 添加 Flex SDK API 使用示例和注释

## 13. 验收测试

- [ ] 13.1 验证场景: 启动插件 → Loom 扩展连接 → 状态显示 "Connected"
- [ ] 13.2 验证场景: 浏览器输入文本 → 建议出现在 Flexbar
- [ ] 13.3 验证场景: 点击 Flexbar 建议 → 文本输入到浏览器
- [ ] 13.4 验证场景: 关闭 Loom 扩展 → 状态显示 "Disconnected" → 建议清空
- [ ] 13.5 验证场景: 快速输入多个字符 → 建议实时更新 → 无闪烁
- [ ] 13.6 验证场景: 超长建议文本 → 正确截断显示
- [ ] 13.7 验证场景: 接收 10 个建议 → 仅显示前 5 个(配置限制)
