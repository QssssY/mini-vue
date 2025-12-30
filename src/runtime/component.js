import { patch } from "./render";
import { reactive, effect } from '../reactivity'
import { normalizeVNode } from './vnode'
import { queueJob } from "./scheduler";
import { compile } from "../compiler";

export function mountComponent(vnode, container, anchor) {

  const { type: Component } = vnode

  const instance = (vnode.component = {
    props: {}, // 组件声明的属性
    attrs: {}, // 未声明的属性
    setupState: null, // setup函数返回值
    ctx: null, // 渲染上下文（props + setupState）
    update: null, // 更新函数
    isMounted: false, // 是否已挂载
    subTree: null,  // 渲染的VNode子树
    next: null, // 组件更新时，把待更新的VNode暂放在这里
  })

  updateComponentProps(instance, vnode)

  instance.setupState = Component.setup?.(instance.props, { attrs: instance.attrs }) || {}
  //ctx是非响应式的
  instance.ctx = {
    ...instance.props,
    ...instance.setupState
  }

  //当组件没有 render 函数但有 template 属性时，进入编译流程
  if (!Component.render && Component.template) {
    let { template } = Component
    //如果模板以 # 开头（如 "#app"），则作为选择器从 DOM 中获取对应元素的 innerHTML
    if (template[0] === '#') {
      const el = document.querySelector(template)
      template = el ? el.innerHTML : ''
    }
    const code = compile(template)
    Component.render = new Function('ctx', code)
    console.log(Component.render);
  }

  instance.update = effect(() => {
    // 首次挂载
    if (!instance.isMounted) {
      const subTree = instance.subTree = normalizeVNode(Component.render(instance.ctx))
      fallThrough(instance, subTree)
      patch(null, subTree, container, anchor)
      vnode.el = subTree.el
      instance.isMounted = true
    } else {
      // 更新阶段
      // instance.next存在，代表是被动更新。否则是主动更新
      if (instance.next) {
        vnode = instance.next // 使用新的VNode
        instance.next = null; // 清空待更新标记
        updateComponentProps(instance, vnode); // 更新props
        instance.ctx = {
          ...instance.props,
          ...instance.setupState
        }; // 重建上下文
      }
      const prevSubTree = instance.subTree // 上一次的子树
      const subTree = instance.subTree = normalizeVNode(Component.render(instance.ctx))
      fallThrough(instance, subTree)
      patch(prevSubTree, subTree, container, anchor)
      vnode.el = subTree.el
    }
  }, {
    scheduler: queueJob
  })
  vnode.component = instance
}

function updateComponentProps(instance, vnode) {
  const { type: Component, props: vnodeProps } = vnode

  //分离props和attrs
  for (const key in vnodeProps) {
    if (Component.props && Component.props.includes(key)) {
      instance.props[key] = vnodeProps[key] // 声明的属性 → props
    } else {
      instance.attrs[key] = vnodeProps[key] // 未声明的属性 → attrs
    }
  }
  instance.props = reactive(instance.props)
}

function fallThrough(instance, subTree) {
  if (Object.keys(instance.attrs).length) {
    subTree.props = {
      ...subTree.props, // 保留子节点自身的属性
      ...instance.attrs // 透传未声明的属性
    }
  }
}