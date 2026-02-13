import { ElementTypes, NodeTypes } from "./ast";
import { capitalize } from '../utils'


export function generate(ast) {
  let returns = traverseNode(ast)
  const code = `
  const {  h, Text, Fragment, renderList,resolveComponent} = MiniVue;
  with(ctx){
    return ${returns}
  }
  `
  return code
}

function traverseNode(node, parent) {
  switch (node.type) {
    //根节点
    case NodeTypes.ROOT:
      //单节点情况
      if (node.children.length === 1) {
        return traverseNode(node.children[0], node)
      }
      const result = traverseChildren(node, parent)
      return result
    // 处理元素节点
    case NodeTypes.ELEMENT:
      return resolveElementASTNode(node, parent)
    // 处理插值   
    case NodeTypes.INTERPOLATION:
      return createTextVnode(node.content)
    // 处理文本  
    case NodeTypes.TEXT:
      return createTextVnode(node)
  }
}

function createTextVnode(node) {
  const child = createText(node)
  return `h(Text,null,${child})`
}

function createElementVNode(node) {
  const { tagType } = node
  const tag =
    tagType === ElementTypes.ELEMENT
      ? `"${node.tag}" `
      : `resolveComponent("${node.tag}")`

  const propArr = createPropArr(node)

  let propStr = propArr.length ? `{${propArr.join(', ')}}` : 'null'

  if (!node.children.length) {
    if (propStr === 'null') {
      return `h(${tag})`
    }
    return `h(${tag},${propStr})`
  }

  const childrenStr = traverseChildren(node)
  return `h(${tag},${propStr},${childrenStr})`
}

function createPropArr(node) {
  const { props, directives } = node

  //返回合并后的数组：普通属性 + 指令转换结果
  return [
    //处理普通HTML属性
    ...props.map(prop => `${prop.name}: ${createText(prop.value)}`),
    //处理指令（v-bind, v-on, v-html等）
    ...directives.map(dir => {
      switch (dir.name) {
        case 'bind':// v-bind或:
          // 格式: 参数名: 表达式
          return `${dir.arg.content}: ${createText(dir.exp)}`

        case 'on':// v-on或@
          // 事件名转为驼峰：click → onClick
          const eventName = `on${capitalize(dir.arg.content)}`
          let exp = dir.exp.content

          // 判断是否为函数调用格式
          // 正则解释：/\([^)]*?\)$/ 
          // - 以括号结尾，括号内可以有任意字符
          // - 且不包含箭头函数（避免重复包装）
          if (/\([^)]*?\)$/.test(exp) && !exp.includes('=>')) {
            exp = `$event => (${exp})`;  // 自动包装箭头函数
          }

          return `${eventName}: ${exp}`

        case 'html':// v-html
          // 转换为innerHTML属性
          return `innerHTML: ${createText(dir.exp)}`

        default:
          return `${dir.arg.content}: ${createText(dir.exp)}`
      }
    })
  ]
}

function traverseChildren(node, parent) {
  const { children } = node
  //单子节点优化
  if (children.length === 1) {
    const child = children[0]
    if (child.type === NodeTypes.TEXT) {
      return createText(child)
    }
    if (child.type === NodeTypes.INTERPOLATION) {
      return createText(child.content)
    }
    return traverseNode(child, node)
  }
  const results = []
  for (let i = 0; i < children.length; i++) {
    results.push(traverseNode(children[i], node))
  }
  return `[${results.join(', ')}]`
}

// 文本内容处理,如果是动态表达式就直接返回，静态文本则使用JSON.stringify包装
function createText({ isStatic = true, content = '' } = {}) {
  return isStatic ? JSON.stringify(content) : content
}


//专门处理特殊指令
function resolveElementASTNode(node, parent) {

  const ifNode = pluck(node.directives, 'if') || pluck(node.directives, 'else-if')

  if (ifNode) {
    const { exp } = ifNode
    let condition = exp.content
    let consequent = resolveElementASTNode(node, parent)
    let alternate

    const { children } = parent
    let i = children.findIndex(child => child === node) + 1

    for (; i < children.length; i++) {
      const sibling = children[i]
      //处理空白文本
      if (sibling.type === NodeTypes.TEXT && !sibling.trim()) {
        children.splice(i, 1)
        i--
        continue
      }

      if (sibling.type === NodeTypes.ELEMENT) {
        if (pluck(sibling.directives, 'else') || pluck(sibling.directives, 'else-if', false)) {
          alternate = resolveElementASTNode(sibling, parent)
          children.splice(i, 1)
          break
        }
      }
    }

    return `
     ${condition} ? ${consequent} : ${alternate || `h(Text,null,'')`}
    `
  }

  const vModel = pluck(node.directives, 'model')

  if (vModel) {
    node.directives.push({
      type: NodeTypes.DIRECTIVE,
      name: 'bind',
      exp: vModel.exp, // 表达式节点
      arg: {
        type: NodeTypes.SIMPLE_EXPRESSION,
        content: 'value',
        isStatic: true,
      }, // 表达式节点
    },
      {
        type: NodeTypes.DIRECTIVE,
        name: 'on',
        exp: {
          type: NodeTypes.SIMPLE_EXPRESSION,
          content: `($event) => ${vModel.exp.content} = $event.target.value`,
          isStatic: false,
        }, // 表达式节点
        arg: {
          type: NodeTypes.SIMPLE_EXPRESSION,
          content: 'input',
          isStatic: true,
        }, // 表达式节点
      })
  }

  const forNode = pluck(node.directives, 'for')

  if (forNode) {
    //(item,index) => items
    const { exp } = forNode
    const [args, source] = exp.content.split(/\sin\s|\sof\s/)
    return `
      h(Fragment,
      null,
      renderList(${source.trim()},${args.trim()} => ${resolveElementASTNode(node, parent)})
    )`
  }

  // 如果没有特殊指令，返回普通的元素节点
  return createElementVNode(node)
}

function pluck(directives, name, remove = true) {
  const index = directives.findIndex(dir => dir.name === name)
  const dir = directives[index]
  if (index > -1 && remove) {
    directives.splice(index, 1)
  }
  return dir
}