import type { Behavior } from "@loom/shared";
import browserBehaviorTracker from "./browser-behavior";
import { filter, map } from "rxjs";
import uuid from "@/lib/uuid";
import { tabBehaviorObservable } from "./tab-behavior-observable";

const MAX_SIZE = 200;

/**
 * 单例模式的行为历史记录器
 * 按事件顺序记录最大 N 条 behavior
 */
class BehaviorHistory {
  private static instance: BehaviorHistory | null = null;
  private behaviors: Behavior[] = [];
  private maxSize: number;

  /**
   * 私有构造函数，防止外部实例化
   * @param maxSize 最大记录数量，默认 200
   */
  private constructor(maxSize: number = MAX_SIZE) {
    this.maxSize = maxSize;

    tabBehaviorObservable
      .pipe(filter((behavior) => behavior.data.type !== "text-event"))
      .subscribe((message) => {
        this.add(message.data);
      });

    browserBehaviorTracker.tabEvent$
      .pipe(
        filter((event) => event.operation !== "created"),
        map(
          (event) =>
            ({
              id: uuid(),
              type: "tab-event",
              data: event,
            }) as Behavior<"tab-event">,
        ),
      )
      .subscribe((event) => {
        this.add(event);
      });
  }

  /**
   * 获取单例实例
   * @param maxSize 最大记录数量（仅在首次调用时生效）
   * @returns BehaviorHistory 实例
   */
  static getInstance(maxSize?: number): BehaviorHistory {
    if (!BehaviorHistory.instance) {
      BehaviorHistory.instance = new BehaviorHistory(maxSize);
    }
    return BehaviorHistory.instance;
  }

  /**
   * 添加一条新的 behavior 记录
   * 如果达到最大数量，自动移除最旧的记录
   * @param behavior 要添加的 behavior
   */
  add(behavior: Behavior): void {
    this.behaviors.push(behavior);

    // 如果超过最大数量，移除最旧的记录
    if (this.behaviors.length > this.maxSize) {
      this.behaviors.shift();
    }
  }

  /**
   * 从前往后取出 x 条记录（从最旧到最新）
   * @param count 要获取的记录数量
   * @returns Behavior 数组
   */
  getFirst(count: number): Behavior[] {
    if (count <= 0) {
      return [];
    }
    return this.behaviors.slice(0, Math.min(count, this.behaviors.length));
  }

  /**
   * 从后往前取出 x 条记录（从最新到最旧）
   * @param count 要获取的记录数量
   * @returns Behavior 数组
   */
  getLast(count: number): Behavior[] {
    if (count <= 0) {
      return [];
    }
    return this.behaviors.slice(-Math.min(count, this.behaviors.length));
  }

  /**
   * 获取所有记录
   * @returns 所有 Behavior 记录的副本
   */
  getAll(): Behavior[] {
    return [...this.behaviors];
  }

  /**
   * 获取当前记录数量
   * @returns 记录数量
   */
  getCount(): number {
    return this.behaviors.length;
  }

  /**
   * 清空所有记录
   */
  clear(): void {
    this.behaviors = [];
  }

  /**
   * 获取最大记录数量
   * @returns 最大记录数量
   */
  getMaxSize(): number {
    return this.maxSize;
  }
}

const behaviorHistory = BehaviorHistory.getInstance();

export default behaviorHistory;
