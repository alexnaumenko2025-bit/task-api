import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Serves /docs and /docs-json, outside the versioned API. */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Task API')
    .setDescription('Personal tasks, each visible to its owner only.')
    .setVersion('0.1.0')
    .addBearerAuth()
    .addTag('tasks', 'Your own tasks')
    .addTag('health', 'Readiness of the service')
    .build();

  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, config),
    { jsonDocumentUrl: 'docs-json', raw: ['json'] },
  );
}
