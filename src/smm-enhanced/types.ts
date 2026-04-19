import type MindMapCtor from 'simple-mind-map'

/** simple-mind-map 实例类型（与原生完全等同） */
export type MindMapInstance = InstanceType<typeof MindMapCtor>

/** simple-mind-map 构造函数类型 */
export type MindMapCtorType = typeof MindMapCtor

/** simple-mind-map 构造函数选项类型（与原生完全等同） */
export type MindMapOptions = ConstructorParameters<MindMapCtorType>[0]

/** 智能全开返回值 */
export type SmartExpandResult = {
  /** 实际展开到的层级（0 = 根） */
  level: number
  /** 展开后总节点数 */
  total: number
}

/** 智能全开「确认」回调；返回 false 可中止展开 */
export type SmartExpandConfirm = (info: {
  level: number
  total: number
  limit: number
}) => boolean

export type SmartExpandOptions = {
  /** 单次展开允许的最大节点数（含父节点），超过则向上回退一层 */
  limit?: number
  /**
   * 探测起点层级（自顶向下），默认 10。
   * 例如树深度只有 6 层时，多余迭代会被 children 自然剪枝，性能影响很小。
   */
  maxLevel?: number
  /** 在真正展开前的确认钩子；不传则直接展开 */
  confirm?: SmartExpandConfirm
}

/** 大纲节点行（CaseOutline 内部使用 / 也可暴露给上层做高级定制） */
export type OutlineRow = {
  uid: string
  text: string
  /** 路径文字（不含自身），用 ` › ` 连接 */
  pathText: string
  level: number
}
