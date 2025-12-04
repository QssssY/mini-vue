import { isFunction } from "../utils"
import { effect, track, trigger } from "./effect"

export function computed(getterOrOption) {
  let getter, setter
  if (isFunction(getterOrOption)) {
    getter = getterOrOption
    setter = () => {
      console.log('computed is readonly');
    }
  } else {
    getter = getterOrOption.get
    setter = getterOrOption.set
  }
  return new computedImpl(getter, setter)
}

class computedImpl {
  constructor(getter, setter) {
    this._setter = setter
    this._value = undefined // 缓存的值，初始未计算
    this._dirty = true // 脏数据标志，需要重新计算
    // 创建effect，但延迟执行（lazy: true）
    this._effect = effect(getter, {
      lazy: true,
      scheduler: () => {
        if (!this._dirty) {
          this._dirty = true // 标记计算属性为“脏数据”  
          trigger(this, 'value') // 触发那些依赖于这个计算属性（double）的 effect 
        }
      }
    })
  }

  get value() {
    // _dirty为true，需要计算
    if (this._dirty) {
      this._value = this._effect()// 执行effect函数计算值
      this._dirty = false  // 标记为已计算
      track(this, 'value') // 追踪依赖
    }
    return this._value
  }

  set value(newValue) {
    this._setter(newValue)
  }
}