import { ShapeFlags } from "./vnode"

export function render(vnode, container) {
  mount(vnode, container)
}

function mount(vnode, container) {
  const { shapeFlag } = vnode
  if (shapeFlag & ShapeFlags.ELEMENT) {
    mountElement(vnode, container)
  } else if (shapeFlag & ShapeFlags.TEXT) {
    mountTextNode(vnode, container)
  } else if (shapeFlag & ShapeFlags.FRAGMENT) {
    mountFragment(vnode, container)
  } else {
    mountComponent(vnode, container)
  }
}

function mountElement(vnode, container) {
  const { type, props } = vnode
  const el = document.createElement(type)
  mountProps(props, el)
  mountChildren(vnode, el)
  container.appendChild(el)
  vnode.el = el
}

function mountTextNode(vnode, container) {
  const textNode = document.createTextNode(vnode.children)
  container.appendChild(textNode)
  vnode.el = textNode
}

function mountFragment(vnode, container) {
  mountChildren(vnode, container)
}

function mountComponent(vnode, container) {
  //todo
}

/* {
  class: 'a b',
  style: {
    color: 'red',
    fontSize: '14px',
  },
  onClick: () => console.log('click'),
  checked: '',
  custom: false
} */
function mountProps(props, el) {
  const domPropsRE = /[A-Z]|^(value|checked|selected|muted|disabled)$/;
  for (const key in props) {
    let value = props[key];
    switch (key) {
      case 'class':
        el.className = value
        break;
      case 'style':
        for (const styleName in value) {
          el.style[styleName] = value[styleName];
        }
        break;
      default:
        if (/^on[^a-z]/.test(key)) {
          const event = key.slice(2).toLowerCase();
          el.addEventListener(event, value)
        } else if (domPropsRE.test(key)) {
          // 满足上面正则的，作为domProp赋值
          /* 特殊情况: 比如<input type="checkbox" checked /> 
          这里的 checked 省略了值，它翻译成 props 应该是这样：{ "checked": "" }
          它的值是空字符串。 但如果给 input 元素的 checked 直接赋值为空字符串，它实际上是赋值为 false 因此还要加个特殊判断 */
          if (value === '' && typeof el[key] === 'boolean') {
            value = true;
          }
          el[key] = value;
        } else {
          // 例如自定义属性{custom: ''}，应该用setAttribute设置为<input custom />
          // 而{custom: null}，应用removeAttribute设置为<input />
          if (value == null || value === false) {
            el.removeAttribute(key);
          } else {
            // 否则，用setAttribute
            el.setAttribute(key, value);
          }
        }
        break;
    }
  }
}

function mountChildren(vnode, container) {
  const { shapeFlag, children } = vnode
  if (shapeFlag & ShapeFlags.TEXT_CHILDREN) {
    mountTextNode(vnode, container)
  } else if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
    children.forEach(child => {
      mount(child, container)
    })
  }
}