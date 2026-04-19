<template>
  <div class="demo-shell">
    <MindMap
      ref="mmRef"
      :options="mmOptions"
      :show-outline="true"
      :outline-width="320"
      @ready="onReady"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, markRaw, ref } from 'vue'
import MindMap from './smm-enhanced'
import type { MindMapInstance } from './smm-enhanced'
import './smm-enhanced/style.css'
import { buildDemoTree10k } from './demoData'

/**
 * 演示页：仅展示「脑图画布 + 左侧用例总览」。
 * 所有业务 UI（工具栏、API 日志等）已从本项目剥离，改由使用方自行实现。
 */
export default defineComponent({
  name: 'App',
  components: { MindMap },
  setup() {
    const mmRef = ref<{
      getInstance: () => MindMapInstance | null
      smartExpand: (opts?: {
        limit?: number
        confirm?: (info: {
          level: number
          total: number
          limit: number
        }) => boolean
      }) => { level: number; total: number } | null
    } | null>(null)

    const demoTree = markRaw(buildDemoTree10k())

    const mmOptions = {
      data: demoTree,
      layout: 'logicalStructure',
      themeConfig: { backgroundColor: '#fafafa' },
      maxHistoryCount: 30,
      addHistoryTime: 300,
      mousewheelAction: 'zoom' as const,
      openRealtimeRenderOnNodeTextEdit: false,
    }

    const onReady = (mm: MindMapInstance) => {
      mm.renderer.unexpandAllNode(false)
      mmRef.value?.smartExpand({
        limit: 1500,
        confirm: ({ level, total }) => {
          // 首次进入自动展开，并在控制台打印结果，方便验证
          console.info(
            `[demo] smartExpand: level=${level}, total=${total}`,
          )
          return true
        },
      })
    }

    return { mmRef, mmOptions, onReady }
  },
})
</script>

<style>
.demo-shell {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
}
</style>
