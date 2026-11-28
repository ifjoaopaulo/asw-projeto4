import 'reflect-metadata';
import 'dotenv/config';
import { container } from './container/container';
import { TYPES } from './container/types';
import { NotificationService } from './services/NotificationService';
import { RedisClientType } from 'redis';
import { QUEUE_KEY } from './queue/queueKey';
import logger from './lib/logger';
import { Order } from './domain/Order';

const notification = container.get(NotificationService);
const redis: RedisClientType = container.get(TYPES.Redis);

async function main(): Promise<void> {
  if (!redis.isOpen) {
    await redis.connect();
  }

  while (true) {
    const mensagem = await redis.brPop(QUEUE_KEY, 0);

    if (mensagem === null) {
      continue;
    }

    try {
      const object: Order = JSON.parse(mensagem.element);
      const url = await notification.orderConfirmed(object);
      logger.info(`E-mail referente ao pedido de id ${object.id}: ${url}`);
    } catch (error) {
      if (error instanceof Error) {
        logger.error(error.message);
      }
    }
  }
}

main().catch();
