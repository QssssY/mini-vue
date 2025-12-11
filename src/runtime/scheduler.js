const queue = [] // 待执行的任务队列
let isFlushing = false;    // 是否正在刷新队列
const resolvedPromise = Promise.resolve();// 创建微任务
let currentFlushPromise = null; // 是否正在刷新队列（防重）
export function queueJob(job) {
  // 关键：只有当队列为空或任务不在队列中时才添加
  if (!queue.length || !queue.includes(job)) {
    queue.push(job)
    queueFlush()
  }
}

function queueFlush() {
  if (!isFlushing) {
    isFlushing = true
    currentFlushPromise = resolvedPromise.then(flushJobs)
  }
}

function flushJobs() {
  try {
    for (let i = 0; i < queue.length; i++) {
      const job = queue[i]
      job()
    }
  } finally {
    isFlushing = false
    queue.length = 0
    currentFlushPromise = null
  }
}

export function nextTick(fn) {
  // 返回Promise，支持await nextTick()等待更新完成
  const p = currentFlushPromise || resolvedPromise
  return fn ? p.then(fn) : p
}