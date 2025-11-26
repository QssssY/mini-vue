import { ShapeFlags } from "./vnode"
import { patchProps } from "./patchProps"

export function render(vnode, container) {
  const prevNode = container._vnode
  if (!vnode) {
    if (prevNode) {
      unmount(prevNode)
    }
  } else {
    patch(prevNode, vnode, container)
  }
  container._vnode = vnode
}

//卸载vnode
function unmount(vnode) {
  const { shapeFlag, el } = vnode
  if (shapeFlag & ShapeFlags.COMPONENT) {
    unmountComponent(vnode)
  } else if (shapeFlag & ShapeFlags.FRAGMENT) {
    unmountFragment(vnode)
  } else {
    el.parentNode.removeChild(el)
  }
}

//n1是上一个虚拟dom，n2是当前传入的虚拟dom
function patch(n1, n2, container, anchor) {
  //检查是否是相同类型的vnode
  if (n1 && !isSameVNode(n1, n2)) {
    // 不同类型，先卸载旧的，再挂载新的
    anchor = (n1.anchor || n1.el).nextSibling // 记录插入位置
    unmount(n1) // 卸载旧节点
    n1 = null // 标记为没有旧节点（全新挂载）
  }
  //根据新vnode的类型进行不同的处理
  const { shapeFlag } = n2
  if (shapeFlag & ShapeFlags.COMPONENT) {
    processComponent(n1, n2, container, anchor)  // 处理组件
  } else if (shapeFlag & ShapeFlags.TEXT) {
    processText(n1, n2, container, anchor) // 处理文本节点
  } else if (shapeFlag & ShapeFlags.FRAGMENT) {
    processFragment(n1, n2, container, anchor)  // 处理Fragment
  } else {
    processElement(n1, n2, container, anchor) // 处理普通元素
  }
}


function processComponent(n1, n2, container, anchor) { }

function unmountComponent(vnode) {
  //todo
}

function processFragment(n1, n2, container, anchor) {
  const fragmentStartAnchor = (n2.el = n1 ? n1.el : document.createTextNode(''))
  const fragmentEndAnchor = (n2.anchor = n1 ? n1.anchor : document.createTextNode(''))
  if (n1) {
    patchChildren(n1, n2, container, fragmentEndAnchor)
  } else {
    container.insertBefore(fragmentStartAnchor, anchor)
    container.insertBefore(fragmentEndAnchor, anchor)
    mountChildren(n2.children, container, fragmentEndAnchor)
  }
}

function unmountFragment(vnode) {
  let { el: cur, anchor: end } = vnode
  const { parentNode } = cur
  while (cur !== end) {
    let next = cur.nextSibling
    parentNode.removeChild(cur)
    cur = next
  }
  // 最后移除结束锚点
  parentNode.removeChild(end)
}

function processText(n1, n2, container, anchor) {
  if (n1) {
    n2.el = n1.el
    n1.el.textContent = n2.children
  } else {
    mountTextNode(n2, container, anchor)
  }
}

function mountTextNode(vnode, container, anchor) {
  const textNode = document.createTextNode(vnode.children)
  // container.appendChild(textNode)
  container.insertBefore(textNode, anchor)
  vnode.el = textNode
}

function processElement(n1, n2, container, anchor) {
  if (n1) {
    // 更新现有元素
    patchElement(n1, n2)
  } else {
    // 挂载新元素
    mountElement(n2, container, anchor)
  }
}

function patchElement(n1, n2) {
  //如果n1存在,直接复用
  n2.el = n1.el //直接复用旧元素的DOM引用
  //更新属性
  patchProps(n1.props, n2.props, n2.el)
  //更新子节点（最复杂的部分）
  patchChildren(n1, n2, n2.el)
}

function mountElement(vnode, container, anchor) {
  const { type, props, shapeFlag, children } = vnode
  const el = document.createElement(type)
  // mountProps(props, el)
  patchProps(null, props, el) // null表示没有旧属性
  if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {
    // 文本子节点：直接设置textContent
    mountTextNode(vnode, el)
  } else if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
    // 数组子节点：递归挂载每个子节点
    mountChildren(children, el)
  }
  // container.appendChild(el)
  container.insertBefore(el, anchor)
  vnode.el = el // 保存真实DOM的引用
}

function mountChildren(children, container, anchor) {
  children.forEach(child => {
    patch(null, child, container, anchor)
  })
}

function patchChildren(n1, n2, container, anchor) {
  const { shapeFlag: prevShapeFlag, children: c1 } = n1
  const { shapeFlag, children: c2 } = n2
  if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {

    if (prevShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
      unmountChildren(c1)
    }
    if (c1 !== c2) {
      container.textContent = c2
    }

  } else if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {

    if (prevShapeFlag & ShapeFlags.TEXT_CHILDREN) {
      container.textContent = ''
      mountChildren(c2, container, anchor)
    } else if (prevShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
      patchArrayChildren(c1, c2, container, anchor)
    } else {
      mountChildren(c2, container, anchor)
    }

  } else {

    if (prevShapeFlag & ShapeFlags.TEXT_CHILDREN) {
      container.textContent = ''
    } else if (prevShapeFlag & ShapeFlags.ARRAY_CHILDREN) {
      unmountChildren(c1)
    }

  }
}

function patchArrayChildren(c1, c2, container, anchor) {
  const oldLength = c1.length
  const newLength = c2.length
  const commonLength = Math.min(oldLength, newLength)
  for (let i = 0; i < commonLength; i++) {
    patch(c1[i], c2[i], container, anchor)
  }
  if (oldLength > newLength) {
    unmountChildren(c1.slice(commonLength))
  } else if (oldLength < newLength) {
    mountChildren(c2.slice(commonLength), container, anchor)
  }
}

function unmountChildren(children) {
  children.forEach(child => {
    unmount(child)
  })
}

function isSameVNode(n1, n2) {
  return n1.type === n2.type
}