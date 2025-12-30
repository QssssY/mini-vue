import { isString } from "../utils"
import { render } from "./render"
import { h } from "./vnode"

export function createApp(rootComponent) {
  const app = {
    mount(rootContainer) {
      if (isString(rootContainer)) {
        rootContainer = document.querySelector(rootContainer)
      }
      //如果组件没有render和template，则从挂载容器的innerHTML获取
      if (!rootComponent.render && !rootComponent.template) {
        rootComponent.template = rootContainer.innerHTML
      }
      // 清空容器
      rootContainer.innerHTML = ''

      render(h(rootComponent), rootContainer)
    }
  }
  return app
}