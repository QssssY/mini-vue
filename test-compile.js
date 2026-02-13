const { compile } = require('./src/compiler');

const template = `
  <ul>
    <li v-for="(item, index) in items" :key="item.name">
      {{index}} - {{item.name}}
    </li>
  </ul>
`;

const result = compile(template);
console.log('编译结果:');
console.log(result);