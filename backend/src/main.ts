import * as dns from 'dns';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';
import { assertSafeEnvironment } from './config/environment-guard';

// Khắc phục lỗi querySrv ECONNREFUSED của Node.js (c-ares) trên Windows/ISP khi phân giải mongodb+srv://
if (process.env.MONGODB_DNS_SERVERS || process.env.NODE_ENV !== 'production') {
  const dnsServers = (process.env.MONGODB_DNS_SERVERS || '8.8.8.8,1.1.1.1')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (dnsServers.length > 0) {
    dns.setServers(dnsServers);
  }
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  // Chốt chặn: không cho Development/Staging kết nối nhầm Database Production (và ngược lại)
  assertSafeEnvironment();
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  // Increase payload size limits for JSON and URL-encoded bodies and preserve rawBody for HMAC verification
  app.use(
    json({
      limit: '50mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    }),
  );
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  // Trust proxy for accurate client IP detection behind Cloudflare/Nginx
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);

  // Cookie parser
  app.use(cookieParser());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Set global prefix 'api' for all endpoints except root health check
  app.setGlobalPrefix('api', { exclude: ['/'] });

  // CORS configuration
  const allowedOrigins = (
    process.env.CORS_ORIGINS ||
    'https://www.leorankgg.vn,https://leorankgg.vn,https://www.leorank.site,https://leorank.site,http://localhost:3000,http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const isLocalExpoOrWebOrigin = (origin: string) =>
    /^https?:\/\/(localhost|127\.0\.0\.1)(:(3000|8081|19000|19006))?$/i.test(origin);

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        origin.endsWith('.leorankgg.vn') ||
        origin.endsWith('.leorank.site') ||
        isLocalExpoOrWebOrigin(origin) ||
        process.env.NODE_ENV !== 'production'
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`), false);
    },
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Accept,Authorization,X-Requested-With,Cache-Control,Pragma,Expires',
  });

  // Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('LeoRank API (CayThueLOL)')
    .setDescription('NestJS Backend API for LeoRank Game Boosting Platform')
    .setVersion('1.0')
    .addTag('Riot Games', 'Tra cứu Rank người chơi & Lịch sử trận đấu trực tiếp từ Riot Games API')
    .addTag('Orders', 'Quản lý đơn hàng & chi tiết đơn cày thuê')
    .addTag('Boosters', 'Booster & Sàn việc làm')
    .addTag('Authentication', 'Xác thực & phân quyền người dùng')
    .addTag('Public & Utilities', 'Cấu hình công khai & Tiện ích')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  const swaggerCustomOptions = {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      filter: true, // Thêm thanh tìm kiếm filter trên Swagger UI
    },
  };
  SwaggerModule.setup('docs', app, document, swaggerCustomOptions);
  SwaggerModule.setup('api/docs', app, document, swaggerCustomOptions);

  const port = process.env.PORT || 4000;
  await app.listen(port);
  logger.log(`🚀 LeoRank Backend is running on: http://localhost:${port}`);
  logger.log(`📚 Swagger API Docs available at: http://localhost:${port}/docs`);
}

bootstrap();

