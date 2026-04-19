/**
 * 演示页专用：生成约 1 万条「用例」叶子的脑图树。
 * 总节点约 1.1 万+；非叶节点默认收起（配合 openPerformance 只渲染视口内节点）。
 *
 * 结构：20 模块 × 5 子模块 × 5 测试项 × 2 子功能 × 10 用例 = 10 000 用例
 */
import { DEFAULT_LEVELS, DEFAULT_LEVEL_KEY } from './smm-enhanced/defaults'

type LeafOrBranch = {
  data: Record<string, unknown>
  children: LeafOrBranch[]
}

function nodeData(
  text: string,
  level: number,
  opts: { expand?: boolean; note?: string } = {},
) {
  const isLeaf = level === DEFAULT_LEVELS.length - 1
  return {
    text,
    expand: opts.expand ?? !isLeaf,
    note: opts.note ?? (isLeaf ? '前置条件：\n步骤：\n1.\n预期结果：' : ''),
    tag: [DEFAULT_LEVELS[level]],
    [DEFAULT_LEVEL_KEY]: level,
  }
}

export function buildDemoTree10k(): LeafOrBranch {
  const modules = 20
  const subPerMod = 5
  const itemPerSub = 5
  const featPerItem = 2
  const casesPerFeat = 10

  let caseSeq = 0
  const children: LeafOrBranch[] = []

  for (let mi = 0; mi < modules; mi++) {
    const modChildren: LeafOrBranch[] = []
    for (let si = 0; si < subPerMod; si++) {
      const subChildren: LeafOrBranch[] = []
      for (let ti = 0; ti < itemPerSub; ti++) {
        const itemChildren: LeafOrBranch[] = []
        for (let fi = 0; fi < featPerItem; fi++) {
          const caseNodes: LeafOrBranch[] = []
          for (let ci = 0; ci < casesPerFeat; ci++) {
            caseSeq++
            caseNodes.push({
              data: nodeData(`TC-${String(caseSeq).padStart(5, '0')}`, 5, {
                expand: true,
                note: `演示用例 ${caseSeq}\n前置条件：\n步骤：\n1.\n预期结果：`,
              }),
              children: [],
            })
          }
          itemChildren.push({
            data: nodeData(
              `子功能 M${mi + 1}-S${si + 1}-T${ti + 1}-F${fi + 1}`,
              4,
              { expand: false },
            ),
            children: caseNodes,
          })
        }
        subChildren.push({
          data: nodeData(
            `测试项 M${mi + 1}-S${si + 1}-T${ti + 1}`,
            3,
            { expand: false },
          ),
          children: itemChildren,
        })
      }
      modChildren.push({
        data: nodeData(`子模块 M${mi + 1}-S${si + 1}`, 2, { expand: false }),
        children: subChildren,
      })
    }
    children.push({
      data: nodeData(`模块 M${mi + 1}`, 1, { expand: false }),
      children: modChildren,
    })
  }

  return {
    data: nodeData('演示需求（约 1 万条用例）', 0, { expand: true }),
    children,
  }
}
