const domPropsRE = /[A-Z]|^(value|checked|selected|muted|disabled)$/;
export function patchProps(oldProps, newProps, el) {
  //如果props引用相同，说明没有变化
  if (oldProps === newProps) {
    return
  }
  // 处理null/undefined情况
  oldProps = oldProps || {}
  newProps = newProps || {}
  //遍历新属性，设置或更新
  if (newProps) {
    for (const key in newProps) {
      /* 
        在虚拟 DOM 渲染逻辑中需要忽略 key 属性，
        核心原因是 key 是虚拟 DOM 内部用于优化更新的标识，而非 DOM 元素的实际属性
      */
      // 忽略 key 属性，不将其渲染到 DOM
      if (key === 'key') {
        continue
      }
      const prev = oldProps[key]
      const next = newProps[key]
      if (prev !== next) {
        patchDomProp(prev, next, key, el)// 有变化，更新属性
      }
    }
  }

  //遍历旧属性，移除新属性中不存在的
  if (oldProps) {
    for (const key in oldProps) {
      // 忽略 key 属性 因为key是虚拟dom比对的标识
      if (key === 'key') {
        continue
      }
      if (newProps[key] == null) { // 新属性中没有或为null
        patchDomProp(oldProps[key], null, key, el)
      }
    }
  }
}

function patchDomProp(prev, next, key, el) {
  switch (key) {
    case 'class':
      el.className = next || ''
      break;
    case 'style':
      if (next == null) {
        el.removeAttribute('style')
      } else {
        //先移除旧样式中不存在于新样式的属性
        if (prev) {
          for (const styleName in prev) {
            if (next[styleName] == null) {
              el.style[styleName] = ''
            }
          }
        }
        // 然后设置新样式
        for (const styleName in next) {
          el.style[styleName] = next[styleName];
        }
      }
      break;
    default:
      if (/^on[^a-z]/.test(key)) {
        const eventName = key.slice(2).toLowerCase()
        if (prev) {
          el.removeEventListener(eventName, prev)
        }
        if (next) {
          el.addEventListener(eventName, next)
        }
      } else if (domPropsRE.test(key)) {
        // 满足上面正则的，作为domProp赋值
        /* 特殊情况: 比如<input type="checkbox" checked /> 
        这里的 checked 省略了值，它翻译成 props 应该是这样：{ "checked": "" }
        它的值是空字符串。 但如果给 input 元素的 checked 直接赋值为空字符串，它实际上是赋值为 false 因此还要加个特殊判断 */
        if (next === '' && typeof el[key] === 'boolean') {
          next = true;
        }
        el[key] = next;
      } else {
        // 例如自定义属性{custom: ''}，应该用setAttribute设置为<input custom />
        // 而{custom: null}，应用removeAttribute设置为<input />
        if (next == null || next === false) {
          el.removeAttribute(key);
        } else {
          // 否则，用setAttribute
          el.setAttribute(key, next);
        }
      }
      break;
  }
}