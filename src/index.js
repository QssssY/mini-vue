import { reactive } from './reacitve/reactive';
import { effect } from './reacitve/effect';
import { ref } from './reacitve/ref';
import { computed } from './reacitve/computed';

/* const observed = window.observed = reactive({
  count: 0
});

effect(() => {
  console.log('observed.count is:', observed.count);
});
 */
/*
 const observed = (window.observed = reactive([1, 2, 3]))
 effect(() => {
   console.log('index 4 is', observed[4]);
 })
 effect(() => {
   console.log('length is', observed.length);
 })*/

/* const state = (window.state = reactive({ count: 0, name: 'Alice' }))

// 外层 effect
effect(() => {
  console.log('外层:', state.count)

  // 内层 effect
  effect(() => {
    console.log('内层:', state.name) // 只依赖 name
  })
}) */

// const num = (window.num = ref(0))

/* effect(() => {
  console.log('this num is:', num.value);
}) */
/* const c = (window.c = computed({
  get() {
    console.log('getter');
    return num.value * 2
  },
  set(newValue) {
    num.value = newValue
  }
})) */

/* const count = (window.count = reactive({ value: 1 }))
const double = computed(() => {
  console.log('double computed')
  return count.value * 2
})
const quadruple = computed(() => {
  console.log('quadruple computed')
  return double.value * 2
})

effect(() => {
  console.log('Effect:', quadruple.value)
})

console.log('--- 修改 count ---')
// count.value = 2 // 观察是否所有计算属性都正确更新 */

// 在调用 render 前添加检查

import { render, h, Text, Fragment } from './runtime';
const vnode = h(
  'div',
  {
    class: 'a b',
    style: {
      border: '1px solid',
      fontSize: '14px',
    },
    onClick: () => console.log('click'),
    id: 'foo',
    checked: '',
    custom: false,
  },
  [
    h('ul', null, [
      h('li', { style: { color: 'red' } }, 1),
      h('li', null, 2),
      h('li', { style: { color: 'blue' } }, 3),
      h(Fragment, null, [h('li', null, '4'), h('li')]),
      h('li', null, [h(Text, null, 'hello world')]),
    ]),
  ]
);

render(vnode, document.body);
