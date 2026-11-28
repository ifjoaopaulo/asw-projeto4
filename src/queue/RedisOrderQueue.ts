import { inject, injectable } from "inversify";
import { IOrderQueue } from "./IOrderQueue";
import { Order } from "../domain/Order";
import { TYPES } from "../container/types";
import { RedisClientType } from "redis";
import { QUEUE_KEY } from "./queueKey";

@injectable()
export class RedisOrderQueue implements IOrderQueue {
  constructor(
    @inject(TYPES.Redis) private readonly redis: RedisClientType,
  ) { };

  async publish(order: Order): Promise<void> {
    if (!this.redis.isOpen) {
      await this.redis.connect();
    }

    const mensagem = JSON.stringify(order);

    await this.redis.lPush(QUEUE_KEY, mensagem);
  };
}
