# 设计文档: Flexbar UI 渲染和交互

## Context

LoomFlexbarPlugin 需要在 Flexbar 硬件设备上实时显示来自 Loom AI 的智能建议。Flexbar 是一个物理输入设备,通过 Flex SDK 提供的 API 进行交互。当前已实现 WebSocket 通信层,但缺少完整的 UI 渲染层。

**关键约束**:
- Flexbar 设备的按键数量和尺寸有限
- 需要使用 Flex SDK 的 dynamic keys 功能动态创建/删除建议按键
- 渲染更新需要通过 `plugin.draw()` API 进行
- 用户交互通过 `plugin.data` 事件接收

## Goals / Non-Goals

**Goals**:
- 使用 dynamic keys 动态渲染建议列表
- 提供清晰的视觉反馈(连接状态、点击反馈、加载状态)
- 优雅处理建议数量变化(增加、减少、清空)
- 支持建议文本的智能截断和格式化

**Non-Goals**:
- 不实现复杂的动画效果(Flexbar 硬件限制)
- 不支持建议的拖拽排序
- 不实现建议的本地缓存或持久化

## Decisions

### 决策 1: 使用 Dynamic Keys Container

**选择**: 使用 Flex SDK 的 dynamic keys 功能,在容器内动态创建建议按键

**理由**:
- 建议数量是动态变化的(0-N 个)
- 避免预先创建固定数量的按键
- 更灵活,支持未来扩展(如建议分类)

**替代方案**:
- 预创建固定数量的按键(如 5 个) - 但限制了建议数量,不够灵活
- 使用单个多状态按键 - 但无法同时显示多个建议

### 决策 2: 建议文本截断策略

**选择**: 在渲染前截断建议文本,最大长度 50 字符,超出部分使用 "..." 

**理由**:
- Flexbar 按键显示区域有限
- 过长文本影响可读性
- 用户通常通过前几个字就能识别建议

**配置**: 最大长度可通过配置文件调整

### 决策 3: 连接状态视觉反馈

**选择**: 使用文本 + 颜色区分连接状态
- 已连接: 绿色背景 + "Connected" 文本
- 未连接: 红色背景 + "Disconnected" 文本

**理由**:
- 简单直观,用户一眼可识别
- 与 Design.md 中的要求一致
- Flexbar SDK 支持设置背景颜色

### 决策 4: 建议点击反馈

**选择**: 点击建议后立即改变按键颜色,显示 "发送中..." 状态

**理由**:
- WebSocket 消息发送到 Loom 扩展需要时间
- 实际输入由 Loom 执行,存在延迟
- 立即反馈提升用户体验

**实现**: 点击后按键变为蓝色,持续 500ms 后恢复

## Architectural Overview

```
┌─────────────────────────────────────────────────┐
│            Plugin.js (Main)                     │
│  ┌─────────────┐  ┌──────────────┐             │
│  │  WebSocket  │  │ Suggestion   │             │
│  │   Server    │→→│  Manager     │             │
│  └─────────────┘  └──────┬───────┘             │
│                           │                      │
│                           ↓                      │
│  ┌────────────────────────────────────────────┐│
│  │      Flexbar Renderer (NEW)                ││
│  │  ┌──────────────────────────────────────┐ ││
│  │  │ renderSuggestions(suggestions)       │ ││
│  │  │ clearSuggestions()                   │ ││
│  │  │ renderConnectionStatus(isConnected)  │ ││
│  │  │ handleSuggestionClick(key)           │ ││
│  │  └──────────────────────────────────────┘ ││
│  └────────────────────────────────────────────┘│
│                    │                             │
│                    ↓                             │
│  ┌────────────────────────────────────────────┐│
│  │         Flex SDK (@eniac/flexdesigner)     ││
│  │  • plugin.draw()                           ││
│  │  • plugin.dynamickey.*                     ││
│  └────────────────────────────────────────────┘│
└─────────────────────────────────────────────────┘
                     │
                     ↓
         ┌──────────────────────┐
         │   Flexbar Device     │
         └──────────────────────┘
```

## Flexbar Renderer API 设计

```javascript
class FlexbarRenderer {
  constructor(options) {
    this.maxSuggestions = options.maxSuggestions || 5;
    this.maxTextLength = options.maxTextLength || 50;
  }

  // 渲染建议列表到 Flexbar
  renderSuggestions(serialNumber, containerKey, suggestions) {
    // 1. 清除现有 dynamic keys
    // 2. 创建新的 dynamic keys
    // 3. 为每个建议设置文本、样式
    // 4. 调用 plugin.draw() 更新
  }

  // 清除所有建议显示
  clearSuggestions(serialNumber, containerKey) {
    // 清除 dynamic keys
  }

  // 渲染连接状态指示器
  renderConnectionStatus(serialNumber, statusKey, isConnected) {
    // 更新状态键的文本和颜色
  }

  // 处理建议点击,显示反馈
  handleSuggestionClick(serialNumber, suggestionKey) {
    // 改变按键颜色,显示 "发送中..."
    // 500ms 后恢复
  }

  // 内部方法: 截断文本
  _truncateText(text, maxLength) {
    return text.length > maxLength 
      ? text.substring(0, maxLength - 3) + '...' 
      : text;
  }
}
```

## Flex SDK 关键 API 参考

基于现有代码和 Flex SDK 文档:

1. **plugin.draw(serialNumber, key, type)** - 更新按键显示
   - `type`: 'draw' | 'clear' | 'update'

2. **plugin.dynamickey.create()** - 创建动态按键
   - 在 container 内创建子按键

3. **plugin.dynamickey.clear()** - 清除动态按键

4. **Key 对象结构**:
   ```javascript
   {
     uid: 'unique-id',
     cid: 'com.bbfat.loomflexbarplugin.suggestions',
     title: '建议文本',
     style: {
       showTitle: true,
       showIcon: false,
       backgroundColor: '#color'
     },
     data: { ... }
   }
   ```

## Risks / Trade-offs

### 风险 1: Dynamic Keys API 限制

**风险**: Flex SDK 的 dynamic keys 功能可能有数量限制或性能问题

**缓解**: 
- 限制最大建议数量为 5 个
- 如发现性能问题,可切换为固定数量按键方案

### 风险 2: 渲染频率过高

**风险**: 建议更新过于频繁可能导致 Flexbar 刷新闪烁

**缓解**:
- 在 SuggestionManager 中添加防抖逻辑
- 仅在建议实际变化时才调用渲染

### 风险 3: 文本截断可能丢失关键信息

**风险**: 截断后的建议文本可能不够清晰

**缓解**:
- 优先保留建议开头部分
- 配置项允许调整最大长度
- 未来可考虑添加滚动显示或预览功能

## Migration Plan

**步骤**:
1. 创建 `flexbar-renderer.js` 模块
2. 在 `plugin.js` 中集成渲染器
3. 修改 `suggestionManager` 的回调,调用渲染器
4. 修改 `connectionStatus` 的回调,调用渲染器
5. 测试各种场景(建议更新、连接断开、点击反馈)

**回滚**: 如遇问题,可暂时保留当前的占位符实现,禁用动态渲染

## Open Questions

1. Flex SDK 的 dynamic keys 是否支持设置单个按键的背景颜色?
   - 需要查阅 SDK 文档或测试验证
   - 如不支持,可能需要使用图标来区分状态

2. 是否需要支持建议的排序或优先级显示?
   - 当前假设 Loom 扩展已经按优先级排序
   - 未来可在渲染器中添加排序逻辑

3. 点击反馈的持续时间 (500ms) 是否合适?
   - 可能需要根据实际网络延迟调整
   - 建议作为配置项
