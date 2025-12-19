# suggestion-case-collector Specification

## Purpose
TBD - created by archiving change add-suggestion-case-collector. Update Purpose after archive.
## Requirements
### Requirement: Developer Mode Activation
系统 SHALL 提供隐蔽的开发者模式激活机制，允许开发人员通过快捷键组合切换数据收集功能的开启/关闭状态。

#### Scenario: Activate developer mode via keyboard shortcut
- **WHEN** 用户在页面内连续按下 `Ctrl+Shift+B`（Mac 上为 `Cmd+Shift+B`）5 次
- **THEN** 系统切换开发者模式状态（开启/关闭）
- **AND** 通过 console 输出当前状态（不显示任何 UI 提示）

#### Scenario: Developer mode persistence
- **WHEN** 开发者模式被激活
- **THEN** 该状态 SHALL 持久化存储
- **AND** 扩展重启后保持之前的状态

#### Scenario: Default state
- **WHEN** 扩展首次安装
- **THEN** 开发者模式 SHALL 默认为关闭状态

---

### Requirement: Suggestion Case Collection
系统 SHALL 在开发者模式开启时自动收集建议请求的完整数据，包括输入上下文、AI 响应和环境信息。

#### Scenario: Collect suggestion case on successful response
- **WHEN** 开发者模式已开启
- **AND** LoomAgent 成功获取 AI 建议
- **THEN** 系统 SHALL 记录一条案例数据，包含：
  - 唯一标识符（UUID）
  - 时间戳
  - 完整的 BrowserContext（输入上下文）
  - AI 返回的 Suggestions 数组
  - 元数据（扩展版本、UserAgent、请求耗时）

#### Scenario: Collect suggestion case on error
- **WHEN** 开发者模式已开启
- **AND** LoomAgent 请求失败或超时
- **THEN** 系统 SHALL 记录一条案例数据，包含：
  - 完整的 BrowserContext
  - 空的 Suggestions 数组
  - 元数据中包含错误信息

#### Scenario: Skip collection when disabled
- **WHEN** 开发者模式已关闭
- **THEN** 系统 SHALL NOT 收集任何案例数据

---

### Requirement: IndexedDB Storage
系统 SHALL 使用 IndexedDB 存储收集的案例数据，支持大量历史记录的持久化。

#### Scenario: Store case in IndexedDB
- **WHEN** 新案例数据被收集
- **THEN** 系统 SHALL 将数据存储到 IndexedDB 数据库
- **AND** 数据 SHALL 支持按时间戳和域名索引

#### Scenario: Storage limit enforcement
- **WHEN** 存储的案例数量超过上限（1000 条）
- **THEN** 系统 SHALL 自动删除最旧的案例（FIFO 策略）
- **AND** 保持总数量不超过上限

#### Scenario: Query cases by time range
- **WHEN** 查看器请求按时间范围查询案例
- **THEN** 系统 SHALL 返回指定时间范围内的案例列表

#### Scenario: Query cases by hostname
- **WHEN** 查看器请求按域名筛选案例
- **THEN** 系统 SHALL 返回匹配指定域名的案例列表
- **AND** 支持多个域名同时筛选

---

### Requirement: Case Viewer Page
系统 SHALL 提供独立的查看器页面，允许开发人员在新 Tab 中浏览和管理收集的案例数据。

#### Scenario: Open viewer page
- **WHEN** 开发者模式已开启
- **AND** 用户通过 popup 中的入口或快捷键打开查看器
- **THEN** 系统 SHALL 在新 Tab 中打开案例查看器页面

#### Scenario: Display case list
- **WHEN** 查看器页面加载
- **THEN** 系统 SHALL 显示案例列表
- **AND** 每条记录显示时间戳、域名、输入预览、状态
- **AND** 列表 SHALL 支持虚拟滚动以处理大量数据

#### Scenario: Filter cases by hostname
- **WHEN** 用户在筛选栏选择一个或多个域名
- **THEN** 系统 SHALL 仅显示匹配域名的案例
- **AND** 域名列表 SHALL 从已有数据中动态提取

#### Scenario: Filter cases by time range
- **WHEN** 用户在筛选栏选择时间范围
- **THEN** 系统 SHALL 仅显示该时间范围内的案例
- **AND** 支持预设范围（今天、最近7天、最近30天）和自定义范围

#### Scenario: Filter cases by status
- **WHEN** 用户在筛选栏选择状态（成功/失败）
- **THEN** 系统 SHALL 仅显示匹配状态的案例

#### Scenario: Search cases by keyword
- **WHEN** 用户在搜索框输入关键词
- **THEN** 系统 SHALL 搜索 beforeCursor、afterCursor、suggestion 内容
- **AND** 显示匹配的案例

#### Scenario: View case detail
- **WHEN** 用户点击列表中的某条案例
- **THEN** 系统 SHALL 显示该案例的完整详情
- **AND** 包括 BrowserContext、Suggestions、Metadata 的格式化展示

#### Scenario: Hide viewer entry when disabled
- **WHEN** 开发者模式已关闭
- **THEN** popup 中 SHALL NOT 显示查看器入口

---

### Requirement: Case Export
系统 SHALL 支持将选中的案例数据导出为文件，便于开发人员进行离线分析。

#### Scenario: Select multiple cases
- **WHEN** 用户在案例列表中
- **THEN** 系统 SHALL 提供多选功能（复选框）
- **AND** 显示当前选中数量

#### Scenario: Export selected cases as JSON
- **WHEN** 用户选中一条或多条案例
- **AND** 点击导出按钮选择 JSON 格式
- **THEN** 系统 SHALL 生成包含选中案例的 JSON 文件
- **AND** 触发浏览器下载

#### Scenario: Export selected cases as CSV
- **WHEN** 用户选中一条或多条案例
- **AND** 点击导出按钮选择 CSV 格式
- **THEN** 系统 SHALL 生成包含选中案例的 CSV 文件
- **AND** 复杂字段（如 BrowserContext）SHALL 序列化为 JSON 字符串

#### Scenario: Delete selected cases
- **WHEN** 用户选中一条或多条案例
- **AND** 点击删除按钮
- **THEN** 系统 SHALL 显示确认对话框
- **AND** 确认后从 IndexedDB 中删除选中案例

