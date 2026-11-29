/**
 * 建 TypeScript 7 的同步 API（api.ts 提取组件 API、pages.ts 解析文档页共用）。
 *
 * Windows 上它起一个 tsgo 子进程、等子进程建好命名管道再连，只等 5 秒（500 次 × 10ms）。机器忙的时候
 * （同时在编译、跑测试）子进程起得慢，会报 “timed out connecting to named pipe”，整个文档站跟着 500。
 * 这种超时重试几次；别的错误照常抛出。
 */
import { API } from 'typescript/sync';

/** 连不上管道时最多试几次 */
const ATTEMPTS = 3;

/** 新建同步 API；子进程起得慢、管道超时时重试 */
export function createApi(): API {
  for (let attempt = 1; ; attempt++) {
    try {
      return new API();
    } catch (error) {
      const timedOut =
        error instanceof Error && error.message.includes('timed out connecting to named pipe');
      if (!timedOut || attempt >= ATTEMPTS) throw error;
    }
  }
}
