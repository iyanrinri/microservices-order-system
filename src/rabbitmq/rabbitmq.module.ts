import { Module, Global } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RABBITMQ_CONFIG, RABBITMQ_SERVICE_NAME } from '../shared/config/rabbitmq.config';

@Global()
@Module({
  imports: [
    ClientsModule.register([
      {
        name: RABBITMQ_SERVICE_NAME,
        transport: Transport.RMQ,
        options: RABBITMQ_CONFIG,
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class RabbitMQModule {}