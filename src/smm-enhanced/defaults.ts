/**
 * 默认六层层级：需求 → 模块 → 子模块 → 测试项 → 子功能 → 用例。
 * 这是写用例场景下最常见的树形结构；也可以用 `outlineLevels` prop 自行覆盖。
 */
export const DEFAULT_LEVELS = [
  '需求',
  '模块',
  '子模块',
  '测试项',
  '子功能',
  '用例',
] as const

/** 节点 data 中存放层级（0 起步）的字段名；`_` 前缀与 simple-mind-map 约定一致 */
export const DEFAULT_LEVEL_KEY = '_caseLevel' as const
