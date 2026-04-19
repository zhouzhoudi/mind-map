# smm-enhanced

基于 [`simple-mind-map`](https://github.com/wanglin2/mind-map) 的 Vue 2.7 性能增强封装组件，专为 **节点量大（2k+ 到 1w+）时原生 `simple-mind-map` 展开/收起卡顿** 的场景设计。

核心诉求：**对外 API 与 `simple-mind-map` 保持 1:1 对等**，只在它上面加一层"懒加载 + 默认性能配置 + 智能全开 + 虚拟大纲"的壳，让业务方直接换上就能用。

---

## 特性

- 📦 **懒加载**：`simple-mind-map` 主包 + 样式 + Drag 插件按需动态 `import`，首屏不阻塞。
- ⚡ **默认性能模式**：默认 `openPerformance: true` + 视口裁剪 `performanceConfig`，万级节点也不卡。
- 🧠 **智能全开（可选）**：将"全部展开"转成"展开到一个总节点数 ≤ limit 的最深层级"，彻底避开 SVG 一次性渲染风暴。
- 📋 **虚拟化大纲（可选）**：左侧面板按层级筛选、搜索、跳转节点；支持 1w+ 行流畅滚动。
- 🪞 **API 完全透明**：拿到 `getInstance()` 返回的就是原生 `simple-mind-map` 实例，原生事件 / 方法 / 命令一个不少。

---

## 安装

组件内部依赖：

```bash
npm i simple-mind-map vue@~2.7
```

把 `src/smm-enhanced/` 整个目录拷到你自己的工程里即可；或按需发布到你们的私有 npm。

---

## 快速开始

```vue
<template>
  <div style="height: 100vh">
    <MindMap
      ref="mmRef"
      :options="mmOptions"
      :show-outline="true"
      @ready="onReady"
      @data-change="onDataChange"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'
import MindMap, { type MindMapInstance } from './smm-enhanced'
import './smm-enhanced/style.css'

export default defineComponent({
  components: { MindMap },
  setup() {
    const mmRef = ref<InstanceType<typeof MindMap> | null>(null)

    const mmOptions = {
      // 以下字段全部与原生 simple-mind-map 的构造参数等同，随便塞
      data: { data: { text: 'root' }, children: [] },
      layout: 'logicalStructure',
      mousewheelAction: 'zoom',
      maxHistoryCount: 30,
    }

    const onReady = (mm: MindMapInstance) => {
      // mm 就是原生 simple-mind-map 实例
      mm.on('node_active', (nodes) => console.log('active:', nodes))

      // 可选：触发智能全开
      mmRef.value?.smartExpand({ limit: 1500 })
    }

    const onDataChange = () => {
      // 脑图数据（任何 CRUD、拖拽、撤销）变动时触发
    }

    return { mmRef, mmOptions, onReady, onDataChange }
  },
})
</script>
```

---

## Props

| Prop                  | 类型                      | 默认值                 | 说明 |
| --------------------- | ------------------------- | ---------------------- | ---- |
| `options`             | `Partial<MindMapOptions>` | `{}`                   | 传给 `simple-mind-map` 构造函数的选项，**所有原生字段全部支持**（`data` / `layout` / `theme` / `themeConfig` / `readonly` / `openPerformance` / `performanceConfig` / `maxHistoryCount` / `addHistoryTime` / `mousewheelAction` / `openRealtimeRenderOnNodeTextEdit` / ...）。<br>注意：`el` 字段由组件接管，不要在这里传。 |
| `performanceMode`     | `boolean`                 | `true`                 | 若 `options.openPerformance` 未显式设置，则用该值作为 `openPerformance`。**默认开启**。 |
| `lazy`                | `boolean`                 | `true`                 | 是否等下一帧 idle 再创建实例（首屏不阻塞）。 |
| `showLoading`         | `boolean`                 | `true`                 | 加载 / 初始化阶段是否显示 loading 占位。 |
| `loadingPhaseText`    | `string`                  | `'正在加载脑图组件…'`  | 加载文案 1。 |
| `initPhaseText`       | `string`                  | `'正在初始化画布…'`    | 加载文案 2。 |
| `showOutline`         | `boolean`                 | `false`                | 是否启用左侧"用例总览"虚拟列表面板。 |
| `outlineWidth`        | `number`                  | `320`                  | 大纲宽度（px）。 |
| `outlineLevels`       | `readonly string[]`       | `['需求','模块','子模块','测试项','子功能','用例']` | 大纲的层级名，决定 tab 数量与文案。 |
| `outlineDefaultLevel` | `number`                  | `-1`                   | 默认聚焦的大纲层级下标；缺省（-1）取最后一层。 |
| `levelKey`            | `string`                  | `'_caseLevel'`         | 节点 `data` 上存放层级（0 起步）的字段名；大纲据此筛选节点。 |

---

## Events

| 事件          | 回调参数                        | 说明 |
| ------------- | ------------------------------- | ---- |
| `ready`       | `(mm: MindMapInstance) => void` | 画布就绪，参数是**原生 `simple-mind-map` 实例**。此后可直接 `mm.on(...)`、`mm.execCommand(...)`、`mm.setData(...)`。 |
| `data-change` | `() => void`                    | 透传原生 `data_change`；父组件无需再 `mm.on('data_change')`。 |

> 想监听其他原生事件（`node_active` / `node_dblclick` / `before_node_active` / `node_tree_render_end` / ...），在 `@ready` 回调里直接 `mm.on('xxx', fn)` 即可。

---

## 暴露方法（在 `ref` 上）

```ts
// 拿到原生 simple-mind-map 实例；首次 mounted 之前为 null
mmRef.value.getInstance(): MindMapInstance | null

// 智能全开；返回实际展开到的层级与节点数，或 null（确认被拒 / 即使展开第 1 层也超 limit）
mmRef.value.smartExpand(options?: {
  limit?: number         // 默认 1500
  maxLevel?: number      // 默认 10
  confirm?: (info: { level: number; total: number; limit: number }) => boolean
}): { level: number; total: number } | null
```

也可以直接 `import { smartExpand } from './smm-enhanced'` 对**已有的任意** `simple-mind-map` 实例调用它，不依赖本组件。

---

## 使用建议

1. **性能模式保持开启**：本组件能在 1w+ 节点下流畅运行的关键就是它。如果你有自定义 `performanceConfig`，**请同时显式设置 `openPerformance: true`**，否则配置不会生效。
2. **把"全部展开"改成"智能全开"**：1w 节点下 `expandAllNode` 会把浏览器卡死；`smartExpand` 会自动挑一个总节点数 ≤ 1500 的最深层级展开，其余层按需手动展开。
3. **批量 / 导入操作用 `mm.setData(tree)`**，避免一个个 `INSERT_NODE`。
4. **节点层级信息写在 `data[levelKey]`**（默认 `_caseLevel`），大纲面板据此筛选。与原生 `simple-mind-map` 的 `data` 自定义字段约定一致（`_` 前缀字段不会被内部特殊处理）。

---

## 原生能力 cheat-sheet

`@ready` 之后你拿到的 `mm` 可以直接用：

```ts
// 事件
mm.on('node_active', (nodes) => {})
mm.on('data_change', (data) => {})
mm.on('node_tree_render_end', () => {})

// 数据
mm.setData(tree)
mm.getData(false)         // 不含画布运行时信息的纯树
mm.renderer.renderTree    // 运行时正在渲染的树（含 uid）

// 命令
mm.execCommand('INSERT_CHILD_NODE', false, [{ data: { text: '子' } }])
mm.execCommand('REMOVE_NODE')
mm.execCommand('BACK')    // 撤销
mm.execCommand('FORWARD') // 重做
mm.execCommand('GO_TARGET_NODE', uid)

// 视图
mm.resize()
mm.view.fit()
mm.view.translateXTo(0)

// 层级
mm.renderer.expandAllNode()
mm.renderer.unexpandAllNode(false)
mm.renderer.expandToLevel(3)
```

更多 API 直接查 [simple-mind-map 官方文档](https://wanglin2.github.io/mind-map-docs/)。

---

## License

与 `simple-mind-map` 一致（MIT）。
