export const RABBITMQ_CONFIG = {
  urls: [process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672'],
  queue: 'logique_queue',
  queueOptions: {
    durable: false,
  },
};

console.log(RABBITMQ_CONFIG)

export const RABBITMQ_SERVICE_NAME = 'RABBITMQ_SERVICE';