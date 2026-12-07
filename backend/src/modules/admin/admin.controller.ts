import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { UserAdminService } from './user-admin.service';
import { ListUsersQueryDto, UpdateUserRoleDto, UpdateUserStatusDto } from './dto/user-admin.dto';
import type { Actor } from './user-roles';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly userAdmin: UserAdminService,
  ) {}

  @Get('dashboard/summary')
  @Roles('super_admin', 'admin', 'account_manager')
  async getDashboardSummary() {
    return this.adminService.getDashboardSummary();
  }

  @Get('audit-logs')
  @Roles('super_admin', 'admin')
  async getAuditLogs(
    @Query('actorUserId') actorUserId?: string,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getAuditLogs({ actorUserId, entityType, entityId, page, limit });
  }

  @Post('users/invite')
  @Roles('super_admin', 'admin')
  @HttpCode(HttpStatus.OK)
  async inviteUser(
    @Body('email') email: string,
    @Body('fullName') fullName: string,
    @Body('organizationId') organizationId: string,
    @Body('role') role: string,
  ) {
    return this.adminService.inviteUser({ email, fullName, organizationId, role });
  }

  /** Team & users: everyone with an account, with what the caller may change. */
  @Get('users')
  @Roles('super_admin', 'admin')
  async listUsers(@GetUser() actor: Actor, @Query() query: ListUsersQueryDto) {
    return this.userAdmin.listUsers(actor, query);
  }

  @Patch('users/:id/role')
  @Roles('super_admin', 'admin')
  async updateUserRole(
    @GetUser() actor: Actor,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserRoleDto,
    @Req() req: Request,
  ) {
    return this.userAdmin.changeRole(actor, id, dto.role, requestMeta(req));
  }

  @Patch('users/:id/status')
  @Roles('super_admin', 'admin')
  async updateUserStatus(
    @GetUser() actor: Actor,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @Req() req: Request,
  ) {
    return this.userAdmin.changeStatus(actor, id, dto.status, requestMeta(req));
  }

  @Get('users/clients')
  @Roles('super_admin', 'admin', 'account_manager')
  async getClientUsers() {
    return this.adminService.listClientUsers();
  }
}

function requestMeta(req: Request) {
  const userAgent = req.headers['user-agent'];
  return { ip: req.ip || req.socket?.remoteAddress, userAgent: typeof userAgent === 'string' ? userAgent : undefined };
}
