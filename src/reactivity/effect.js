let activeEffect = null
const effectStack = [] // effect 执行栈
export function effect(fn, options = {}) {
  const effectFn = () => {
    try {
      //入栈：保存当前 activeEffect
      effectStack.push(effectFn)
      activeEffect = effectFn
      return fn()
    } finally {
      // 出栈：恢复上一个 activeEffect
      effectStack.pop()
      //使activeEffect重新等于上一个effectFn,巧妙的是当是最后一个的时候它将是undefined
      activeEffect = effectStack[effectStack.length - 1]
    }
  }
  // 将选项挂载到 effect 函数上
  if (options.scheduler) {
    effectFn.scheduler = options.scheduler
  }
  // 如果不是懒执行，立即执行
  if (!options.lazy) {
    effectFn()
  }
  return effectFn
}

let targetMap = new WeakMap()
export function track(target, key) {
  if (!activeEffect) {
    return
  }
  let depsMap = targetMap.get(target)
  if (!depsMap) {
    targetMap.set(target, (depsMap = new Map()))
  }
  let deps = depsMap.get(key)
  if (!deps) {
    depsMap.set(key, (deps = new Set()))
  }
  deps.add(activeEffect)
}

export function trigger(target, key) {
  const depsMap = targetMap.get(target)
  if (!depsMap) {
    return
  }
  const deps = depsMap.get(key)
  if (!deps) {
    return
  }
  deps.forEach(effect => {
    if (effect.scheduler) {
      effect.scheduler(effect)// 如果有调度器，使用调度器
    } else {
      effect()// 否则直接执行 
    }
  })
}