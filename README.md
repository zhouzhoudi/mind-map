# simple-mind-map-enhanced

> 基于 [`simple-mind-map`](https://github.com/wanglin2/mind-map) 的 **Vue 2.7 性能增强封装组件**。专为 _原生 `simple-mind-map` 在节点量较大（2k+ 到 1w+）时展开/收起卡顿_ 的场景设计。

对外 API 与 `simple-mind-map` **保持 1:1 对等**，只在上面加一层壳：懒加载、默认开启性能模式、智能全开、虚拟化大纲。业务方直接换上就能用。

---

## 特性

- 📦 **懒加载** — `simple-mind-map` 主包 / 样式 / Drag 插件按需动态 `import`，首屏不阻塞。
- ⚡ **默认性能模式** — `openPerformance: true` + 视口裁剪 `performanceConfig`，万级节点也不卡。
- 🧠 **智能全开（可选）** — 将"全部展开"转成"展开到一个总节点数 ≤ limit 的最深层级"，避开 SVG 渲染风暴。
- 📋 **虚拟化大纲（可选）** — 左侧面板按层级筛选、搜索、跳转；1w+ 行流畅滚动。
- 🪞 **API 完全透明** — `@ready` 回调拿到的就是原生 `simple-mind-map` 实例，所有原生事件 / 方法 / 命令一个不少。

---

## 安装

### 方式 1：从 GitHub 直接装（推荐）

```bash
npm i github:your-org/simple-mind-map-enhanced
# 同时安装 peer dependencies
npm i simple-mind-map vue@~2.7
```

### 方式 2：从 npm 安装（发布后）

```bash
npm i simple-mind-map-enhanced simple-mind-map vue@~2.7
```

> ⚠️ 本包**直接发布源码**（`.vue` + `.ts`）。消费方工程需要有能编译 Vue SFC + TS 的构建工具链（Vite + `@vitejs/plugin-vue2`，或 Vue CLI 4+）。绝大部分 Vue 2.7 项目自带这些。

### 方式 3：直接拷源码

如果你只是想快速用用，**直接把本仓库的 `src/smm-enhanced/` 目录整个拷到你自己项目的 `src/` 下**，然后 `import MindMap from '@/smm-enhanced'` 即可。最省事，也没有任何发版负担。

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
import MindMap, { type MindMapInstance } from 'simple-mind-map-enhanced'
import 'simple-mind-map-enhanced/style.css'

export default defineComponent({
  components: { MindMap },
  setup() {
    const mmRef = ref<InstanceType<typeof MindMap> | null>(null)

    const mmOptions = {
      // 以下字段全部与原生 simple-mind-map 构造参数等同
      data: { data: { text: 'root' }, children: [] },
      layout: 'logicalStructure',
      mousewheelAction: 'zoom',
      maxHistoryCount: 30,
    }

    const onReady = (mm: MindMapInstance) => {
      mm.on('node_active', (nodes) => console.log('active:', nodes))
      mmRef.value?.smartExpand({ limit: 1500 }) // 可选：触发智能全开
    }

    const onDataChange = () => {
      // 脑图任何 CRUD、拖拽、撤销之后触发
    }

    return { mmRef, mmOptions, onReady, onDataChange }
  },
})
</script>
```

完整的 props / events / 暴露方法 / 原生 API cheat-sheet 见 [`src/smm-enhanced/README.md`](./src/smm-enhanced/README.md)。

---

## 在本仓库跑 demo

```bash
git clone https://github.com/your-org/simple-mind-map-enhanced.git
cd simple-mind-map-enhanced
npm i
npm run dev
```

演示页会加载一棵约 1 万节点的用例脑图，`@ready` 时自动触发一次 `smartExpand({ limit: 1500 })`。

---

## License

MIT — 与 `simple-mind-map` 一致。
