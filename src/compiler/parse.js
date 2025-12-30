import { NodeTypes, ElementTypes, createRoot } from './ast'
import { isNativeTag, isVoidTag } from '.'
import { camelize } from '../utils'

export function parse(content) {
  const context = createParserContext(content)
  const children = parseChildren(context)
  return createRoot(children)
}


function parseChildren(context) {
  const nodes = []
  while (!isEnd(context)) {
    const s = context.source
    let node
    if (s.startsWith(context.options.delimiters[0])) {
      node = parseInterpolation(context)
    } else if (s.startsWith('<')) {
      node = parseElement(context)
    } else {
      node = parseText(context)
    }
    nodes.push(node)
  }
  //空格优化
  let removedWhitespaces = false;
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type === NodeTypes.TEXT) {
      // 区分文本节点是否全是空白
      if (/[^\t\r\f\n ]/.test(node.content)) {
        // 文本节点有一些字符
        node.content = node.content.replace(/[\t\r\f\n ]+/g, ' ');
      } else {
        // 文本节点全是空白
        const prev = nodes[i - 1];
        const next = nodes[i + 1];
        if (
          !prev ||
          !next ||
          (prev.type === NodeTypes.ELEMENT &&
            next.type === NodeTypes.ELEMENT &&
            /[\r\n]/.test(node.content))
        ) {
          // 删除空白节点
          removedWhitespaces = true;
          nodes[i] = null;
        } else {
          node.content = ' ';
        }
      }
    }
  }

  return removedWhitespaces ? nodes.filter(Boolean) : nodes;
}

//处理插值表达式
function parseInterpolation(context) {
  const [open, close] = context.options.delimiters

  advanceBy(context, open.length) //处理掉{{

  const endIndex = context.source.indexOf(close)

  const content = parseTextData(context, endIndex).trim()

  advanceBy(context, close.length)//处理掉}}

  return {
    type: NodeTypes.INTERPOLATION,
    content: {
      type: NodeTypes.SIMPLE_EXPRESSION,
      content,
      isStatic: false, // 动态表达式
    },
  };
}

function parseElement(context) {
  //解析开始标签
  const element = parseTag(context)

  //如果是自闭合标签，直接返回
  if (element.isSelfClosing || context.options.isVoidTag(element.tag)) {
    return element
  }

  //解析子节点
  element.children = parseChildren(context)

  //解析结束标签
  parseTag(context)

  return element
}

//处理标签
function parseTag(context) {
  const match = /^<\/?([a-z][^\t\r\n\f />]*)/i.exec(context.source)
  const tag = match[1]

  advanceBy(context, match[0].length)
  advanceSpace(context)

  //解析属性
  const { props, directives } = parseAttributes(context)
  //判断是否是自闭合标签
  const isSelfClosing = context.source.startsWith('/>')
  //根据判断结果推进不同的字符数
  advanceBy(context, isSelfClosing ? 2 : 1)

  // 判断是组件还是原生元素
  const tagType = isComponent(tag, context)
    ? ElementTypes.COMPONENT
    : ElementTypes.ELEMENT

  return {
    type: NodeTypes.ELEMENT,
    tag, // 标签名,
    tagType, // 是组件还是原生元素,
    props, // 属性节点数组,
    directives, // 指令数组
    isSelfClosing, // 是否是自闭合标签,
    children: [],
  }
}

// 解析所有属性
function parseAttributes(context) {
  const props = [] //普通属性数组
  const directives = [] //指令数组

  //直到遇到>或/>代表着属性解析完毕
  while (
    context.source.length &&
    !context.source.startsWith('>') &&
    !context.source.startsWith('/>')
  ) {
    const attr = parseAttribute(context) // 解析单个属性
    if (attr.type === NodeTypes.DIRECTIVE) {
      directives.push(attr) // 指令放入directives
    } else {
      props.push(attr) // 普通属性放入props
    }
  }

  return { props, directives }
}

//解析单个属性
function parseAttribute(context) {
  const match = /^[^\t\r\n\f />][^\t\r\n\f />=]*/.exec(context.source)
  const name = match[0] //属性名

  advanceBy(context, name.length)
  advanceSpace(context)

  let value //属性值
  if (context.source[0] === '=') {
    advanceBy(context, 1)
    advanceSpace(context)
    value = parseAttributeValue(context)
  }

  // Directive
  if (/^(:|@|v-)/.test(name)) {
    let dirName, argContent
    if (name[0] === ':') {
      dirName = 'bind'
      argContent = name.slice(1) //去掉指令前缀符号
    } else if (name[0] === '@') {
      dirName = 'on'
      argContent = name.slice(1) //去掉指令前缀符号
    } else if (name.startsWith('v-')) {
      /* name.slice(2) 去掉'v-'前缀
      然后按':'分割指令名和参数 
      例如：'v-bind:value' → slice(2) → 'bind:value' → split(':') → ['bind', 'value']
      */
      [dirName, argContent] = name.slice(2).split(':')
    }

    return {
      type: NodeTypes.DIRECTIVE,
      name: dirName, // 指令名（'bind', 'on', 'model'等）
      // arg：指令的属性名    
      arg: argContent && {
        type: NodeTypes.SIMPLE_EXPRESSION,
        content: camelize(argContent), // 参数名驼峰化
        isStatic: true, // 静态参数（不会变化）
      }, // 表达式节点
      // exp：指令的表达式（Expression）
      exp: value && {
        type: NodeTypes.SIMPLE_EXPRESSION,
        content: value.content, // 表达式内容，如"data", "handler"
        isStatic: false, // 动态表达式（会变化）
      }// 表达式节点
    }
  }

  // Attribute
  return {
    type: NodeTypes.ATTRIBUTE,
    name,
    value: value && {
      type: NodeTypes.TEXT,
      content: value.content,
    } // 纯文本节点
  }
}

// 解析属性值
function parseAttributeValue(context) {
  const quote = context.source[0]
  advanceBy(context, quote.length)
  advanceSpace(context)

  const endIndex = context.source.indexOf(quote)
  const content = parseTextData(context, endIndex)

  advanceBy(context, quote.length)
  advanceSpace(context)

  return { content }
}

/* 
  处理文本
  缺陷：不支持文本节点中带 '<' 号
  a < b
  </ 
*/
function parseText(context) {
  const endTokens = ['<', context.options.delimiters[0]]
  let endIndex = context.source.length // 初始化为最大可能值，比如是纯文本的情况

  for (let i = 0; i < endTokens.length; i++) {
    const index = context.source.indexOf(endTokens[i])
    if (index !== -1 && index < endIndex) {
      endIndex = index // 取最小的索引（最近的结束标记）
    }
  }
  const content = parseTextData(context, endIndex)
  return {
    type: NodeTypes.TEXT,
    content
  }
}

// 截取文本内容
function parseTextData(context, length) {
  const text = context.source.slice(0, length)
  advanceBy(context, length) // 推进解析位置
  return text
}

//创建上下文对象
function createParserContext(content) {
  return {
    options: {
      delimiters: ['{{', '}}'],// 插值定界符
      isVoidTag, // 判断自闭合标签
      isNativeTag, // 判断原生标签
    },
    source: content // 原始模板字符串
  }
}

//判断是否结束，条件是直到遇到结束标签或字符串结束
function isEnd(context) {
  const s = context.source
  return s.startsWith('</') || !s
}

// 切除已处理的部分
function advanceBy(context, numberOfCharacters) {
  context.source = context.source.slice(numberOfCharacters)
}
//处理空格
function advanceSpace(context) {
  const match = /^[\t\r\n\f ]+/.exec(context.source)
  if (match) {
    advanceBy(context, match[0].length)
  }
}
//判断是否是组件
function isComponent(tag, context) {
  return !context.options.isNativeTag(tag);
}