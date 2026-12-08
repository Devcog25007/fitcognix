import { Body, Controller, Get, Module, Post } from '@nestjs/common'
import { IsOptional, IsString } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { Roles } from '../common/auth.decorators'

class CreateBranchDto {
  @IsString() code: string
  @IsString() name: string
  @IsString() city: string
  @IsString() address: string
  @IsOptional() @IsString() gstin?: string
}

@Controller('branches')
export class BranchesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.branch.findMany({ orderBy: { name: 'asc' } })
  }

  @Roles('OWNER') @Post()
  create(@Body() dto: CreateBranchDto) {
    return this.prisma.branch.create({ data: dto })
  }
}

@Module({ controllers: [BranchesController] })
export class BranchesModule {}
