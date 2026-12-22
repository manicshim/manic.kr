import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { AppController } from './app.controller';
import { PortfolioQaController } from './portfolio-qa.controller';
import { PortfolioVectors } from './portfolio-vectors';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      exclude: ['/health'],
    }),
  ],
  controllers: [AppController, PortfolioQaController],
  providers: [PortfolioVectors],
})
export class AppModule {}
