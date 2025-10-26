import * as dotenv from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger, ValidationPipe } from '@nestjs/common';
import { RABBITMQ_CONFIG } from './shared/config/rabbitmq.config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

dotenv.config();

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  
  // Enable CORS for
  app.enableCors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, 
    forbidNonWhitelisted: true,
    transform: true,
    disableErrorMessages: process.env.NODE_ENV === 'production',
  }));

  // Swagger initial
  const config = new DocumentBuilder()
    .setTitle(process.env.API_TITLE || 'Microservices Order System API')
    .setDescription(process.env.API_DESCRIPTION || 'API documentation for the microservices-based order management system')
    .setVersion(process.env.API_VERSION || '1.0')
    .addTag('orders', 'Order management endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  const swaggerPath = process.env.SWAGGER_PATH || 'api';
  SwaggerModule.setup(swaggerPath, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
    customSiteTitle: process.env.API_TITLE || 'API Documentation',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  // Setup RabbitMQ
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: RABBITMQ_CONFIG,
  });

  // Start microservice
  await app.startAllMicroservices();
  logger.log('Microservices started successfully');

  // Start HTTP server
  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`🚀 Application is running on port: ${port}`);
  logger.log(`📖 API Documentation available at: http://localhost:${port}/${swaggerPath}`);
}
bootstrap();
