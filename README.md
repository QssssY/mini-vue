# MiniVue

## 介绍

为了提升自己的编码水平，所以决定跟着b站up主<鱼斯林>进行复现mini-vue

从 createApp 开始，模板编译、创建组件实例、运行渲染函数、挂载虚拟 dom、接合响应式系统、patch 更新渲染、scheduler 任务调度。
1000 多行代码，零依赖，几乎实现了 vue 完整的流程。
项目结构尽量还原 vue3 源码，只做主线任务。

vue3 原 examples 除 svg 以外全部能移植使用

## 本地运行

```bash
npm install
cd src/examples
npm install
cd ../..
npm run dev
```
