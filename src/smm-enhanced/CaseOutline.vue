<template>
  <aside class="smme-outline" :style="{ width: width + 'px' }">
    <div class="smme-outline-head">
      <strong>{{ levelName }}总览</strong>
      <span class="smme-outline-count">
        <template v-if="keyword">{{ total }} / {{ rows.length }} 条</template>
        <template v-else>{{ rows.length }} 条</template>
      </span>
    </div>
    <div class="smme-outline-tabs" role="tablist" aria-label="层级切换">
      <button
        v-for="(name, i) in levels"
        :key="name + '_' + i"
        type="button"
        role="tab"
        :aria-selected="i === level"
        :class="['smme-outline-tab', { 'is-active': i === level }]"
        :title="`显示所有「${name}」节点`"
        @click="onSwitchLevel(i)"
      >
        {{ name }}
      </button>
    </div>
    <input
      class="smme-outline-search"
      :placeholder="`搜索${levelName}名 / 路径…`"
      :value="keyword"
      @input="onSearchInput($event)"
    />
    <div ref="scrollerEl" class="smme-outline-list" @scroll="onScroll">
      <div v-if="total === 0" class="smme-outline-empty">
        <template v-if="rows.length === 0">
          当前脑图中尚无「{{ levelName }}」节点
        </template>
        <template v-else>没有匹配项</template>
      </div>
      <div v-else :style="{ height: totalH + 'px', position: 'relative' }">
        <div
          :style="{
            position: 'absolute',
            top: startIdx * ROW_HEIGHT + 'px',
            left: 0,
            right: 0,
          }"
        >
          <button
            v-for="r in slice"
            :key="r.uid"
            type="button"
            class="smme-outline-row"
            :style="{ height: ROW_HEIGHT + 'px' }"
            :title="r.pathText ? `${r.pathText} › ${r.text}` : r.text"
            @click="$emit('pick', r.uid)"
          >
            <span class="smme-outline-row-text">{{ r.text }}</span>
            <span v-if="r.pathText" class="smme-outline-row-path">
              {{ r.pathText }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<script lang="ts">
import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from 'vue'
import type { OutlineRow } from './types'
import { DEFAULT_LEVELS, DEFAULT_LEVEL_KEY } from './defaults'

type RawTree = {
  data: { uid?: string; text?: string; [k: string]: unknown }
  children?: RawTree[]
}

const ROW_HEIGHT = 44
const OVERSCAN = 6

/** 收集指定层级的所有节点，并把祖先文本拼成 path */
function flattenAtLevel(
  tree: RawTree | null,
  targetLevel: number,
  levelKey: string,
): OutlineRow[] {
  if (!tree) return []
  const rows: OutlineRow[] = []
  const path: string[] = []

  const walk = (node: RawTree) => {
    const text = (node.data?.text as string) ?? ''
    const lvl = (node.data?.[levelKey] as number | undefined) ?? -1

    if (lvl === targetLevel) {
      rows.push({
        uid: String(node.data?.uid ?? ''),
        text,
        pathText: path.join(' › '),
        level: lvl,
      })
      // 与目标同层无需再下钻（按结构子节点都更深）
      return
    }
    // 已经比目标更深，剪枝
    if (lvl > targetLevel && lvl >= 0) return

    path.push(text)
    if (node.children?.length) {
      for (const c of node.children) walk(c)
    }
    path.pop()
  }
  walk(tree)
  return rows
}

export default defineComponent({
  name: 'CaseOutline',
  props: {
    /**
     * 数据版本号；外部每次脑图变更（data_change）时自增以触发刷新。
     * 一般由 <MindMap> 主组件托管，无需手动传。
     */
    version: { type: Number, required: true },
    /** 拉取最新只读数据；建议直接返回 mm.renderer.renderTree（不要每次 deep-clone） */
    getTree: {
      type: Function as PropType<() => RawTree | null>,
      required: true,
    },
    width: { type: Number, default: 320 },
    /** 各层级显示名（决定 tab 数量与文案） */
    levels: {
      type: Array as PropType<readonly string[]>,
      default: () => DEFAULT_LEVELS,
    },
    /** 节点 data 中存放层级（0 起步）的字段名 */
    levelKey: { type: String, default: DEFAULT_LEVEL_KEY },
    /** 默认聚焦的层级下标；缺省取最后一层（叶子层） */
    defaultLevel: { type: Number, default: -1 },
  },
  emits: ['pick'],
  setup(props, { emit }) {
    void emit
    const initialLevel =
      props.defaultLevel >= 0 && props.defaultLevel < props.levels.length
        ? props.defaultLevel
        : props.levels.length - 1

    const keyword = ref('')
    const level = ref<number>(initialLevel)
    const rows = ref<OutlineRow[]>([])
    const scrollerEl = ref<HTMLDivElement | null>(null)
    const scrollTop = ref(0)
    const viewportH = ref(0)

    let refreshTimer: number | null = null
    const scheduleRefresh = () => {
      if (refreshTimer != null) window.clearTimeout(refreshTimer)
      // 节流 200ms：批量编辑/拖拽时只算一次
      refreshTimer = window.setTimeout(() => {
        rows.value = flattenAtLevel(
          (props.getTree as () => RawTree | null)(),
          level.value,
          props.levelKey,
        )
        refreshTimer = null
      }, 200)
    }
    watch(() => [props.version, level.value, props.levelKey], scheduleRefresh, {
      immediate: true,
    })

    let ro: ResizeObserver | null = null
    onMounted(() => {
      const el = scrollerEl.value
      if (!el) return
      const update = () => (viewportH.value = el.clientHeight)
      update()
      ro = new ResizeObserver(update)
      ro.observe(el)
    })
    onBeforeUnmount(() => {
      ro?.disconnect()
      if (refreshTimer != null) window.clearTimeout(refreshTimer)
    })

    const filtered = computed(() => {
      const kw = keyword.value.trim().toLowerCase()
      if (!kw) return rows.value
      return rows.value.filter(
        (r) =>
          r.text.toLowerCase().includes(kw) ||
          r.pathText.toLowerCase().includes(kw),
      )
    })

    const total = computed(() => filtered.value.length)
    const totalH = computed(() => total.value * ROW_HEIGHT)
    const startIdx = computed(() =>
      Math.max(0, Math.floor(scrollTop.value / ROW_HEIGHT) - OVERSCAN),
    )
    const endIdx = computed(() =>
      Math.min(
        total.value,
        Math.ceil((scrollTop.value + viewportH.value) / ROW_HEIGHT) + OVERSCAN,
      ),
    )
    const slice = computed(() =>
      filtered.value.slice(startIdx.value, endIdx.value),
    )
    const levelName = computed(() => props.levels[level.value] ?? '节点')

    const onSwitchLevel = (i: number) => {
      if (i === level.value) return
      level.value = i
      keyword.value = ''
      if (scrollerEl.value) scrollerEl.value.scrollTop = 0
    }
    const onSearchInput = (e: Event) => {
      keyword.value = (e.target as HTMLInputElement).value
      if (scrollerEl.value) scrollerEl.value.scrollTop = 0
    }
    const onScroll = (e: Event) => {
      scrollTop.value = (e.target as HTMLDivElement).scrollTop
    }

    return {
      ROW_HEIGHT,
      keyword,
      level,
      rows,
      scrollerEl,
      total,
      totalH,
      startIdx,
      slice,
      levelName,
      onSwitchLevel,
      onSearchInput,
      onScroll,
    }
  },
})
</script>
