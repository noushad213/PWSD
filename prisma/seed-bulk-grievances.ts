// =============================================================
// Bulk Grievance Generator for PWSD (MySQL version)
// Strategy:
//   1. Create ~500 additional citizen users
//   2. Generate 10-12 detailed, realistic grievances per department
//   3. Bulk-insert remaining ~49,000 via Prisma createMany in batches
//   4. Total: ~50,000 grievances — realistic large-scale simulation
// =============================================================

import { PrismaClient } from '@prisma/client';

const db = new PrismaClient({ log: [] });
const BATCH_SIZE = 2000;
const TOTAL_GRIEVANCES = 50000;

// --- Data pools for realistic grievances ---

const NAMES = [
  'Rajesh Sharma','Anita Patel','Suresh Kumar','Lakshmi Singh','Mohan Gupta',
  'Sunita Verma','Ramesh Reddy','Geeta Joshi','Ashok Nair','Priya Iyer',
  'Sunil Pillai','Kavitha Rao','Vijay Das','Meena Mishra','Arjun Agarwal',
  'Nisha Mehta','Kiran Chauhan','Pooja Yadav','Sanjay Pandey','Rekha Tripathi',
  'Arun Dubey','Sarita Shukla','Manoj Gupta','Veena Saxena','Ganesh Tiwari',
  'Shanti Rastogi','Prakash Kulkarni','Kamala Deshmukh','Dinesh Jadhav','Asha Patil',
  'Mahesh Naik','Savitri Kamble','Rajendra More','Usha Shinde','Naresh Pawar',
  'Harish Bhosle','Madhuri Chavan','Pradeep Joshi','Anjali Krishnan','Vinod Raman',
  'Suman Subramanian','Ashwani Venkatesh','Neeta Balasubramanian','Pankaj Natarajan',
  'Ritu Rajagopal','Subhash Sundaram','Kalpana Khan','Amarnath Pathan','Shobha Shaikh',
  'Jaipal Ansari','Mamta Hussain','Siddharth Ali','Prerna Beg','Tarak Malik',
  'Bharati Sharma','Narendra Patel','Lalita Kumar','Gopal Singh','Indira Gupta',
  'Varun Neha','Aditya Rashi','Ishaan Tanya','Kunal Richa','Sahil Ankita',
  'Deepak Monika','Manish Swati','Alok Kavita','Prabhat Shweta',
];

const SUBJECTS_BY_CATEGORY: Record<string, string[]> = {
  EDUCATION: [
    'Scholarship amount not received','Textbooks not distributed','Admission form not processed',
    'Exam results not declared on time','Fee waiver not applied','School infrastructure issues',
    'Teacher shortage in school','Free uniform not provided','Mid-day meal quality issues',
    'Online class access not working','Transfer certificate delayed','Library books not available',
    'Lab equipment missing','Bus facility not provided','Computer lab not functional',
  ],
  HEALTH: [
    'Insurance card not working at hospital','Claim reimbursement delayed','Medicine not available at PHC',
    'Doctor not available at health center','Ambulance service not responding','Diagnostic test delayed',
    'EMI number not linked to scheme','Cashless treatment denied','Referral letter not provided',
    'Follow-up appointment not scheduled','Blood bank shortage','Hospital cleanliness issues',
    'Staff behavior complaint','Waiting time too long','Mobile health unit not visiting village',
  ],
  AGRICULTURE: [
    'Seeds not received for current season','Subsidy not credited','Soil testing not done',
    'Fertilizer not available','Crop insurance claim rejected','Irrigation pump not working',
    'Cold storage facility not available','Market price below MSP','Loan waiver not processed',
    'Agricultural equipment not delivered','Pest attack compensation not given','Organic certification pending',
    'Kisan credit card not issued','Crop damage survey not done','Training program not conducted',
  ],
  HOUSING: [
    'House construction not started','Construction quality poor','Financial assistance not disbursed',
    'Allotment letter not received','Land title not clear','Building plan not approved',
    'Water connection not provided','Electricity connection pending','Drainage system not constructed',
    'Road to housing site not built','Toilet construction incomplete','Roof leaking in new house',
    'Contractor abandoned work','Material quality substandard','Completion certificate not issued',
  ],
  EMPLOYMENT: [
    'Training center too far from residence','Job placement not provided after training',
    'Stipend not received','Training quality poor','Skill assessment not conducted',
    'Startup loan not disbursed','Certificate not issued after training','Mentorship program not active',
    'Job portal not working','Registration form rejected','Self-employment subsidy pending',
    'Industrial training incomplete','Certification exam not scheduled','Micro-enterprise loan not processed',
    'Rozgar mela not organized in district',
  ],
  SOCIAL: [
    'Pension not credited for 3 months','Disability certificate not issued',
    'Widow pension application pending','Ration card not updated','BPL card application rejected',
    'Old age pension not received','Legal aid not provided','Anganwadi center not functional',
    'ICDS supplies not distributed','Child immunization delayed','Nutrition program not reaching target',
    'Self-help group loan not processed','Tribal welfare scheme benefit denied',
    'Minority scholarship not credited','NFSA benefits not received',
  ],
};

const STATUS_POOL = ['PENDING','IN_PROGRESS','RESOLVED','REJECTED'];
const PRIORITY_POOL = ['LOW','MEDIUM','HIGH','URGENT'];
const STATUS_WEIGHTS = [0.40, 0.25, 0.25, 0.10];
const PRIORITY_WEIGHTS = [0.20, 0.40, 0.25, 0.15];

function weightedPick(items: string[], weights: number[]): string {
  let r = Math.random();
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function randDate(from: Date, to: Date): Date {
  return new Date(from.getTime() + Math.random() * (to.getTime() - from.getTime()));
}

function generateDescription(subject: string, schemeName: string): string {
  const ref = `REF/${Math.floor(Math.random() * 900000 + 100000)}/2024`;
  const aadhaar = Math.floor(Math.random() * 900000000000 + 100000000000);
  const months = Math.floor(Math.random() * 11 + 1);
  const visits = Math.floor(Math.random() * 5 + 1);
  const templates = [
    `I am a beneficiary of ${schemeName}. I have been facing an issue regarding ${subject.toLowerCase()} despite multiple follow-ups with the local office. My application reference number is ${ref}. Kindly look into this matter and resolve it at the earliest.`,
    `Respected Sir/Madam, I am writing to bring to your attention that ${subject.toLowerCase()} under ${schemeName}. Despite submitting all required documents, there has been no progress for the past ${months} months. The concerned officials are not responding to queries. Please take necessary action.`,
    `I have been waiting for ${months} months for resolution of my complaint regarding ${subject.toLowerCase()} under ${schemeName}. I have visited the block office ${visits} times but each time I am told to come back later. This is causing great hardship to my family. Aadhaar: ${aadhaar}.`,
    `Under ${schemeName}, I was supposed to receive assistance for ${subject.toLowerCase()}. However, the concerned department has not processed my request. I am from a BPL family and this delay is severely affecting our livelihood. Ref: ${ref}.`,
    `This is to inform that despite being eligible for ${schemeName}, I have not received the benefit related to ${subject.toLowerCase()}. My Aadhaar number is ${aadhaar}. I have already submitted the required documents ${visits} times. Kindly verify and process.`,
  ];
  return pick(templates);
}

async function main() {
  console.log(`\n🏭 PWSD Bulk Grievance Generator (MySQL)`);
  console.log(`   Target: ${TOTAL_GRIEVANCES.toLocaleString()} grievances\n`);

  // ── Step 1: Get existing data ──
  console.log('📋 Fetching existing data...');
  const schemes = await db.welfareScheme.findMany({
    select: { id: true, name: true, departmentId: true, category: true, department: { select: { id: true, name: true } } },
  });
  const departments = await db.department.findMany({ select: { id: true, name: true } });
  const existingUsers = await db.user.findMany({ select: { id: true, role: true } });
  console.log(`   Schemes: ${schemes.length} | Departments: ${departments.length} | Users: ${existingUsers.length}`);

  // ── Step 2: Create additional users ──
  console.log('\n👥 Creating additional citizens...');
  const TARGET_USERS = 500;

  if (existingUsers.length < TARGET_USERS) {
    const toCreate: { name: string; email: string; password: string; role: string; stateId: number }[] = [];
    const stateIds = [1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = existingUsers.length; i < TARGET_USERS; i++) {
      const name = pick(NAMES);
      const base = name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 8);
      toCreate.push({ name, email: `${base}${i}@gmail.com`, password: 'password123', role: 'CITIZEN', stateId: pick(stateIds) });
    }
    for (let i = 0; i < toCreate.length; i += 500) {
      await db.user.createMany({ data: toCreate.slice(i, i + 500) });
      process.stdout.write(`\r   Creating users: ${Math.min(i + 500, toCreate.length)} / ${toCreate.length}`);
    }
    console.log(`\n   ✓ Created ${toCreate.length} new users`);
  }

  const allUsers = await db.user.findMany({ select: { id: true, role: true } });
  const citizenUserIds = allUsers.filter(u => u.role === 'CITIZEN').map(u => u.id);
  console.log(`   Total citizens available: ${citizenUserIds.length}`);

  // ── Step 3: Generate 10-12 detailed grievances per department ──
  console.log('\n📝 Generating detailed grievances per department...');

  const DETAIL_PER_DEPT = 12;
  let totalDetailed = 0;

  for (const dept of departments) {
    const deptSchemes = schemes.filter(s => s.departmentId === dept.id);
    if (deptSchemes.length === 0) continue;

    const descriptions: { subject: string; desc: string }[] = [];
    for (const scheme of deptSchemes) {
      const catSubjects = SUBJECTS_BY_CATEGORY[scheme.category] || SUBJECTS_BY_CATEGORY['SOCIAL'];
      for (const subj of catSubjects) {
        descriptions.push({ subject: subj, desc: generateDescription(subj, scheme.name) });
      }
    }

    const selected = descriptions.sort(() => Math.random() - 0.5).slice(0, DETAIL_PER_DEPT);

    for (const item of selected) {
      const scheme = pick(deptSchemes);
      const user = pick(citizenUserIds);
      const createdAt = randDate(new Date('2023-04-01'), new Date('2024-12-15'));
      const updatedAt = new Date(createdAt.getTime() + Math.random() * 60 * 24 * 60 * 60 * 1000);

      await db.grievance.create({
        data: {
          schemeId: scheme.id,
          userId: user,
          subject: item.subject,
          description: item.desc,
          status: weightedPick(STATUS_POOL, STATUS_WEIGHTS),
          priority: weightedPick(PRIORITY_POOL, PRIORITY_WEIGHTS),
          createdAt,
          updatedAt,
        },
      });
      totalDetailed++;
    }
    process.stdout.write(`\r   ${dept.name}: ${DETAIL_PER_DEPT} grievances`);
  }
  console.log(`\n   ✓ Total detailed grievances: ${totalDetailed}`);

  // ── Step 4: Bulk insert remaining grievances via Prisma createMany ──
  const BULK_TARGET = 50000;
  const bulkRemaining = BULK_TARGET - totalDetailed;
  console.log(`\n🚀 Bulk inserting ${bulkRemaining.toLocaleString()} records via Prisma createMany...`);

  let totalBulkInserted = 0;
  for (let offset = 0; offset < bulkRemaining; offset += BATCH_SIZE) {
    const batchSize = Math.min(BATCH_SIZE, bulkRemaining - offset);
    const grievances: {
      schemeId: number;
      userId: string;
      subject: string;
      description: string;
      status: string;
      priority: string;
      createdAt: Date;
      updatedAt: Date;
    }[] = [];

    for (let i = 0; i < batchSize; i++) {
      const scheme = pick(schemes);
      const category = scheme.category;
      const subjects = SUBJECTS_BY_CATEGORY[category] || SUBJECTS_BY_CATEGORY['SOCIAL'];
      const subject = pick(subjects);
      const userId = pick(citizenUserIds);
      const createdAt = randDate(new Date('2023-01-01'), new Date('2024-12-31'));
      const updatedAt = new Date(createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000);

      grievances.push({
        schemeId: scheme.id,
        userId,
        subject,
        description: generateDescription(subject, scheme.name),
        status: weightedPick(STATUS_POOL, STATUS_WEIGHTS),
        priority: weightedPick(PRIORITY_POOL, PRIORITY_WEIGHTS),
        createdAt,
        updatedAt,
      });
    }

    await db.grievance.createMany({ data: grievances });
    totalBulkInserted += batchSize;
    const pct = ((totalDetailed + totalBulkInserted) / BULK_TARGET * 100).toFixed(1);
    process.stdout.write(`\r   Bulk: ${totalBulkInserted.toLocaleString()} / ${bulkRemaining.toLocaleString()} (${pct}% total)`);
  }
  console.log('');

  // ── Step 5: Summary ──
  console.log('\n✅ Bulk generation complete!\n');
  console.log('=== DATABASE SUMMARY ===');
  const totalCount = await db.grievance.count();
  const userCount = await db.user.count();
  console.log(`  Total Grievances: ${totalCount.toLocaleString()}`);
  console.log(`  Total Users: ${userCount.toLocaleString()}`);
  console.log(`  (Detailed: ${totalDetailed} | Bulk: ${totalBulkInserted})`);

  const byStatus = await db.grievance.groupBy({ by: ['status'], _count: { id: true } });
  console.log('\n  By Status:');
  for (const s of byStatus) console.log(`    ${s.status}: ${s._count.id.toLocaleString()}`);

  const byPriority = await db.grievance.groupBy({ by: ['priority'], _count: { id: true } });
  console.log('\n  By Priority:');
  for (const p of byPriority) console.log(`    ${p.priority}: ${p._count.id.toLocaleString()}`);

  console.log('\n=========================\n');
}

main()
  .catch((e) => { console.error('❌ Error:', e); process.exit(1); })
  .finally(() => db.$disconnect());
