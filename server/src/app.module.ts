import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { CommonModule } from './common/common.module'
import { JwtAuthGuard } from './common/jwt.guard'
import { RolesGuard } from './common/roles.guard'
import { AuthModule } from './auth/auth.module'
import { BranchesModule } from './branches/branches.module'
import { MembersModule } from './members/members.module'
import { TrainersModule } from './trainers/trainers.module'
import { ClassesModule } from './classes/classes.module'
import { PaymentsModule } from './payments/payments.module'
import { AttendanceModule } from './attendance/attendance.module'
import { WorkoutsModule } from './workouts/workouts.module'
import { NutritionModule } from './nutrition/nutrition.module'
import { ProgressModule } from './progress/progress.module'
import { AiModule } from './ai/ai.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CommonModule,
    AuthModule,
    BranchesModule,
    MembersModule,
    TrainersModule,
    ClassesModule,
    PaymentsModule,
    AttendanceModule,
    WorkoutsModule,
    NutritionModule,
    ProgressModule,
    AiModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
