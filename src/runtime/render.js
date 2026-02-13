import { ShapeFlags } from "./vnode"
import { patchProps } from "./patchProps"
import { mountComponent } from './component'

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

//prevVNode是上一个虚拟dom，nextVNode是当前传入的虚拟dom
export function patch(prevVNode, nextVNode, container, anchor) {
  //检查是否是相同类型的vnode
  if (prevVNode && !isSameVNode(prevVNode, nextVNode)) {
    // 不同类型，先卸载旧的，再挂载新的
    anchor = (prevVNode.anchor || prevVNode.el).nextSibling // 记录插入位置
    unmount(prevVNode) // 卸载旧节点
    prevVNode = null // 标记为没有旧节点（全新挂载）
  }
  //根据新vnode的类型进行不同的处理
  const { shapeFlag } = nextVNode
  if (shapeFlag & ShapeFlags.COMPONENT) {
    processComponent(prevVNode, nextVNode, container, anchor)  // 处理组件
  } else if (shapeFlag & ShapeFlags.TEXT) {
    processText(prevVNode, nextVNode, container, anchor) // 处理文本节点
  } else if (shapeFlag & ShapeFlags.FRAGMENT) {
    processFragment(prevVNode, nextVNode, container, anchor)  // 处理Fragment
  } else {
    processElement(prevVNode, nextVNode, container, anchor) // 处理普通元素
  }
}


function processComponent(prevVNode, nextVNode, container, anchor) {
  if (prevVNode) {
    updateComponent(prevVNode, nextVNode)
  } else {
    mountComponent(nextVNode, container, anchor)
  }
}

function unmountComponent(vnode) {
  unmount(vnode.component.subTree)
}

function updateComponent(prevVNode, nextVNode) {
  nextVNode.component = prevVNode.component // 复用组件实例
  nextVNode.component.next = nextVNode
  nextVNode.component.update() // 触发组件更新
}

function processFragment(prevVNode, nextVNode, container, anchor) {
  const fragmentStartAnchor = (nextVNode.el = prevVNode ? prevVNode.el : document.createTextNode(''))
  const fragmentEndAnchor = (nextVNode.anchor = prevVNode ? prevVNode.anchor : document.createTextNode(''))
  if (prevVNode) {
    patchChildren(prevVNode, nextVNode, container, fragmentEndAnchor)
  } else {
    container.insertBefore(fragmentStartAnchor, anchor)
    container.insertBefore(fragmentEndAnchor, anchor)
    mountChildren(nextVNode.children, container, fragmentEndAnchor)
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

function processText(prevVNode, nextVNode, container, anchor) {
  if (prevVNode) {
    if (prevVNode.children !== nextVNode.children) { // 先比较内容是否相同
      prevVNode.el.textContent = nextVNode.children // 不同才更新
    }
    nextVNode.el = prevVNode.el
  } else {
    mountTextNode(nextVNode, container, anchor)
  }
}

function mountTextNode(vnode, container, anchor) {
  const textNode = document.createTextNode(vnode.children)
  // container.appendChild(textNode)
  container.insertBefore(textNode, anchor)
  vnode.el = textNode
}

function processElement(prevVNode, nextVNode, container, anchor) {
  if (prevVNode) {
    // 更新现有元素
    patchElement(prevVNode, nextVNode)
  } else {
    // 挂载新元素
    mountElement(nextVNode, container, anchor)
  }
}

function patchElement(prevVNode, nextVNode) {
  //如果prevVNode存在,直接复用
  nextVNode.el = prevVNode.el //直接复用旧元素的DOM引用
  //更新属性
  patchProps(prevVNode.props, nextVNode.props, nextVNode.el)
  //更新子节点（最复杂的部分）
  patchChildren(prevVNode, nextVNode, nextVNode.el)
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
  } else if (children != null) {
    // ✅ 处理单个VNode子节点（如Fragment、普通元素等）
    patch(null, children, el)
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

function patchChildren(prevVNode, nextVNode, container, anchor) {
  const { shapeFlag: prevShapeFlag, children: c1 } = prevVNode
  const { shapeFlag, children: c2 } = nextVNode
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
      //如果第一个元素有key，那么当作其他元素都有key
      if (c1[0] && c1[0].key != null && c2[0] && c2[0].key != null) {
        patchKeyedChildren(c1, c2, container, anchor)
      } else {
        patchUnkeyedChildren(c1, c2, container, anchor)
      }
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


function patchKeyedChildren(c1, c2, container, anchor) {
  // i: 已处理完的头部节点数量
  // e1: 旧数组的结束索引  
  // e2: 新数组的结束索引
  let i = 0
  let e1 = c1.length - 1
  let e2 = c2.length - 1
  // 从左至右依次比对
  while (i <= e1 && i <= e2) {
    if (isSameVNode(c1[i], c2[i])) {
      patch(c1[i], c2[i], container, anchor) // 相同节点，更新
      i++
    } else {
      break
    }
  }
  //从右至左依次比对
  while (i <= e1 && i <= e2) {
    if (isSameVNode(c1[e1], c2[e2])) {
      patch(c1[e1], c2[e2], container, anchor)
      e1--
      e2--
    } else {
      break
    }
  }

  if (i > e1 && i <= e2) {
    // 旧数组处理完了，新数组还有剩余 → 新增节点
    for (let j = i; j <= e2; j++) {
      const nextPos = j + 1
      const curAnchor = (c2[nextPos] && c2[nextPos].el) || anchor
      patch(null, c2[j], container, curAnchor)
    }
  } else if (i > e2 && i <= e1) {
    // 新数组处理完了，旧数组还有剩余 → 删除节点
    for (let j = i; j <= e1; j++) {
      unmount(c1[j])
    }
  } else {
    const map = new Map()

    //经过头尾比对后，已经复用了部分元素，需要缩小处理范围以避免误操作已复用的节点
    for (let j = i; j <= e1; j++) {
      const prev = c1[j]
      /*
        prev: prev 表示对象的 prev 属性值是变量 prev（即旧节点 c1[j]）
        j: j 表示对象的 j 属性值是变量 j（即当前循环的索引）
       */
      map.set(prev.key, { prev, j }) //等价于 { prev: prev, j: j }
    }

    let maxIndex = 0 //最大索引
    let move = false // 是否需要移动节点
    let toMounted = [] // 记录需要新增的节点位置  
    const source = new Array(e2 - i + 1).fill(-1) // 记录新旧位置映射
    for (let k = 0; k < source.length; k++) {
      const next = c2[k + i]
      if (map.has(next.key)) {
        const { prev, j } = map.get(next.key) // 找到对应的旧节点
        patch(prev, next, container, anchor) // 复用并更新
        if (j < maxIndex) {
          move = true;  // 发现顺序异常，需要移动
        } else {
          maxIndex = j // 更新最大索引
        }
        source[k] = j //记录新位置的元素在旧位置的下标
        map.delete(next.key) // 标记已处理
      } else {
        //将待新添加的节点的下标放入toMounted
        toMounted.push(k + i)
      }
    }
    map.forEach((prev) => {
      unmount(prev) // 删除新数组中不存在的旧节点
    })

    if (move) {
      //需要移动，则采用新的最长上升子序列算法
      /*
        seq记录的是：在source数组中，不需要移动的元素在source中的下标 
        比如：[1,2,4,3] 最长递增子序列是[1,2] 但是返回的是[0,1]
        即[1,2]在[1,2,4,3]的下标[0,1] 
      */
      const seq = getSequence(source) //获取最长递增子序列（不需要移动的节点索引） 
      let j = seq.length - 1  // 指向seq的末尾
      /*
      从后往前处理的优势：
        当我们处理节点k时，当前元素的下一个元素已经在正确位置了
        节点k+1就可以作为锚点
      */
      for (let k = source.length - 1; k >= 0; k--) {
        if (k === seq[j] && source[k] !== -1) {
          // 不需要移动
          j--
        } else {
          const pos = k + i
          const nextPos = pos + 1
          const curAnchor = (c2[nextPos] && c2[nextPos].el) || anchor
          if (source[k] === -1) {
            // 新增节点
            patch(null, c2[pos], container, curAnchor)
          } else {
            // 移动节点
            container.insertBefore(c2[pos].el, curAnchor)
          }
        }

      }
    } else if (toMounted.length) {
      //不需要移动，但还有未添加的元素
      for (let k = toMounted.length - 1; k >= 0; k--) {
        const pos = toMounted[k]
        const nextPos = pos + 1
        const curAnchor = (c2[nextPos] && c2[nextPos].el) || anchor
        patch(null, c2[pos], container, curAnchor)
      }
    }
  }
}

function patchUnkeyedChildren(c1, c2, container, anchor) {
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

function isSameVNode(prevVNode, nextVNode) {
  return prevVNode.type === nextVNode.type
}

function getSequence(nums) {
  const result = [];
  const position = [];
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === -1) {
      continue;
    }
    // result[result.length - 1]可能为undefined，此时nums[i] > undefined为false
    if (nums[i] > result[result.length - 1]) {
      result.push(nums[i]);
      position.push(result.length - 1);
    } else {
      let l = 0,
        r = result.length - 1;
      while (l <= r) {
        const mid = ~~((l + r) / 2);
        if (nums[i] > result[mid]) {
          l = mid + 1;
        } else if (nums[i] < result[mid]) {
          r = mid - 1;
        } else {
          l = mid;
          break;
        }
      }
      result[l] = nums[i];
      position.push(l);
    }
  }
  let cur = result.length - 1;
  // 这里复用了result，它本身已经没用了
  for (let i = position.length - 1; i >= 0 && cur >= 0; i--) {
    if (position[i] === cur) {
      result[cur--] = i;
    }
  }
  return result;
}

