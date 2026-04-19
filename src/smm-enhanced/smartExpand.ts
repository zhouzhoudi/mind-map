import type {
  MindMapInstance,
  SmartExpandOptions,
  SmartExpandResult,
} from './types'

/** 智能全开默认节点数上限（经验值：渲染顺畅、内存可控） */
export const DEFAULT_SMART_EXPAND_LIMIT = 1500

/** 智能全开探测的最大深度，足以覆盖绝大多数业务树 */
export const DEFAULT_SMART_EXPAND_MAX_LEVEL = 10

type AnyTree = { children?: AnyTree[] }

/** 计算"展开到第 lv 层"时会渲染的总节点数（含根） */
function countNodesUpToLevel(tree: AnyTree, lv: number): number {
  let n = 0
  const walk = (node: AnyTree, depth: number) => {
    n++
    if (depth >= lv || !node.children?.length) return
    for (const c of node.children) walk(c, depth + 1)
  }
  walk(tree, 0)
  return n
}

/**
 * 智能全开：从底向上探测一个 **总节点数 ≤ limit** 的最深层级并展开。
 *
 * 解决的痛点：直接 `expandAllNode` / `expandToLevel(MAX)` 在 2k+ 节点时
 * 由于 SVG 渲染量过大会卡死浏览器；此函数把"全部展开"转化为
 * "尽量深、但渲染量可控"的折中方案，配合 `openPerformance: true` 仅渲染视口内节点，
 * 在万级节点的树上也能保持流畅。
 *
 * 返回 null 表示：树为空 / 即使只展开第 1 层也超出 limit / confirm 回调返回 false。
 */
export function smartExpand(
  mm: MindMapInstance,
  options: SmartExpandOptions = {},
): SmartExpandResult | null {
  const limit = options.limit ?? DEFAULT_SMART_EXPAND_LIMIT
  const maxLevel = options.maxLevel ?? DEFAULT_SMART_EXPAND_MAX_LEVEL

  const tree = mm.getData(false) as AnyTree | null | undefined
  if (!tree) return null

  let bestLv = 0
  for (let lv = maxLevel; lv >= 1; lv--) {
    if (countNodesUpToLevel(tree, lv) <= limit) {
      bestLv = lv
      break
    }
  }

  if (bestLv === 0) return null

  const total = countNodesUpToLevel(tree, bestLv)

  if (options.confirm && !options.confirm({ level: bestLv, total, limit })) {
    return null
  }

  mm.renderer.expandToLevel(bestLv)
  return { level: bestLv, total }
}
