import "dotenv/config"
import bcrypt from "bcryptjs"
import { Pool } from "pg"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@prisma/client"
import { DEFAULT_DIGITAL_SKUS } from "../src/lib/pricing/skuPricing"
import { ALL_GRANULAR_MODULE_IDS } from "../src/lib/modules-catalog"

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })

async function main() {
  console.log("Seeding BubblesO2 Digital AIO...")

  const existingUserCount = await prisma.user.count()
  let admin = await prisma.user.findUnique({
    where: { email: "admin@bubbleso2digital.com" },
  })

  if (existingUserCount === 0) {
    const adminPass = await bcrypt.hash("Admin@123", 10)
    const staffPass = await bcrypt.hash("Sales@123", 10)

    admin = await prisma.user.create({
      data: {
        name: "Digital Admin",
        email: "admin@bubbleso2digital.com",
        password: adminPass,
        role: "SUPERADMIN",
        department: "Management",
        modules: ALL_GRANULAR_MODULE_IDS,
      },
    })

    await prisma.user.create({
      data: {
        name: "Aina (Digital BD)",
        email: "sales@bubbleso2digital.com",
        password: staffPass,
        role: "STAFF",
        department: "Digital Sales & Client Success",
        modules: [
          "DASHBOARD_VIEW",
          "DASHBOARD_FOLLOWUPS",
          "PROJECTS_CATALOG",
          "PROJECTS_TIMELINE",
          "SALES_OVERVIEW",
          "SALES_CUSTOMERS",
          "SALES_SKU_PRICING",
          "SALES_CUSTOMERS_MANAGE",
          "SALES_INTAKE",
          "SALES_ORDERS",
          "SALES_ORDERS_CREATE",
          "SALES_COLLECTIONS",
        ],
      },
    })
  } else {
    console.log(`Skipping demo user seeding (${existingUserCount} user(s) already exist).`)
  }

  // Seed Default Master Digital SKUs
  for (const sku of DEFAULT_DIGITAL_SKUS) {
    await prisma.skuMasterPrice.upsert({
      where: { sku: sku.sku },
      create: {
        sku: sku.sku,
        name: sku.name,
        pillar: sku.pillar,
        category: sku.category,
        description: sku.description,
        defaultPrice: sku.defaultPrice,
        uom: sku.uom,
        currency: "MYR",
        isActive: true,
      },
      update: {},
    })
  }

  const existingCustomerCount = await prisma.customer.count()
  if (existingCustomerCount > 0) {
    console.log(
      `Skipping sample customer/order/project seeding (${existingCustomerCount} customer(s) already exist).`
    )
    console.log("Seed completed successfully.")
    return
  }

  const creatorId =
    admin?.id ||
    (await prisma.user.findFirst({ select: { id: true } }))?.id

  if (!creatorId) {
    console.log("No user available for sample order/project ownership; skipping sample records.")
    return
  }

  // Seed Sample Customers across the 4 pillars
  const sampleCustomers = [
    {
      customerCode: "CUST-0001",
      legalName: "Metro Lifestyle Retail Sdn Bhd",
      primaryPillar: "LED" as const,
      pic: "Farah Nadia",
      phonePrimary: "012-8812233",
      email: "farah@metrolifestyle.my",
      industry: "Retail Mall",
      creditTermsRaw: "30 DAYS",
      creditTermDays: 30,
      healthStatus: "HEALTHY" as const,
      nextFollowUpAt: new Date(Date.now() + 2 * 86400_000),
      followUpNotes: "Confirming Q1 Bukit Bintang LED airtime slot renewal",
    },
    {
      customerCode: "CUST-0002",
      legalName: "Kopi Craft Roasters Sdn Bhd",
      primaryPillar: "CONTENT_CREATION" as const,
      pic: "Daniel Lim",
      phonePrimary: "017-4490011",
      email: "daniel@kopicraft.my",
      industry: "F&B",
      creditTermsRaw: "14 DAYS",
      creditTermDays: 14,
      healthStatus: "AT_RISK" as const,
      nextFollowUpAt: new Date(Date.now() + 86400_000),
      followUpNotes: "Awaiting feedback on 4-reel TikTok shoot storyboard",
    },
    {
      customerCode: "CUST-0003",
      legalName: "Seri Hartamas Properties Bhd",
      primaryPillar: "ADVERTISEMENT" as const,
      pic: "Hafiz Rahman",
      phonePrimary: "019-3302211",
      email: "hafiz@serihartamas.com.my",
      industry: "Property Development",
      creditTermsRaw: "30 DAYS",
      creditTermDays: 30,
      healthStatus: "CRITICAL" as const,
      nextFollowUpAt: new Date(Date.now() - 86400_000),
      followUpNotes: "Overdue campaign balance — urgent AR + Q2 media plan call",
    },
    {
      customerCode: "CUST-0004",
      legalName: "Nusa MedTech Solutions Sdn Bhd",
      primaryPillar: "SYSTEM_AIO" as const,
      pic: "Siti Aminah",
      phonePrimary: "013-9901122",
      email: "siti@nusamedtech.my",
      industry: "Healthcare",
      creditTermsRaw: "30 DAYS",
      creditTermDays: 30,
      healthStatus: "HEALTHY" as const,
      nextFollowUpAt: new Date(Date.now() + 10 * 86400_000),
      followUpNotes: "System AIO Phase 2 module scoping scheduled",
    },
  ]

  const customerMap: Record<string, string> = {}
  for (const c of sampleCustomers) {
    const upserted = await prisma.customer.upsert({
      where: { customerCode: c.customerCode },
      create: c,
      update: {},
    })
    customerMap[c.customerCode] = upserted.id
  }

  // Seed Realistic Malaysian Addresses (idempotent upsert per customer)
  const sampleAddresses = [
    {
      customerCode: "CUST-0001",
      attentionTo: "Farah Nadia",
      phone: "012-8812233",
      addressLine1: "Lot 3.08, Pavilion Kuala Lumpur",
      addressLine2: "168 Jalan Bukit Bintang",
      city: "Kuala Lumpur",
      state: "W.P. Kuala Lumpur",
      postcode: "55100",
      fullAddress: "Lot 3.08, Pavilion Kuala Lumpur, 168 Jalan Bukit Bintang, 55100 Kuala Lumpur",
      latitude: 3.149,
      longitude: 101.7133,
    },
    {
      customerCode: "CUST-0002",
      attentionTo: "Daniel Lim",
      phone: "017-4490011",
      addressLine1: "No. 28, Jalan SS 15/4D",
      addressLine2: "SS 15",
      city: "Subang Jaya",
      state: "Selangor",
      postcode: "47500",
      fullAddress: "No. 28, Jalan SS 15/4D, Subang Jaya, 47500 Selangor",
      latitude: 3.0761,
      longitude: 101.5882,
    },
    {
      customerCode: "CUST-0003",
      attentionTo: "Hafiz Rahman",
      phone: "019-3302211",
      addressLine1: "Level 12, Plaza Damas 3",
      addressLine2: "Jalan Sri Hartamas 1",
      city: "Kuala Lumpur",
      state: "W.P. Kuala Lumpur",
      postcode: "50480",
      fullAddress: "Level 12, Plaza Damas 3, Jalan Sri Hartamas 1, 50480 Kuala Lumpur",
      latitude: 3.1628,
      longitude: 101.6562,
    },
    {
      customerCode: "CUST-0004",
      attentionTo: "Siti Aminah",
      phone: "013-9901122",
      addressLine1: "Suite 8-02, Medini 9",
      addressLine2: "Persiaran Medini Sentral 1",
      city: "Iskandar Puteri",
      state: "Johor",
      postcode: "79250",
      fullAddress: "Suite 8-02, Medini 9, Persiaran Medini Sentral 1, 79250 Iskandar Puteri, Johor",
      latitude: 1.4226,
      longitude: 103.6352,
    },
  ]

  for (const addr of sampleAddresses) {
    const customerId = customerMap[addr.customerCode]
    if (!customerId) continue
    await prisma.customerAddress.upsert({
      where: {
        customerId_label: { customerId, label: "Primary Address" },
      },
      create: {
        customerId,
        label: "Primary Address",
        addressType: "BILLING",
        attentionTo: addr.attentionTo,
        phone: addr.phone,
        addressLine1: addr.addressLine1,
        addressLine2: addr.addressLine2,
        city: addr.city,
        state: addr.state,
        postcode: addr.postcode,
        country: "MALAYSIA",
        fullAddress: addr.fullAddress,
        latitude: addr.latitude,
        longitude: addr.longitude,
        geocodedAt: new Date(),
        geocodeSource: "SEED",
        isDefaultBilling: true,
        isDefaultDelivery: true,
      },
      update: {
        latitude: addr.latitude,
        longitude: addr.longitude,
        fullAddress: addr.fullAddress,
        city: addr.city,
        state: addr.state,
        postcode: addr.postcode,
        geocodedAt: new Date(),
        geocodeSource: "SEED",
      },
    })
  }

  // Seed Sample Follow-Up Logs (only if none exist yet)
  const existingFollowUps = await prisma.customerFollowUp.count()
  if (existingFollowUps === 0) {
    await prisma.customerFollowUp.createMany({
      data: [
        {
          customerId: customerMap["CUST-0001"],
          pillar: "LED",
          channel: "WHATSAPP",
          summary: "Confirmed Q1 Bukit Bintang LED airtime slot renewal and received full payment confirmation.",
          outcome: "Renewal proposal accepted; scheduling creative rotation",
          status: "DONE",
          nextFollowUpAt: new Date(Date.now() + 2 * 86400_000),
          loggedById: creatorId,
          createdAt: new Date(Date.now() - 3 * 86400_000),
        },
        {
          customerId: customerMap["CUST-0003"],
          pillar: "ADVERTISEMENT",
          channel: "CALL",
          summary: "Followed up on overdue RM 9,500 campaign balance for SO-202611-0002; client finance requested statement resend.",
          outcome: "Resent SOA; escalate if unpaid within 48 hours",
          status: "DONE",
          nextFollowUpAt: new Date(Date.now() - 86400_000),
          loggedById: creatorId,
          createdAt: new Date(Date.now() - 5 * 86400_000),
        },
      ],
    })
    await prisma.customer.update({
      where: { id: customerMap["CUST-0001"] },
      data: { lastFollowUpAt: new Date(Date.now() - 3 * 86400_000), lastOrderAt: new Date() },
    })
    await prisma.customer.update({
      where: { id: customerMap["CUST-0003"] },
      data: {
        lastFollowUpAt: new Date(Date.now() - 5 * 86400_000),
        lastOrderAt: new Date(Date.now() - 40 * 86400_000),
      },
    })
  }

  // Custom SKU Pricing Overrides
  await prisma.customerSkuPrice.upsert({
    where: {
      customerId_sku: { customerId: customerMap["CUST-0001"], sku: "LED-AD-SLOT-MTH" },
    },
    create: {
      customerId: customerMap["CUST-0001"],
      sku: "LED-AD-SLOT-MTH",
      unitPrice: 4200,
      uom: "MONTH",
      notes: "Volume contract rate (3 months)",
    },
    update: {},
  })

  // Seed Sample Sales Orders
  const existingOrders = await prisma.salesOrder.count()
  if (existingOrders === 0) {
    const so1 = await prisma.salesOrder.create({
      data: {
        internalSoNo: "SO-202611-0001",
        customerId: customerMap["CUST-0001"],
        pillar: "LED",
        status: "CONFIRMED",
        poNumber: "MLR-PO-901",
        orderDate: new Date(),
        dueDate: new Date(Date.now() + 25 * 86400_000),
        subtotal: 12600,
        grandTotal: 12600,
        paidAmount: 12600,
        paymentStatus: "PAID",
        createdById: creatorId,
        items: {
          create: [
            {
              sku: "LED-AD-SLOT-MTH",
              descriptionSnapshot: "DOOH LED Billboard Slot (Monthly) - Contract Rate",
              uom: "MONTH",
              qtyOrdered: 3,
              unitPrice: 4200,
              lineTotal: 12600,
            },
          ],
        },
        payments: {
          create: [
            {
              amount: 12600,
              method: "BANK_TRANSFER",
              referenceNo: "MBB-882910",
              recordedById: creatorId,
            },
          ],
        },
      },
    })

    await prisma.salesOrder.create({
      data: {
        internalSoNo: "SO-202611-0002",
        customerId: customerMap["CUST-0003"],
        pillar: "ADVERTISEMENT",
        status: "CONFIRMED",
        poNumber: "SHP-2026-44",
        orderDate: new Date(Date.now() - 40 * 86400_000),
        dueDate: new Date(Date.now() - 10 * 86400_000),
        subtotal: 14500,
        grandTotal: 14500,
        paidAmount: 5000,
        paymentStatus: "OVERDUE",
        createdById: creatorId,
        items: {
          create: [
            {
              sku: "ADS-OOH-CAMP",
              descriptionSnapshot: "Multi-Site DOOH Campaign Blast",
              uom: "CAMPAIGN",
              qtyOrdered: 1,
              unitPrice: 12000,
              lineTotal: 12000,
            },
            {
              sku: "ADS-META-MGT",
              descriptionSnapshot: "Meta & TikTok Ads Management",
              uom: "MONTH",
              qtyOrdered: 1,
              unitPrice: 2500,
              lineTotal: 2500,
            },
          ],
        },
        payments: {
          create: [
            {
              amount: 5000,
              method: "BANK_TRANSFER",
              referenceNo: "CIMB-10293",
              remarks: "35% Deposit",
              recordedById: creatorId,
            },
          ],
        },
      },
    })

    // Seed Sample Digital Projects across all 4 pillars
    await prisma.digitalProject.create({
      data: {
        projectCode: "BO2D-2026-001",
        pillar: "LED",
        title: "Metro Lifestyle Q1 DOOH LED Campaign",
        description: "3-month prime LED billboard loop deployment + motion cut adaptation.",
        siteOrPlatform: "Pavilion KL & Bukit Bintang LED",
        projectManager: "Aina",
        clientName: "Metro Lifestyle Retail Sdn Bhd",
        customerId: customerMap["CUST-0001"],
        salesOrderId: so1.id,
        status: "IN_PROGRESS",
        totalBqAmount: 12600,
        createdById: creatorId,
        bqItems: {
          create: [
            {
              category: "DOOH AIRTIME & SCREEN SLOT",
              description: "Prime LED Billboard Airtime (3 Months)",
              quantity: 3,
              unit: "MONTH",
              unitRate: 4200,
              amount: 12600,
              orderIndex: 0,
            },
          ],
        },
        tasks: {
          create: [
            {
              taskName: "Collect final 16:9 high-res brand video",
              assignedTo: "Creative Ops",
              plannedWeek: 1,
              currentWeek: 1,
              status: "COMPLETED",
              progressPercent: 100,
            },
            {
              taskName: "LED controller scheduling & brightness calibration",
              assignedTo: "LED Tech",
              plannedWeek: 2,
              currentWeek: 2,
              status: "IN_PROGRESS",
              progressPercent: 50,
            },
          ],
        },
      },
    })

    await prisma.digitalProject.create({
      data: {
        projectCode: "BO2D-2026-002",
        pillar: "SYSTEM_AIO",
        title: "Nusa MedTech AIO Operations Portal",
        description: "Deploy custom sales, inventory, and client follow-up System AIO.",
        siteOrPlatform: "Cloud Web App (Next.js + PostgreSQL)",
        projectManager: "Digital Admin",
        clientName: "Nusa MedTech Solutions Sdn Bhd",
        customerId: customerMap["CUST-0004"],
        status: "PENDING_APPROVAL",
        submittedForApprovalAt: new Date(),
        totalBqAmount: 21500,
        createdById: creatorId,
        bqItems: {
          create: [
            {
              category: "SYSTEM DEVELOPMENT & API",
              description: "System AIO Core Deployment",
              quantity: 1,
              unit: "SYSTEM",
              unitRate: 15000,
              amount: 15000,
              orderIndex: 0,
            },
            {
              category: "SYSTEM DEVELOPMENT & API",
              description: "Custom Clinic Order Module",
              quantity: 1,
              unit: "MODULE",
              unitRate: 6500,
              amount: 6500,
              orderIndex: 1,
            },
          ],
        },
      },
    })
  }

  console.log("Seed completed successfully.")
}

main()
  .catch((e) => {
    console.error("Seed error:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    await pool.end()
  })
