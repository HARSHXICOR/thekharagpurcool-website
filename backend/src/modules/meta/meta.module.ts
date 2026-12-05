import { Module } from '@nestjs/common';
import { MetaService } from './meta.service';
import { MetaController } from './meta.controller';
import { EncryptionService } from './encryption.service';
import { FacebookPageService } from './facebook-page.service';

@Module({
  controllers: [MetaController],
  providers: [MetaService, EncryptionService, FacebookPageService],
  exports: [MetaService, EncryptionService],
})
export class MetaModule {}
