export const NodeTypes = {
  ROOT: 'ROOT',        // 根节点
  ELEMENT: 'ELEMENT',   // 元素节点
  TEXT: 'TEXT',         // 文本节点
  SIMPLE_EXPRESSION: 'SIMPLE_EXPRESSION', // 简单表达式
  INTERPOLATION: 'INTERPOLATION', // 插值表达式
  ATTRIBUTE: 'ATTRIBUTE',         // 属性
  DIRECTIVE: 'DIRECTIVE',         // 指令
};

export const ElementTypes = {
  ELEMENT: 'ELEMENT',    // 普通HTML元素
  COMPONENT: 'COMPONENT', // 组件
};

//创建根节点函数
export function createRoot(children) {
  return {
    type: NodeTypes.ROOT,
    children,
  }
};