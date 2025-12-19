# Change: Add Suggestion Case Collector System

## Why

开发人员需要一种方式来收集和分析真实的建议请求案例，以便：
- 调试和优化 AI 建议生成逻辑
- 构建测试数据集用于回归测试
- 分析用户场景以改进产品体验

该系统需要以隐蔽方式开启，避免影响普通用户体验，仅供开发人员使用。

## What Changes

- 新增隐蔽的开发者模式，通过特定快捷键组合开启/关闭
- 在后台收集建议请求的完整数据（输入上下文、AI 响应、环境信息）
- 使用 IndexedDB 持久化存储历史记录
- 新增独立的查看器页面（新 Tab）展示收集的数据
- 支持逐条浏览、多选导出功能

## Impact

- Affected specs: 新增 `suggestion-case-collector` capability
- Affected code:
  - `src/background/` - 数据收集逻辑
  - `src/lib/` - IndexedDB 存储工具
  - `src/entrypoints/` - 新增查看器入口页面
  - `packages/shared/` - 新增类型定义
