<template>
  <div class="smme-root">
    <CaseOutline
      v-if="showOutline"
      :version="dataVersion"
      :get-tree="getTree"
      :width="outlineWidth"
      :levels="outlineLevels"
      :level-key="levelKey"
      :default-level="outlineDefaultLevel"
      @pick="onPick"
    />
    <div ref="canvasEl" class="smme-canvas">
      <div
        v-if="showLoading && (!ready || loadingPhase)"
        class="smme-loading"
        role="status"
      >
        <div class="smme-spinner" aria-hidden />
        <span>{{ loadingPhase || '准备中…' }}</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  type PropType,
} from 'vue'
import type {
  MindMapInstance,
  MindMapCtorType,
  MindMapOptions,
  SmartExpandOptions,
  SmartExpandResult,
} from './types'
import { smartExpand as runSmartExpand } from './smartExpand'
import CaseOutline from './CaseOutline.vue'
import { DEFAULT_LEVELS, DEFAULT_LEVEL_KEY } from './defaults'

/** 默认 performanceConfig：仅渲染视口 + 加大缓存外圈，避免拖动/缩放时空白 */
const DEFAULT_PERFORMANCE_CONFIG = {
  time: 90,
  padding: 180,
  removeNodeWhenOutCanvas: true,
}

const idle: (cb: () => void) => void =
  typeof window !== 'undefined' && 'requestIdleCallback' in window
    ? (cb) =>
        (
          window as unknown as {
            requestIdleCallback: (cb: () => void) => void
          }
        ).requestIdleCallback(cb)
    : (cb) => window.setTimeout(cb, 0)

/** 库 + 拖拽插件 + 样式 全局只加载一次 */
let cachedLib: MindMapCtorType | null = null
let loadingPromise: Promise<MindMapCtorType> | null = null

async function loadLib(): Promise<MindMapCtorType> {
  if (cachedLib) return cachedLib
  if (loadingPromise) return loadingPromise
  loadingPromise = (async () => {
    const [mod, dragMod] = await Promise.all([
      import('simple-mind-map'),
      import('simple-mind-map/src/plugins/Drag.js'),
      import('simple-mind-map/dist/simpleMindMap.esm.min.css'),
    ])
    const Lib = (mod.default ?? (mod as unknown as MindMapCtorType)) as MindMapCtorType
    const Drag = (dragMod as { default?: unknown }).default ?? dragMod
    if (Lib.hasPlugin(Drag) === -1) Lib.usePlugin(Drag)
    cachedLib = Lib
    return Lib
  })()
  return loadingPromise
}

export default defineComponent({
  name: 'MindMap',
  components: { CaseOutline },
  props: {
    /**
     * simple-mind-map 构造函数选项（与原生完全等同）。
     * 支持所有原生字段：data / layout / theme / readonly / openPerformance /
     * performanceConfig / maxHistoryCount / addHistoryTime / mousewheelAction / ...
     *
     * 注意：`el` 字段会被组件内部覆盖，不要在这里传。
     */
    options: {
      type: Object as PropType<Partial<MindMapOptions>>,
      default: () => ({}),
    },

    /**
     * 默认开启 simple-mind-map 的性能模式（openPerformance: true）。
     * 这是本组件解决"2k+ 节点卡顿"问题的核心配置。
     * 若 options 中显式设置了 openPerformance，则以 options 为准。
     */
    performanceMode: { type: Boolean, default: true },

    /** 是否懒加载 simple-mind-map 主包（首屏不阻塞）。默认 true */
    lazy: { type: Boolean, default: true },

    /** 是否在加载/初始化时显示 loading 占位 */
    showLoading: { type: Boolean, default: true },
    loadingPhaseText: { type: String, default: '正在加载脑图组件…' },
    initPhaseText: { type: String, default: '正在初始化画布…' },

    /** 启用左侧"用例总览"虚拟列表面板（可按层级搜索 + 跳转） */
    showOutline: { type: Boolean, default: false },
    outlineWidth: { type: Number, default: 320 },
    /** 大纲使用的层级名称（决定 tab 数量与文案） */
    outlineLevels: {
      type: Array as PropType<readonly string[]>,
      default: () => DEFAULT_LEVELS,
    },
    /** 默认聚焦的大纲层级；缺省取最后一层 */
    outlineDefaultLevel: { type: Number, default: -1 },

    /** 节点 data 中存放层级（0 起步）的字段名，CaseOutline 据此筛选节点 */
    levelKey: { type: String, default: DEFAULT_LEVEL_KEY },
  },
  /**
   * 事件列表：
   *   - `ready`:       参数即原生 simple-mind-map 实例；可直接调用全部原生 API
   *   - `data-change`: 透传 simple-mind-map 的 `data_change`，父组件不必再 `mm.on(...)`
   */
  emits: ['ready', 'data-change'],
  setup(props, { emit }) {
    const canvasEl = ref<HTMLDivElement | null>(null)
    const ready = ref(false)
    const loadingPhase = ref<string>(props.loadingPhaseText)
    const dataVersion = ref(0)

    let mm: MindMapInstance | null = null
    let ro: ResizeObserver | null = null
    let onDataChange: ((...args: unknown[]) => void) | null = null
    let cancelled = false

    /** 给 CaseOutline 用的稳定函数，避免每次 patch 都生成新函数引用 */
    const getTree = () =>
      (mm?.renderer?.renderTree ?? null) as unknown
    const onPick = (uid: string) => {
      if (!mm) return
      mm.execCommand('GO_TARGET_NODE', uid)
    }

    onMounted(() => {
      const el = canvasEl.value
      if (!el) return

      const init = async () => {
        loadingPhase.value = props.loadingPhaseText
        const Lib = await loadLib()
        if (cancelled) return

        loadingPhase.value = props.initPhaseText
        // 把"创建实例"挪到下一帧 idle，避免与父组件渲染挤同一帧
        if (props.lazy) {
          await new Promise<void>((res) => idle(res))
          if (cancelled) return
        }

        const userOpts = props.options ?? {}
        const opts: MindMapOptions = {
          ...userOpts,
          el, // el 始终由组件接管
          openPerformance:
            userOpts.openPerformance ?? props.performanceMode,
          performanceConfig:
            userOpts.performanceConfig ?? DEFAULT_PERFORMANCE_CONFIG,
        } as MindMapOptions

        mm = new Lib(opts as ConstructorParameters<MindMapCtorType>[0])

        onDataChange = () => {
          dataVersion.value += 1
          emit('data-change')
        }
        mm.on('data_change', onDataChange)

        ro = new ResizeObserver(() => {
          mm?.resize()
        })
        ro.observe(el)

        ready.value = true
        loadingPhase.value = ''
        emit('ready', mm)
      }

      init().catch((err) => {
        console.error('[smm-enhanced] init failed:', err)
        loadingPhase.value = ''
      })
    })

    onBeforeUnmount(() => {
      cancelled = true
      ro?.disconnect()
      if (mm) {
        if (onDataChange) mm.off('data_change', onDataChange)
        mm.destroy()
      }
      mm = null
    })

    /** 拿到原生 simple-mind-map 实例（首次 mounted 之前为 null） */
    const getInstance = (): MindMapInstance | null => mm

    /**
     * 智能全开：从底向上找一个总节点 ≤ limit 的最深层级并展开。
     * 默认不会自动调用——需要时由调用方手动触发。
     */
    const smartExpand = (
      opts: SmartExpandOptions = {},
    ): SmartExpandResult | null => {
      if (!mm) return null
      return runSmartExpand(mm, opts)
    }

    return {
      // template refs / state
      canvasEl,
      ready,
      loadingPhase,
      dataVersion,
      // outline 用
      getTree,
      onPick,
      // 公开方法（Vue 2.7 setup 返回值会自动暴露在 $refs 上）
      getInstance,
      smartExpand,
    }
  },
})
</script>
