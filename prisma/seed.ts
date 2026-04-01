import { db } from '@/lib/db';

async function main() {
  console.log('🌱 Seeding PWSD Database...\n');

  // =====================================================
  // 1. States & Union Territories
  // =====================================================
  console.log('Inserting states_ut...');
  const states = await db.stateUt.createMany({
    data: [
      { name: 'Maharashtra', code: 'MH', type: 'STATE' },
      { name: 'Karnataka', code: 'KA', type: 'STATE' },
      { name: 'Tamil Nadu', code: 'TN', type: 'STATE' },
      { name: 'Uttar Pradesh', code: 'UP', type: 'STATE' },
      { name: 'Rajasthan', code: 'RJ', type: 'STATE' },
      { name: 'Gujarat', code: 'GJ', type: 'STATE' },
      { name: 'Delhi', code: 'DL', type: 'UT' },
      { name: 'Kerala', code: 'KL', type: 'STATE' },
    ],
    });
  console.log(`  ✓ Inserted ${states.count} states/UTs`);

  // =====================================================
  // 2. Departments
  // =====================================================
  console.log('Inserting departments...');

  const mh = await db.stateUt.findUnique({ where: { code: 'MH' } });
  const ka = await db.stateUt.findUnique({ where: { code: 'KA' } });
  const tn = await db.stateUt.findUnique({ where: { code: 'TN' } });
  const up = await db.stateUt.findUnique({ where: { code: 'UP' } });
  const dl = await db.stateUt.findUnique({ where: { code: 'DL' } });
  const kl = await db.stateUt.findUnique({ where: { code: 'KL' } });

  const departments = await db.department.createMany({
    data: [
      { name: 'Education Department', stateId: mh!.id },
      { name: 'Health Department', stateId: mh!.id },
      { name: 'Agriculture Department', stateId: mh!.id },
      { name: 'Rural Development', stateId: mh!.id },
      { name: 'Education Department', stateId: ka!.id },
      { name: 'Health Department', stateId: ka!.id },
      { name: 'Social Welfare', stateId: ka!.id },
      { name: 'Education Department', stateId: tn!.id },
      { name: 'Health Department', stateId: up!.id },
      { name: 'Employment Department', stateId: up!.id },
      { name: 'Housing Department', stateId: dl!.id },
      { name: 'Health Department', stateId: kl!.id },
    ],
    });
  console.log(`  ✓ Inserted ${departments.count} departments`);

  // =====================================================
  // 3. Users (with role-based access)
  // OFFICERs are assigned to a specific department via departmentId
  // =====================================================
  console.log('Inserting users...');

  // Get department IDs for officer assignment
  const healthMhDept = await db.department.findFirst({ where: { name: 'Health Department', stateId: mh!.id } });
  const socialKaDept = await db.department.findFirst({ where: { name: 'Social Welfare', stateId: ka!.id } });

  const users = await db.user.createMany({
    data: [
      { name: 'Noushad', email: 'noushad@gmail.com', password: 'password123', role: 'CITIZEN', phone: '9876543210', stateId: mh!.id },
      { name: 'Priya Patel', email: 'priya@gmail.com', password: 'password123', role: 'CITIZEN', phone: '9876543211', stateId: mh!.id },
      { name: 'Amit Kumar', email: 'amit@gmail.com', password: 'password123', role: 'CITIZEN', phone: '9876543212', stateId: ka!.id },
      { name: 'Sneha Reddy', email: 'sneha@gmail.com', password: 'password123', role: 'CITIZEN', phone: '9876543213', stateId: tn!.id },
      { name: 'Achal', email: 'achal@gmail.com', password: 'password123', role: 'OFFICER', phone: '9876543214', stateId: mh!.id, departmentId: healthMhDept!.id },
      { name: 'Dr. Meera Joshi', email: 'meera@gmail.com', password: 'password123', role: 'OFFICER', phone: '9876543215', stateId: ka!.id, departmentId: socialKaDept!.id },
      { name: 'Admin User', email: 'admin@gmail.com', password: 'admin123', role: 'ADMIN', phone: '9876543200', stateId: dl!.id },
    ],
    });
  console.log(`  ✓ Inserted ${users.count} users`);

  // =====================================================
  // 4. Welfare Schemes
  // =====================================================
  console.log('Inserting welfare_schemes...');

  const eduMh = await db.department.findFirst({ where: { name: 'Education Department', stateId: mh!.id } });
  const healthMh = await db.department.findFirst({ where: { name: 'Health Department', stateId: mh!.id } });
  const agriMh = await db.department.findFirst({ where: { name: 'Agriculture Department', stateId: mh!.id } });
  const ruralMh = await db.department.findFirst({ where: { name: 'Rural Development', stateId: mh!.id } });
  const eduKa = await db.department.findFirst({ where: { name: 'Education Department', stateId: ka!.id } });
  const socialKa = await db.department.findFirst({ where: { name: 'Social Welfare', stateId: ka!.id } });
  const eduTn = await db.department.findFirst({ where: { name: 'Education Department', stateId: tn!.id } });
  const healthUp = await db.department.findFirst({ where: { name: 'Health Department', stateId: up!.id } });
  const employUp = await db.department.findFirst({ where: { name: 'Employment Department', stateId: up!.id } });
  const housingDl = await db.department.findFirst({ where: { name: 'Housing Department', stateId: dl!.id } });

  const schemes = await db.welfareScheme.createMany({
    data: [
      {
        name: 'Shikshan Sanjivani Yojana',
        description: 'Free education and scholarship program for underprivileged students from Class 1 to 12 in government schools.',
        departmentId: eduMh!.id,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2025-12-31'),
        status: 'ACTIVE',
        category: 'EDUCATION',
        eligibility: 'Students from families with annual income below ₹2.5 lakhs, studying in government schools.',
        benefits: 'Free textbooks, uniforms, mid-day meals, and annual scholarship of ₹5,000 to ₹15,000.',
      },
      {
        name: 'Arogya Raksha Scheme',
        description: 'Comprehensive health insurance scheme providing cashless treatment up to ₹5 lakhs per family per year.',
        departmentId: healthMh!.id,
        startDate: new Date('2023-04-01'),
        endDate: new Date('2026-03-31'),
        status: 'ACTIVE',
        category: 'HEALTH',
        eligibility: 'All residents of Maharashtra with annual income below ₹3 lakhs.',
        benefits: 'Cashless hospitalization up to ₹5,00,000, free OPD consultation, medicine coverage.',
      },
      {
        name: 'Krishi Vikas Program',
        description: 'Agricultural modernization program providing subsidized equipment, seeds, and technical guidance to farmers.',
        departmentId: agriMh!.id,
        startDate: new Date('2024-06-01'),
        status: 'ACTIVE',
        category: 'AGRICULTURE',
        eligibility: 'Farmers owning less than 5 acres of agricultural land in Maharashtra.',
        benefits: '50% subsidy on modern equipment, free high-yield seeds, soil testing, and expert consultation.',
      },
      {
        name: 'Grameen Awas Yojana',
        description: 'Rural housing development scheme providing financial assistance for building pucca houses.',
        departmentId: ruralMh!.id,
        startDate: new Date('2023-01-01'),
        endDate: new Date('2025-12-31'),
        status: 'ACTIVE',
        category: 'HOUSING',
        eligibility: 'Rural families living in kutcha houses with no pucca house ownership.',
        benefits: 'Financial assistance of ₹1,20,000 for construction of pucca house with toilet.',
      },
      {
        name: 'Vidya Siri Scholarship',
        description: 'Merit-cum-means scholarship for higher education students pursuing professional courses.',
        departmentId: eduKa!.id,
        startDate: new Date('2024-04-01'),
        status: 'ACTIVE',
        category: 'EDUCATION',
        eligibility: 'Students scoring above 60% in 12th standard from families with income below ₹4 lakhs.',
        benefits: 'Tuition fee waiver up to ₹50,000 and monthly stipend of ₹3,000 for professional courses.',
      },
      {
        name: 'Disha Self-Employment Scheme',
        description: 'Skill development and self-employment program for women from marginalized communities.',
        departmentId: socialKa!.id,
        startDate: new Date('2024-03-01'),
        status: 'ACTIVE',
        category: 'EMPLOYMENT',
        eligibility: 'Women aged 18-45 from SC/ST/OBC communities in Karnataka.',
        benefits: 'Free vocational training, startup loan up to ₹2,00,000 at 4% interest, and mentorship.',
      },
      {
        name: 'Kalvi Tholaikatchi',
        description: 'Tamil Nadu free laptop distribution scheme for college students.',
        departmentId: eduTn!.id,
        startDate: new Date('2023-07-01'),
        endDate: new Date('2024-06-30'),
        status: 'COMPLETED',
        category: 'EDUCATION',
        eligibility: 'First-year college students from government colleges in Tamil Nadu.',
        benefits: 'Free laptop with pre-loaded educational software and 2-year warranty.',
      },
      {
        name: 'Swasthya Seva Mission',
        description: 'Mobile health units and telemedicine services for remote villages in Uttar Pradesh.',
        departmentId: healthUp!.id,
        startDate: new Date('2024-02-01'),
        status: 'ACTIVE',
        category: 'HEALTH',
        eligibility: 'Residents of villages with population below 5,000 and no primary health center.',
        benefits: 'Weekly mobile health unit visits, free diagnostics, telemedicine consultations.',
      },
      {
        name: 'Rozgar Srijan Yojana',
        description: 'Employment generation program creating 10 lakh jobs through industrial skill training.',
        departmentId: employUp!.id,
        startDate: new Date('2024-01-15'),
        status: 'DRAFT',
        category: 'EMPLOYMENT',
        eligibility: 'Unemployed youth aged 18-35 with minimum 10th pass qualification in UP.',
        benefits: 'Free industry-relevant training, job placement assistance, and ₹2,000 monthly stipend.',
      },
      {
        name: 'Delhi Mukhyamantri Awas Yojana',
        description: 'Affordable housing scheme for Economically Weaker Sections in Delhi NCR.',
        departmentId: housingDl!.id,
        startDate: new Date('2024-04-15'),
        status: 'ACTIVE',
        category: 'HOUSING',
        eligibility: 'Families with annual income below ₹3 lakhs, not owning any residential property in Delhi.',
        benefits: 'Flats at subsidized rates with EMI subsidies and interest rate reductions.',
      },
    ],
    });
  console.log(`  ✓ Inserted ${schemes.count} welfare schemes`);

  // =====================================================
  // 5. Budgets
  // =====================================================
  console.log('Inserting budgets...');

  const allSchemes = await db.welfareScheme.findMany();

  const shikshan = allSchemes.find(s => s.name === 'Shikshan Sanjivani Yojana');
  const arogya = allSchemes.find(s => s.name === 'Arogya Raksha Scheme');
  const krishi = allSchemes.find(s => s.name === 'Krishi Vikas Program');
  const grameen = allSchemes.find(s => s.name === 'Grameen Awas Yojana');
  const vidya = allSchemes.find(s => s.name === 'Vidya Siri Scholarship');
  const disha = allSchemes.find(s => s.name === 'Disha Self-Employment Scheme');
  const kalvi = allSchemes.find(s => s.name === 'Kalvi Tholaikatchi');
  const swasthya = allSchemes.find(s => s.name === 'Swasthya Seva Mission');

  const budgets = await db.budget.createMany({
    data: [
      { schemeId: shikshan!.id, financialYear: '2024-25', allocatedAmount: 50000000, utilizedAmount: 32500000, description: 'Annual budget for free education and scholarships' },
      { schemeId: shikshan!.id, financialYear: '2023-24', allocatedAmount: 40000000, utilizedAmount: 38500000, description: 'Previous year budget' },
      { schemeId: arogya!.id, financialYear: '2024-25', allocatedAmount: 200000000, utilizedAmount: 145000000, description: 'Health insurance fund allocation' },
      { schemeId: arogya!.id, financialYear: '2023-24', allocatedAmount: 180000000, utilizedAmount: 172000000, description: 'Previous year health budget' },
      { schemeId: krishi!.id, financialYear: '2024-25', allocatedAmount: 75000000, utilizedAmount: 22000000, description: 'Agricultural modernization fund' },
      { schemeId: grameen!.id, financialYear: '2024-25', allocatedAmount: 150000000, utilizedAmount: 98000000, description: 'Rural housing development fund' },
      { schemeId: grameen!.id, financialYear: '2023-24', allocatedAmount: 120000000, utilizedAmount: 115000000, description: 'Previous year housing fund' },
      { schemeId: vidya!.id, financialYear: '2024-25', allocatedAmount: 35000000, utilizedAmount: 12000000, description: 'Scholarship fund for Karnataka students' },
      { schemeId: disha!.id, financialYear: '2024-25', allocatedAmount: 25000000, utilizedAmount: 8500000, description: 'Women self-employment program budget' },
      { schemeId: kalvi!.id, financialYear: '2023-24', allocatedAmount: 45000000, utilizedAmount: 44200000, description: 'Laptop scheme completed budget' },
      { schemeId: swasthya!.id, financialYear: '2024-25', allocatedAmount: 90000000, utilizedAmount: 31000000, description: 'Mobile health unit operational budget' },
    ],
    });
  console.log(`  ✓ Inserted ${budgets.count} budget records`);

  // =====================================================
  // 6. Grievances
  // =====================================================
  console.log('Inserting grievances...');

  const rahul = await db.user.findUnique({ where: { email: 'rahul@gmail.com' } });
  const priya = await db.user.findUnique({ where: { email: 'priya@gmail.com' } });
  const amit = await db.user.findUnique({ where: { email: 'amit@gmail.com' } });
  const sneha = await db.user.findUnique({ where: { email: 'sneha@gmail.com' } });

  const grievances = await db.grievance.createMany({
    data: [
      { schemeId: shikshan!.id, userId: rahul!.id, subject: 'Scholarship amount not received', description: 'I applied for the scholarship in August 2024 but have not received any payment yet. My application status shows approved but the amount has not been credited.', status: 'PENDING', priority: 'HIGH' },
      { schemeId: shikshan!.id, userId: priya!.id, subject: 'Textbooks not available', description: 'My daughter is studying in 8th class at Zilla Parishad School, Pune. Textbooks for Mathematics and Science have not been distributed yet.', status: 'IN_PROGRESS', priority: 'MEDIUM' },
      { schemeId: arogya!.id, userId: rahul!.id, subject: 'Insurance card not working at hospital', description: 'I visited Jupiter Hospital in Thane with my Arogya Raksha card but the hospital said the card is not valid in their system.', status: 'PENDING', priority: 'URGENT' },
      { schemeId: arogya!.id, userId: priya!.id, subject: 'Claim reimbursement delayed', description: 'Submitted claim documents 3 months ago for my mother\'s hospitalization. No update received on the claim status.', status: 'IN_PROGRESS', priority: 'HIGH' },
      { schemeId: grameen!.id, userId: rahul!.id, subject: 'House construction not started', description: 'My house was approved under Grameen Awas in January 2024. It has been 10 months but construction has not started. The contractor assigned has not visited the site.', status: 'RESOLVED', priority: 'HIGH' },
      { schemeId: krishi!.id, userId: priya!.id, subject: 'Seeds not received for Kharif season', description: 'Applied for subsidized high-yield seeds in May 2024 for Kharif season. Seeds were promised before June 15 but have not been distributed.', status: 'PENDING', priority: 'URGENT' },
      { schemeId: vidya!.id, userId: amit!.id, subject: 'Scholarship application portal not working', description: 'The online portal for Vidya Siri Scholarship application keeps showing server error for the past one week. Unable to submit my application.', status: 'RESOLVED', priority: 'MEDIUM' },
      { schemeId: disha!.id, userId: amit!.id, subject: 'Training center too far', description: 'The assigned skill training center is 60 km from my village. There is no transport facility. Request to assign a nearer center.', status: 'REJECTED', priority: 'LOW' },
      { schemeId: kalvi!.id, userId: sneha!.id, subject: 'Laptop quality issue', description: 'The laptop received under the scheme has a faulty keyboard and the battery drains within 30 minutes. Request replacement.', status: 'PENDING', priority: 'MEDIUM' },
      { schemeId: swasthya!.id, userId: amit!.id, subject: 'Mobile health unit not visiting our village', description: 'The mobile health unit was supposed to visit our village every Tuesday but has not come for the past 6 weeks.', status: 'PENDING', priority: 'HIGH' },
      { schemeId: arogya!.id, userId: sneha!.id, subject: 'EMI number not linked to scheme', description: 'My Aadhaar is linked but the insurance scheme shows my application as incomplete. Need help resolving the KYC issue.', status: 'IN_PROGRESS', priority: 'MEDIUM' },
    ],
    });
  console.log(`  ✓ Inserted ${grievances.count} grievances`);

  console.log('\n✅ Seeding complete!\n');
  console.log('=== DATABASE SUMMARY ===');
  console.log(`  States/UTs:      ${(await db.stateUt.count())}`);
  console.log(`  Departments:     ${(await db.department.count())}`);
  console.log(`  Users:           ${(await db.user.count())}`);
  console.log(`  Welfare Schemes: ${(await db.welfareScheme.count())}`);
  console.log(`  Budgets:         ${(await db.budget.count())}`);
  console.log(`  Grievances:      ${(await db.grievance.count())}`);
  console.log('========================\n');

  // Show officer department assignments
  const officers = await db.user.findMany({
    where: { role: 'OFFICER' },
    include: { department: true },
  });
  console.log('=== OFFICER DEPARTMENT ASSIGNMENTS ===');
  for (const officer of officers) {
    console.log(`  ${officer.name} (${officer.email}) → ${officer.department?.name || 'None'}`);
  }
  console.log('=========================================\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
