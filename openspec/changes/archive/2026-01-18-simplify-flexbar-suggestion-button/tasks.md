# Implementation Tasks

## 1. 更新 Manifest 配置

- [x] 1.1 修改 `manifest.json` 中 suggestions 按钮的 `keyType` 从 `dynamic` 改为
      `default`
- [x] 1.2 更新 `clickable` 配置为 `true` 以支持点击
- [x] 1.3 调整按钮宽度和样式配置

## 2. 重构 FlexbarRenderer 模块

- [x] 2.1 修改 `renderSuggestions()` 方法，只渲染第一个建议
- [x] 2.2 将 `plugin.dynamickey.*` API 调用改为 `plugin.draw()` API
- [x] 2.3 移除 `dynamicKeysState` 和相关状态管理代码
- [x] 2.4 简化 `clearSuggestions()` 方法，使用 `plugin.draw()` 清空显示
- [x] 2.5 更新 `handleSuggestionClick()` 方法，移除 index/userData 处理

## 3. 更新插件主逻辑

- [x] 3.1 修改 `plugin.js` 中的 `plugin.data` 事件处理，适配新的点击数据结构
- [x] 3.2 更新 `plugin.alive` 事件中的建议按钮初始化逻辑
- [x] 3.3 确保 WebSocket 消息处理与新的单建议模式兼容

## 4. 配置更新

- [x] 4.1 更新 `CONFIG.renderer.maxSuggestions` 从 5 改为 1
- [x] 4.2 移除不再使用的 dynamic key 相关配置选项

## 5. 测试验证

- [x] 5.1 验证建议显示正常（只显示第一个）
- [x] 5.2 验证点击反馈正常工作
- [x] 5.3 验证连接/断开状态下的行为
- [x] 5.4 验证建议更新时的渲染
