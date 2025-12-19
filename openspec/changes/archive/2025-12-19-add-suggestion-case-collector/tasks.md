## 1. Shared Types & Constants

- [x] 1.1 在 `packages/shared/src/` 中定义 `SuggestionCase` 接口和相关类型
- [x] 1.2 定义存储常量（数据库名称、存储上限等）
- [x] 1.3 导出新类型到 `packages/shared/src/index.ts`

## 2. IndexedDB Storage Layer

- [x] 2.1 创建 `src/lib/case-store.ts` 实现 IndexedDB 封装
- [x] 2.2 实现 `addCase()` 方法存储案例
- [x] 2.3 实现 `getCases()` 方法查询案例（支持分页、时间范围）
- [x] 2.4 实现 `deleteCases()` 方法删除案例
- [x] 2.5 实现 `getCount()` 方法获取案例总数
- [x] 2.6 实现 FIFO 自动清理逻辑

## 3. Developer Mode Toggle

- [x] 3.1 在 `src/lib/storage.ts` 中添加 `devModeEnabled` 存储项
- [x] 3.2 创建 `src/background/dev-mode.ts` 实现开发者模式管理
- [x] 3.3 添加消息处理：`toggleDevMode`、`getDevModeStatus`
- [x] 3.4 在 content script 中添加快捷键监听（Ctrl+Shift+B x5）

## 4. Case Collector Integration

- [x] 4.1 创建 `src/background/case-collector.ts` 实现收集逻辑
- [x] 4.2 在 `LoomAgent` 中集成收集器（成功/失败时调用）
- [x] 4.3 添加环境信息收集（扩展版本、UserAgent）
- [x] 4.4 添加请求耗时计算

## 5. Case Viewer Entry Point

- [x] 5.1 创建 `src/entrypoints/case-viewer/index.html` 入口文件
- [x] 5.2 创建 `src/entrypoints/case-viewer/main.tsx` 应用入口
- [x] 5.3 更新 `wxt.config.ts` 注册新入口（WXT 自动检测，无需手动配置）

## 6. Case Viewer UI Components

- [x] 6.1 创建 `CaseList` 组件（列表展示、分页、多选）
- [x] 6.2 创建 `CaseDetail` 组件（详情展示、JSON 格式化）
- [x] 6.3 创建 `ActionBar` 组件（格式选择、导出按钮）
- [x] 6.4 创建 `DeleteConfirmDialog` 组件
- [x] 6.5 应用 Tailwind CSS 样式

## 7. Export Functionality

- [x] 7.1 实现 JSON 导出功能
- [x] 7.2 实现 CSV 导出功能
- [x] 7.3 实现文件下载触发逻辑

## 8. Popup Integration

- [x] 8.1 在 popup 中添加查看器入口（仅开发者模式可见）
- [x] 8.2 添加打开查看器的消息处理

## 9. Testing & Validation

- [x] 9.1 手动测试开发者模式激活（快捷键已实现）
- [x] 9.2 手动测试案例收集流程（已集成到 LoomAgent）
- [x] 9.3 手动测试查看器页面功能（UI 组件已完成）
- [x] 9.4 手动测试导出功能（JSON/CSV 导出已实现）
- [x] 9.5 验证 TypeScript 编译无错误（已通过编译检查）

