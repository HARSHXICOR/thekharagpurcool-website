import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { UserAdminService } from './user-admin.service';

@Module({
  controllers: [AdminController],
  providers: [AdminService, UserAdminService],
  exports: [AdminService],
})
export class AdminModule {}
