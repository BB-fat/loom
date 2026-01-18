# Change: 实现 Flexbar UI 渲染和交互逻辑

## Why

LoomFlexbarPlugin 已经实现了 WebSocket 服务器功能,可以接收来自 Loom
扩展的建议数据。但目前缺少将这些建议渲染到 Flexbar
设备上的完整实现,以及用户点击建议后的交互反馈逻辑。需要使用 Flex SDK 的 dynamic
keys 功能来动态显示建议列表,并提供良好的视觉反馈。

## What Changes

- 创建 Flexbar Renderer 模块,负责使用 Flex SDK 渲染建议列表
- 实现 dynamic keys 的创建、更新和清除逻辑
- 完善建议点击后的视觉反馈(高亮、加载状态等)
- 实现连接状态指示器的完整视觉效果(颜色、图标)
- 处理边缘情况(无建议、加载中、连接断开等)
- 支持建议文本的截断和格式化显示

## Impact

- **Affected specs**: 新增 `flexbar-ui-rendering` capability
- **Affected code**:
  - `packages/LoomFlexbarPlugin/src/plugin.js` - 集成渲染器模块
  - `packages/LoomFlexbarPlugin/src/modules/` - 新增 `flexbar-renderer.js`
  - `packages/LoomFlexbarPlugin/com.bbfat.loomflexbarplugin.plugin/manifest.json` -
    可能需要更新 keyLibrary 配置

## Dependencies

- 依赖已完成的 `flexbar-websocket-integration` 规范
- 依赖 Flex SDK (@eniac/flexdesigner) 的 dynamic keys API
