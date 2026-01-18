# Change: 简化 Flexbar 建议按钮为单一默认按钮

## Why

当前 LoomFlexbarPlugin 使用 dynamic keys 渲染多个建议（最多 5
个），这增加了实现复杂度。通过改用 default
类型按钮（与连接状态按钮相同）并只显示第一个建议，可以简化实现，减少代码复杂度，同时提供更简洁的用户界面。

## What Changes

- 将 manifest.json 中建议按钮的 `keyType` 从 `dynamic` 改为 `default`
- 修改 FlexbarRenderer 模块，使用 `plugin.draw()` 而非 `plugin.dynamickey.*` API
  渲染建议
- 将最大建议数从 5 个减少到 1 个（只渲染第一个建议）
- 简化建议点击处理逻辑，移除 dynamic key 特定的索引和 userData 处理
- 移除不再需要的 dynamic keys 状态管理代码

## Impact

- **Affected specs**: 修改 `flexbar-ui-rendering` capability
- **Affected code**:
  - `packages/LoomFlexbarPlugin/com.bbfat.loomflexbarplugin.plugin/manifest.json` -
    更改 suggestions 按钮配置
  - `packages/LoomFlexbarPlugin/src/modules/flexbar-renderer.js` - 简化渲染逻辑
  - `packages/LoomFlexbarPlugin/src/plugin.js` - 更新建议点击处理逻辑
