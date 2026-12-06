import { Module } from '@nestjs/common';
import { MetaService } from './meta.service';
import { DataDeletionService } from './data-deletion.service';
import { MetaController } from './meta.controller';
import { EncryptionService } from './encryption.service';
import { FacebookPageService } from './facebook-page.service';

@Module({
  controllers: [MetaController],
  providers: [DataDeletionService, MetaService, EncryptionService, FacebookPageService],
  exports: [MetaService, EncryptionService],
})
export class MetaModule {}
