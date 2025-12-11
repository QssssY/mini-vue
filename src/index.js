import { effect, ref, reactive } from "./reactive";
import { h, render, createApp, nextTick } from './runtime';
import { parse } from "./compiler";

//简单测试
/* const Comp = {
  props: ['foo'],
  render(ctx) {
    return h('div', { class: 'a', id: ctx.bar }, ctx.foo);
  },
};

const vnodeProps = {
  foo: 'foo',
  bar: 'bar',
};

const vnode1 = h(Comp, vnodeProps);
render(vnode1, document.body); // 渲染为<div class="a" bar="bar">foo</div>` */

//主动更新
/* createApp({
  setup() {
    const count = ref(0);
    const add = () => {
      count.value++;
      count.value++;
      count.value++;
    };
    return {
      count,
      add,
    };
  },
  render(ctx) {
    console.log('render');
    return [
      h('div', { id: 'div' }, ctx.count.value),
      h(
        'button',
        {
          id: 'btn',
          onClick: ctx.add,
        },
        'add'
      ),
    ];
  },
}).mount(document.body);

const div = document.getElementById('div');
const btn = document.getElementById('btn');
console.log(div.innerHTML);

btn.click();
console.log(div.innerHTML);

nextTick(() => {
  console.log(div.innerHTML);
}); */


// 测试响应式系统
/* const Child = {
  props: ['foo'],
  render(ctx) {
    console.log('Child render', ctx.foo);
    return h('div', { class: 'a', id: ctx.bar }, ctx.foo);
  },
};

const Parent = {
  setup() {
    const vnodeProps = reactive({
      foo: 'foo',
      bar: 'bar',
    });

    const updateProps = () => {
      console.log('开始更新数据...');
      vnodeProps.foo = 'new foo value';
    };

    return { vnodeProps, updateProps };
  },
  render(ctx) {
    console.log('Parent render');
    return [
      h(Child, ctx.vnodeProps),
      h('button', { onClick: ctx.updateProps }, '更新数据')
    ];
  },
};

render(h(Parent), document.body); */


console.log(parse('<div id = "foo" v-if = "ok">hello {{name}}</div>'));
