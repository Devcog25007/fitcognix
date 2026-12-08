import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const branches = [
    { code: 'HBL', name: 'Vidyanagar', city: 'Hubballi', address: '2nd floor, Vidyanagar Main Rd, Hubballi 580021', gstin: '29AAJFF4821K1ZP' },
    { code: 'HBG', name: 'Gokul Road', city: 'Hubballi', address: 'Gokul Rd, near Akshay Park, Hubballi 580030', gstin: '29AAJFF4821K1ZP' },
    { code: 'DWD', name: 'Saptapur', city: 'Dharwad', address: 'Saptapur Main Rd, Dharwad 580001', gstin: '29AAJFF4821K1ZP' },
  ]
  for (const b of branches) await prisma.branch.upsert({ where: { code: b.code }, create: b, update: b })

  const plans = [
    { code: 'M1', name: 'Monthly', kind: 'MEMBERSHIP' as const, months: 1, pricePaise: 179900, freezeDays: 0 },
    { code: 'M3', name: 'Quarterly', kind: 'MEMBERSHIP' as const, months: 3, pricePaise: 449900, freezeDays: 7 },
    { code: 'M6', name: 'Half-yearly', kind: 'MEMBERSHIP' as const, months: 6, pricePaise: 799900, freezeDays: 15 },
    { code: 'M12', name: 'Annual', kind: 'MEMBERSHIP' as const, months: 12, pricePaise: 1399900, freezeDays: 30 },
    { code: 'PT12', name: 'PT · 12 sessions', kind: 'PT' as const, months: 1, sessions: 12, pricePaise: 720000 },
    { code: 'PT24', name: 'PT · 24 sessions', kind: 'PT' as const, months: 2, sessions: 24, pricePaise: 1299900 },
  ]
  for (const p of plans) {
    const existing = await prisma.plan.findFirst({ where: { branchId: null, code: p.code } })
    if (existing) await prisma.plan.update({ where: { id: existing.id }, data: p })
    else await prisma.plan.create({ data: p })
  }

  const hbl = await prisma.branch.findUniqueOrThrow({ where: { code: 'HBL' } })
  await prisma.user.upsert({
    where: { phone: '+919845000001' },
    create: { phone: '+919845000001', name: 'Studio Owner', role: 'OWNER', branchId: hbl.id },
    update: {},
  })
  const kiran = await prisma.user.upsert({
    where: { phone: '+919845000002' },
    create: { phone: '+919845000002', name: 'Kiran Angadi', role: 'TRAINER', branchId: hbl.id },
    update: {},
  })
  await prisma.trainerProfile.upsert({
    where: { userId: kiran.id },
    create: { userId: kiran.id, branchId: hbl.id, speciality: 'Strength & PT', years: 9, rating: 4.9 },
    update: {},
  })
  console.log('Seeded branches, plans, owner and one trainer')
}

main().finally(() => prisma.$disconnect())
