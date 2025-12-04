import { hasChanged, isObject } from "../utils"
import { track, trigger } from "./effect"
import { reactive } from "./reactive"
export function ref(value) {
  //避免重复代理，如果已经是ref对象直接返回
  if (isRef(value)) {
    return value
  }

  const refImpl = new RefImpl(value)
  return refImpl
}

//ref对象才有__isRef属性
export function isRef(value) {
  return !!(value && value.__isRef)
}

class RefImpl {
  constructor(value) {
    this.__isRef = true
    this._value = convert(value)
  }
  get value() {
    track(this, 'value')
    return this._value
  }
  set value(newValue) {
    //如果旧值真的发生了改变，再去调用trigger重新更新
    if (hasChanged(this._value, newValue)) {
      //避免出现风险，比如newValue也是个对象，所以判断一下
      this._value = convert(newValue)
      trigger(this, 'value')
    }
  }
}

//如果是对象这种复杂数据类型用reactive封装，简单数据类型直接返回
function convert(value) {
  return isObject(value) ? reactive(value) : value
}