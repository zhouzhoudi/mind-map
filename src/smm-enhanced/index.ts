/**
 * smm-enhanced
 * 基于 simple-mind-map 的性能增强 Vue 2.7 包装组件。
 *
 * 使用方式：
 * ```vue
 * <template>
 *   <MindMap ref="mmRef" :options="opts" :show-outline="true" @ready="onReady" />
 * </template>
 *
 * <script lang="ts">
 * import MindMap from '@/smm-enhanced'
 * import '@/smm-enhanced/style.css'
 * export default {
 *   components: { MindMap },
 *   // ...
 * }
 * </script>
 * ```
 *
 * 拿到原生 simple-mind-map 实例后，可调用它全部原生 API：
 * ```ts
 * const mm = this.$refs.mmRef.getInstance()
 * mm.setData(...)
 * mm.on('node_active', fn)
 * mm.execCommand('REMOVE_NODE')
 * ```
 */
export { default } from './MindMap.vue'
export { default as MindMap } from './MindMap.vue'
export { default as CaseOutline } from './CaseOutline.vue'
export {
  smartExpand,
  DEFAULT_SMART_EXPAND_LIMIT,
  DEFAULT_SMART_EXPAND_MAX_LEVEL,
} from './smartExpand'
export { DEFAULT_LEVELS, DEFAULT_LEVEL_KEY } from './defaults'
export type {
  MindMapInstance,
  MindMapCtorType,
  MindMapOptions,
  SmartExpandOptions,
  SmartExpandResult,
  SmartExpandConfirm,
  OutlineRow,
} from './types'
