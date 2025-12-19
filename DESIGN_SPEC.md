# Loom AI 助手设计规范 (Design Specification)

本文档定义了 Loom AI 助手的 UI/UX 设计规范，旨在确保项目视觉风格的一致性。

## 1. 色彩系统 (Color Palette)

### 1.1 品牌色 (Brand Colors)
- **Primary (主色)**: `#7c3aed` (Violet 600)
- **Info (信息色)**: `#4f46e5` (Indigo 600)
- **品牌渐变色**: `linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #4f46e5 100%)`
  - 应用场景：主按钮背景、开关 (Switch) 开启状态、重要图标。

### 1.2 文本颜色 (Text Colors)
- **主要文本**: `text-slate-900` (`#0f172a`) / 暗黑: `text-slate-100` (`#f1f5f9`) - 用于标题和主要内容。
- **次要文本**: `text-slate-500` (`#64748b`) / 暗黑: `text-slate-400` (`#94a3b8`) - 用于描述信息、计数等。
- **禁用/占位文本**: `text-slate-400` (`#94a3b8`) / 暗黑: `text-slate-500` (`#64748b`) - 用于占位符、次要提示。

### 1.3 背景与边框 (Backgrounds & Borders)
- **卡片/容器背景**: `bg-white/70` / 暗黑: `bg-slate-900/80` 配合 `backdrop-blur-md` (毛玻璃效果)。
- **边框颜色**: `border-slate-900/5` / 暗黑: `border-white/10` (浅色描边)。
- **输入框背景**: `bg-slate-50` / 暗黑: `bg-slate-800` (浅灰/深灰)。

## 2. 字体规范 (Typography)

- **字体家族**: 默认系统字体栈。
- **字号**:
  - `text-base`: 16px (Logo 文字)
  - `text-sm`: 14px (顶部标题)
  - `text-xs`: 12px (正文、按钮文字) - **基准字号**
  - `text-[10px]`: 10px (微小提示)
  - `text-[8px]`: 8px (极小免责声明/补充说明)
- **字重**:
  - `font-extrabold`: 800 (重要标题)
  - `font-bold`: 700 (列表项标题、按钮文字)
  - `font-normal`: 400 (一般正文)

## 3. 组件规范 (Component Standards)

### 3.1 按钮 (Buttons)
- **形状**: 统一使用 `rounded-full` (胶囊形，`borderRadius: 9999px`)。
- **尺寸**: 
  - 常规: `h-9 px-4 text-xs`
  - 小号: `h-6 px-3 text-xs` (高度 `24px`)。
- **样式**:
  - **主按钮**: 
    - 背景: `bg-[linear-gradient(135deg,_#7c3aed_0%,_#6d28d9_50%,_#4f46e5_100%)]`
    - 文字: `text-white`
    - 边框: `border-0`
    - 悬停: `hover:opacity-95`
    - 阴影: `shadow-md`
  - **次要按钮**: 
    - 背景: `bg-white/50`
    - 文字: `text-slate-700`
    - 边框: `border border-slate-200`
  - **危险按钮**: 
    - 背景: `bg-red-500`
    - 文字: `text-white`
    - 悬停: `hover:bg-red-600`

### 3.2 开关 (Switch)
- **基础结构**: 使用相对定位的容器 (`relative`) 和绝对定位的滑块 (`absolute`)。
- **尺寸**: 
  - 容器: `w-11 h-6` (宽度 44px，高度 24px)
  - 滑块: `w-5 h-5` (宽度 20px，高度 20px)
- **样式**:
  - **开启状态**: 
    - 背景: `bg-[linear-gradient(135deg,_#7c3aed_0%,_#6d28d9_50%,_#4f46e5_100%)]`
    - 滑块位置: `translate-x-5` (向右移动)
  - **关闭状态**: 
    - 背景: `bg-slate-300` / 暗黑: `bg-slate-600`
    - 滑块位置: `translate-x-0` (左侧)
- **过渡**: `transition-all duration-200`

### 3.3 输入框 (Input)
- **基础样式**: 
  - 背景: `bg-slate-50` 或 `bg-white`
  - 边框: `border border-slate-200`
  - 圆角: `rounded-lg`
  - 内边距: `px-3 py-2`
- **状态**:
  - **聚焦**: `focus:ring-2 focus:ring-blue-100 focus:border-blue-200 focus:bg-white`
  - **禁用**: `disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed`
- **占位符**: `placeholder:text-slate-400`
- **无边框变体**: `border-none` 配合 `focus:shadow-none` (用于内联编辑场景)

### 3.4 卡片 (Cards)
- **圆角**: 
  - 大圆角: `rounded-3xl` (24px)
  - 全圆角: `rounded-full` (48px 高度的容器)
- **效果**: 带有 `1px` 的 `slate-900/5` 描边，背景使用毛玻璃效果。

### 3.5 确认对话框 (Confirmation Dialog)
- **基础结构**: 使用遮罩层 (`fixed inset-0 bg-black/20`) 和居中卡片。
- **卡片样式**: 
  - 背景: `bg-white`
  - 圆角: `rounded-xl`
  - 阴影: `shadow-lg`
  - 内边距: `p-4`
- **按钮组**: 
  - 容器: `flex gap-2 justify-end mt-4`
  - 取消按钮: 次要按钮样式
  - 确认按钮: 主按钮样式或危险按钮样式（根据操作类型）

### 3.6 注入组件 (Content Script Components)
- **Ghost Text (虚幻文字)**:
  - 渐变动画: `.animate-gradient-scroll` (5.5s 循环)。
  - 背景渐变: `.bg-ghost-gradient` (浅色系渐变，用于引导)。
- **建议气泡 (Suggestion Bubble)**:
  - 样式: `.suggestion-bubble` (灰色文字，1px 浅黑边框，12px 圆角)。
  - 阴影: `0 10px 25px -3px rgba(0, 0, 0, 0.08)` (柔和的大阴影)。

## 4. 交互与动效 (Interactions)

- **悬停状态**: 
  - 按钮悬停: `hover:opacity-95`
  - 卡片悬停: `hover:border-slate-200 hover:bg-slate-50/80`
- **过渡效果**: 
  - 基础过渡: `transition-all duration-200`
  - 颜色过渡: `transition-colors duration-200`
  - 背景过渡: `transition-background duration-200`
- **加载状态**: 
  - 使用 `opacity-50 cursor-not-allowed` 禁用交互
  - 可配合加载动画图标（使用 Tailwind 的 `animate-spin` 类）
- **焦点状态**: 
  - 输入框聚焦: `focus:ring-2 focus:ring-blue-100 focus:border-blue-200`

## 5. 实现建议 (Implementation)

- **框架**: 使用 React + Tailwind CSS。
- **样式系统**: 
  - 所有组件样式使用 Tailwind CSS 工具类实现。
  - 复杂样式（如渐变）通过 Tailwind 自定义类或 `@layer utilities` 定义在 `src/assets/tailwind.css` 中。
  - 使用 Tailwind 的任意值语法 `bg-[...]` 处理复杂的渐变和特殊颜色。
- **组件复用**: 
  - 将常用的组件样式组合封装为可复用的 React 组件。
  - 使用 Tailwind 的 `@apply` 指令创建组件级别的样式类（可选）。
- **响应式设计**: 使用 Tailwind 的响应式前缀 (`sm:`, `md:`, `lg:`) 实现适配。

## 6. 暗黑模式 (Dark Mode)

- **实现机制**: 
  - 使用 Tailwind CSS 的 `dark:` 变体。
  - 优先遵循系统主题设置 (`prefers-color-scheme`)，也可通过在 HTML 根元素添加 `dark` 类手动切换。
- **设计策略**:
  - **背景**: 从纯白/浅灰切换到深色 `slate-900` 或 `slate-800`。
  - **文本**: 反转对比度，确保在深色背景下有足够的阅读清晰度（使用 `slate-100` 或 `slate-400`）。
  - **品牌色**: 品牌渐变色在暗黑模式下保持一致，但可根据需要微调亮度以提升视觉效果。
  - **毛玻璃**: 在暗黑模式下，毛玻璃效果背景应调暗并增加透明度（如 `bg-slate-900/80`）。
