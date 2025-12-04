import { isObject, hasChanged, isArray } from '../utils/index.js';
import { track, trigger } from './effect.js'

const proxyMap = new WeakMap()
export function reactive(target) {
  if (!isObject(target)) {
    return target
  }
  //如果已经是proxy对象，直接返回，避免重复代理
  if (isReactive(target)) {
    return target
  }

  //如果这个原始对象已经有代理对象了直接返回
  if (proxyMap.has(target)) {
    return proxyMap.get(target)
  }

  const proxy = new Proxy(target, {
    get(target, key, receiver) {
      //原始对象是无法触发这个逻辑的，只有proxy对象才能触发这个逻辑
      if (key === '__isReactive') {
        return true
      }
      const res = Reflect.get(target, key, receiver)
      track(target, key)
      //如果获得的res依旧是一个对象，那就重复reactive步骤，直到他是一个属性为止
      return isObject(res) ? reactive(res) : res
    },
    set(target, key, value, receiver) {
      let oldLength = target.length
      //拿到更新前的数据，如果更新前的数据 === 更新后的数据就没必要调用trigger了
      const oldValue = target[key]
      const res = Reflect.set(target, key, value, receiver)
      if (hasChanged(oldValue, value)) {
        trigger(target, key)
        if (isArray(target) && hasChanged(oldLength, target.length)) {
          trigger(target, 'length')
        }
      }
      return res
    }
  })
  //缓存一下当前的proxy对象，作为多个对象是否重复代理同一个原始对象的判断条件
  proxyMap.set(target, proxy)
  return proxy
}

export function isReactive(target) {
  //当target是代理对象时,将会被get拦截，然后返回true
  return !!(target && target.__isReactive)
}