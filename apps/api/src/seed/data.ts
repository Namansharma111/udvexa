/**
 * Starting content. After the first run everything here is edited from the admin dashboard, not in code.
 * Testimonials and results are placeholders flagged isDemo, and no faculty profiles are included on purpose.
 */

export const categories = [
  {
    name: 'JEE Preparation', slug: 'jee', order: 1, artwork: 'projectile',
    tagline: 'For JEE Main and JEE Advanced, from Class 11 through a dropper year.',
    description:
      'JEE rewards students who can take a problem they have never seen and find a way in. That comes from understanding why a method works, then practising it on enough different problems that it becomes instinct.\n\nOur JEE programmes cover Physics, Chemistry and Mathematics together with the school syllabus, so students do not have to choose between board marks and entrance preparation.',
    highlights: ['Physics, Chemistry and Mathematics', 'Planned alongside the school syllabus', 'Tests in JEE Main and JEE Advanced patterns'],
  },
  {
    name: 'NEET Preparation', slug: 'neet', order: 2, artwork: 'dna',
    tagline: 'For medical aspirants, with NCERT at the centre of every Biology lesson.',
    description:
      'NEET is a test of accuracy as much as knowledge. Most questions are within reach of a well-prepared student, so ranks are decided by how few marks are given away.\n\nOur NEET programmes read NCERT closely, build problem-solving confidence in Physics and Physical Chemistry, and use regular timed tests to make accuracy a habit.',
    highlights: ['Physics, Chemistry and Biology', 'Line-by-line NCERT reading for Biology', 'Timed tests on OMR-style sheets'],
  },
  {
    name: 'Foundation Classes', slug: 'foundation', order: 3, artwork: 'pythagoras',
    tagline: 'For Classes 6 to 10. Strong basics in Maths and Science, years before the pressure starts.',
    description:
      'Students who find Class 11 comfortable usually built something earlier: ease with algebra, curiosity about how things work, and the habit of asking why.\n\nFoundation classes build exactly that. They follow the school syllabus, go a little deeper than the textbook, and introduce olympiad-style reasoning when a student is ready for it.',
    highlights: ['Mathematics, Science and reasoning', 'Follows the school syllabus', 'An early start for JEE, NEET and olympiads'],
  },
];

const JEE_FEATURES = ['Concept classes followed by guided problem solving', 'Daily practice problems', 'Regular doubt-solving sessions', 'Chapter tests with performance review', 'Mentor check-ins through the year'];
const NEET_FEATURES = ['NCERT-based concept classes', 'Daily question practice', 'Regular doubt-solving sessions', 'Chapter tests with error analysis', 'Mentor check-ins through the year'];
const FOUNDATION_FEATURES = ['Concept classes with everyday examples', 'Worksheets for each chapter', 'Doubt-solving support', 'Regular class tests', 'Progress updates for parents'];
const MODES = ['Online', 'Classroom'];

export const courses = [
  {
    title: 'JEE Class 11', slug: 'jee-class-11', category: 'jee', classLevel: 'Class 11', artwork: 'projectile', isPopular: true, modes: MODES,
    summary: 'Start JEE preparation in step with school, with time to understand every idea properly.',
    description: 'Class 11 introduces about half of the JEE syllabus and most of the thinking that Class 12 depends on. Mechanics, mole concept and functions are where strong JEE students are made.\n\nThis programme teaches each chapter from first principles, then moves through graded problems: school level first, JEE Main next, and JEE Advanced when the student is ready.',
    duration: 'Two-year programme (Classes 11 and 12)', targetStudents: 'Students moving into Class 11 with Physics, Chemistry and Mathematics.',
    subjects: ['Physics', 'Chemistry', 'Mathematics'],
    outcomes: ['Understand the Class 11 syllabus from first principles', 'Solve JEE Main level problems with confidence', 'Meet JEE Advanced problems early, without being overwhelmed', 'Build a weekly study routine that lasts two years'],
    features: JEE_FEATURES, studyMaterial: 'Chapter notes, formula sheets and graded problem sets for Physics, Chemistry and Mathematics.', testSeries: 'Chapter tests and cumulative tests in the JEE Main pattern, each followed by a review class.',
  },
  {
    title: 'JEE Class 12', slug: 'jee-class-12', category: 'jee', classLevel: 'Class 12', artwork: 'calculus', isPopular: true, modes: MODES,
    summary: 'Finish the syllabus, keep Class 11 fresh and arrive at the exam well tested.',
    description: 'Class 12 students carry three loads at once: new chapters, Class 11 revision and board exams. This programme puts all three on one calendar.\n\nNew chapters are finished with enough time left for full revision. The final months are given to full-length papers and closing the gaps they reveal.',
    duration: 'One academic year', targetStudents: 'Students in Class 12 preparing for JEE Main, JEE Advanced and board exams.',
    subjects: ['Physics', 'Chemistry', 'Mathematics'],
    outcomes: ['Complete the Class 12 syllabus with time left to revise', 'Keep Class 11 chapters ready for the exam', 'Develop a reliable paper strategy', 'Prepare for boards and JEE on one plan'],
    features: JEE_FEATURES, studyMaterial: 'Chapter notes, Class 11 revision sheets and previous-year questions arranged by chapter.', testSeries: 'Part-syllabus and full-length papers in JEE Main and JEE Advanced patterns.',
  },
  {
    title: 'JEE Dropper', slug: 'jee-dropper', category: 'jee', classLevel: 'After Class 12', artwork: 'benzene', isPopular: false, modes: MODES,
    summary: 'One focused year to rebuild weak chapters and improve on your last attempt.',
    description: 'A dropper year works when it is different from the year before. We begin by looking at what went wrong last time, whether concepts, speed, accuracy or nerves, and plan around that.\n\nThe full syllabus is covered again from the start, with more problems, more tests and closer mentoring than a regular school year allows.',
    duration: 'One year', targetStudents: 'Students who have completed Class 12 and are preparing for JEE again.',
    subjects: ['Physics', 'Chemistry', 'Mathematics'],
    outcomes: ['Find and fix the chapters that cost marks last time', 'Cover the whole syllabus again with more depth', 'Improve speed and accuracy under timed conditions', 'Keep a steady routine through the year'],
    features: JEE_FEATURES, studyMaterial: 'Complete notes for both years, problem banks and previous-year papers.', testSeries: 'Frequent chapter tests and full-length papers, with a personal error log after each.',
  },
  {
    title: 'NEET Class 11', slug: 'neet-class-11', category: 'neet', classLevel: 'Class 11', artwork: 'cell', isPopular: true, modes: MODES,
    summary: 'Build the Physics, Chemistry and Biology base that NEET is written on.',
    description: 'NEET draws on Class 11 as heavily as Class 12, and the jump from Class 10 catches many students by surprise, especially in Physics.\n\nThis programme takes Physics slowly and carefully, reads Biology straight from NCERT, and builds Chemistry from its three parts together.',
    duration: 'Two-year programme (Classes 11 and 12)', targetStudents: 'Students moving into Class 11 with Physics, Chemistry and Biology.',
    subjects: ['Physics', 'Chemistry', 'Botany', 'Zoology'],
    outcomes: ['Know Class 11 NCERT Biology closely', 'Become comfortable with numerical Physics', 'Build Chemistry from fundamentals', 'Learn to answer MCQs accurately from the first year'],
    features: NEET_FEATURES, studyMaterial: 'Chapter notes, NCERT-based question sets and Biology diagram sheets.', testSeries: 'Chapter tests and cumulative tests in the NEET pattern on OMR-style sheets.',
  },
  {
    title: 'NEET Class 12', slug: 'neet-class-12', category: 'neet', classLevel: 'Class 12', artwork: 'dna', isPopular: false, modes: MODES,
    summary: 'Complete the syllabus, revise Class 11 and turn knowledge into accuracy.',
    description: 'The second year is about finishing well. New chapters such as Genetics and Human Reproduction carry real weight, and Class 11 must not fade while they are learnt.\n\nEach week has new teaching, planned revision and timed practice, leading to full-length papers before the exam.',
    duration: 'One academic year', targetStudents: 'Students in Class 12 preparing for NEET and board exams.',
    subjects: ['Physics', 'Chemistry', 'Botany', 'Zoology'],
    outcomes: ['Complete the Class 12 syllabus with time left to revise', 'Revise Class 11 on a fixed schedule', 'Reduce careless errors in timed papers', 'Prepare for boards and NEET together'],
    features: NEET_FEATURES, studyMaterial: 'Chapter notes, Class 11 revision sheets and previous-year questions.', testSeries: 'Part-syllabus and full-length NEET-pattern papers with error analysis.',
  },
  {
    title: 'NEET Dropper', slug: 'neet-dropper', category: 'neet', classLevel: 'After Class 12', artwork: 'ecg', isPopular: false, modes: MODES,
    summary: 'A year to go through the syllabus again and win back the marks you lost.',
    description: 'For most repeaters the gap is not effort. It is a handful of weak chapters, rushed reading of NCERT, and marks lost to errors under time pressure.\n\nThis programme covers the full syllabus again, tests often, and uses each result to decide what the next weeks should focus on.',
    duration: 'One year', targetStudents: 'Students who have completed Class 12 and are preparing for NEET again.',
    subjects: ['Physics', 'Chemistry', 'Botany', 'Zoology'],
    outcomes: ['Repair weak chapters first', 'Re-read NCERT Biology thoroughly', 'Cut negative marking with deliberate practice', 'Stay consistent through a long year'],
    features: NEET_FEATURES, studyMaterial: 'Complete notes for both years, NCERT question sets and previous-year papers.', testSeries: 'Frequent chapter tests and full-length papers, with a personal error log after each.',
  },
  ...([
    ['6', 'solar', 'Keep curiosity alive while the basics of Maths and Science fall into place.', 'Class 6 is where arithmetic turns into mathematics and nature study turns into science. We keep classes lively, with plenty of examples from daily life, so that students enjoy the subjects before they are ever judged on them.', ['Be fluent with fractions, decimals and integers', 'Understand early ideas in algebra and geometry', 'Learn to observe and explain simple science'], ['Mathematics', 'Science', 'Reasoning']],
    ['7', 'circuit', 'Strengthen number sense and begin to think in experiments.', 'Students meet equations, heat, electricity and chemical change. We connect each idea to something they can see or try, and build the habit of showing the working, not only the answer.', ['Set up and solve simple equations', 'Understand heat, motion and electric circuits', 'Write clear, step-by-step solutions'], ['Mathematics', 'Science', 'Reasoning']],
    ['8', 'prism', 'A bridge year, where careful algebra makes the next four years easier.', 'Algebra, linear equations and mensuration grow quickly in Class 8, and science begins to ask for explanations. This is the best year to repair gaps before Class 9.', ['Work confidently with algebraic expressions', 'Understand force, pressure and light', 'Close gaps from earlier classes'], ['Mathematics', 'Science', 'Reasoning']],
    ['9', 'pythagoras', 'The syllabus gets serious. Build understanding that carries through to Class 10.', 'Class 9 introduces motion, atoms, cells and proof-based geometry, the first versions of what JEE and NEET test later. We teach them properly the first time.', ['Reason through geometry proofs', 'Understand motion, atoms and cells', 'Be ready for the Class 10 board year'], ['Mathematics', 'Physics', 'Chemistry', 'Biology']],
    ['10', 'lens', 'Prepare well for boards and choose a stream with confidence.', 'This programme covers the board syllabus thoroughly, with regular writing practice, and adds an early look at Class 11 topics for students considering JEE or NEET.', ['Prepare thoroughly for board exams', 'Practise writing complete answers in time', 'Make an informed choice between JEE and NEET'], ['Mathematics', 'Physics', 'Chemistry', 'Biology']],
  ] as [string, string, string, string, string[], string[]][]).map(([n, artwork, summary, description, outcomes, subjects]) => ({
    title: `Foundation Class ${n}`, slug: `foundation-class-${n}`, category: 'foundation', classLevel: `Class ${n}`, artwork,
    isPopular: n === '10', modes: MODES, summary, description, duration: 'One academic year',
    targetStudents: `Students in Class ${n} who want stronger basics in Maths and Science.`,
    subjects, outcomes, features: FOUNDATION_FEATURES,
    studyMaterial: 'Chapter worksheets and concept notes that follow the school syllabus.',
    testSeries: n === '10' ? 'Chapter tests and board-pattern practice papers.' : 'Chapter tests through the year, with a review after each.',
  })),
];

export const faqs = [
  { group: 'Admissions', question: 'How do I enrol in a Udvexa course?', answer: 'Send us an enquiry with your class and the course you are interested in. Our team will call you to discuss batches, fees and the next steps.' },
  { group: 'Admissions', question: 'Can I attend a demo class before joining?', answer: 'Yes. Choose “Book a free demo” and tell us your class and subject. We will contact you to arrange it.' },
  { group: 'JEE', question: 'When should JEE preparation begin?', answer: 'Most students begin in Class 11, which gives two full years. Starting earlier through Foundation classes helps, but a motivated Class 11 student is not late.' },
  { group: 'JEE', question: 'Is a dropper year worth it?', answer: 'It can be, if you know what went wrong in the last attempt and are ready to change how you prepare. Talk to us before deciding, and bring your last scorecard.' },
  { group: 'NEET', question: 'Is NCERT enough for NEET Biology?', answer: 'NCERT is the foundation, and most Biology questions trace back to it. You also need plenty of question practice to turn reading into accurate answers.' },
  { group: 'NEET', question: 'Can I prepare for NEET and board exams together?', answer: 'Yes. Both follow the same syllabus. Our plans teach concepts once, then practise them in both formats: MCQs for NEET and written answers for boards.' },
  { group: 'Foundation', question: 'Will Foundation classes clash with school work?', answer: 'No. They follow the school syllabus and support it, so students usually find their school work easier.' },
  { group: 'Foundation', question: 'My child has not decided between JEE and NEET. Is that a problem?', answer: 'Not at all. Foundation classes build Maths and Science together, and the choice is best made after Class 10.' },
];

export const testimonials = [
  { name: 'Student name', detail: 'JEE Class 12', isDemo: true, quote: 'This is sample text. A student’s own words about their JEE classes will appear here, once they have agreed to share them.' },
  { name: 'Student name', detail: 'NEET Class 11', isDemo: true, quote: 'This is sample text. A student’s experience of NEET preparation at Udvexa will appear here after it has been verified.' },
  { name: 'Parent name', detail: 'Parent of a Foundation student', isDemo: true, quote: 'This is sample text. A parent’s view of their child’s progress in Foundation classes will appear here.' },
];

export const achievements = [
  { studentName: 'Student name', exam: 'JEE', result: 'Result to be added', isDemo: true, note: 'Placeholder for a verified JEE result.' },
  { studentName: 'Student name', exam: 'NEET', result: 'Result to be added', isDemo: true, note: 'Placeholder for a verified NEET result.' },
  { studentName: 'Student name', exam: 'Class 10 boards', result: 'Result to be added', isDemo: true, note: 'Placeholder for a verified board result.' },
];

export const blogs = [
  {
    title: 'Keep an error book, and read it before every test', slug: 'keep-an-error-book', author: 'Udvexa Team', tags: ['Study skills', 'JEE', 'NEET'],
    isPublished: true, publishedAt: new Date('2026-12-08'),
    excerpt: 'Most students solve more questions to improve. The faster route is to stop losing the same marks twice.',
    body: 'After a test, most students check the score, feel good or bad about it, and move on. The paper goes into a drawer, along with the most useful information they will get all month.\n\nAn error book is a plain notebook where you record the questions you got wrong and why.\n\n## What to write\n\nFor each wrong answer, note three things:\n\n- **The question**, shortened to the part that mattered.\n- **The reason.** Be honest. Did you not know the concept, misread the question, make a calculation slip, or run out of time?\n- **The fix**, in one line. “Check the sign of work done by friction” is better than “be careful”.\n\n## What you will notice\n\nAfter three or four tests, patterns appear. Some students find that half their lost marks come from misreading. Others find that two chapters explain nearly everything. Either way, you now know what to practise.\n\n## When to read it\n\nRead it the evening before each test. It takes fifteen minutes, and it is the only revision material written entirely about you.',
  },
  {
    title: 'How to read NCERT Biology for NEET', slug: 'how-to-read-ncert-biology', author: 'Udvexa Team', tags: ['NEET', 'Biology'],
    isPublished: true, publishedAt: new Date('2026-12-03'),
    excerpt: 'Reading the chapter five times is not the same as knowing it. Here is a method that checks what actually stayed.',
    body: 'Every NEET aspirant is told to read NCERT. Fewer are told how. Passive re-reading feels productive because the page becomes familiar, but familiarity is not recall.\n\n## First reading: understand\n\nRead a section without underlining anything. Close the book and say aloud what it was about. If you cannot, read it again.\n\n## Second reading: mark\n\nNow underline, but only facts a question could be built on: names, numbers, exceptions, and comparisons. If the whole page is underlined, nothing is.\n\n## Third reading: test\n\nCover the page and write what you remember. Then compare. What you missed is what you need to revise.\n\n## Do not skip these\n\n- **Diagrams and their labels.** Redraw them from memory.\n- **Tables.** They are compact and easy to set questions from.\n- **Captions and examples.** Students skim them, and question setters know it.',
  },
  {
    title: 'Class 10 to Class 11: why it feels so hard, and what helps', slug: 'class-10-to-class-11', author: 'Udvexa Team', tags: ['Foundation', 'JEE', 'NEET'],
    isPublished: true, publishedAt: new Date('2026-11-27'),
    excerpt: 'Good marks in Class 10 do not guarantee an easy Class 11. A few weeks of preparation makes a real difference.',
    body: 'Many students who scored well in Class 10 struggle in the first months of Class 11. It is rarely about ability. The subjects change in kind: Physics becomes mathematical, Chemistry becomes abstract, and the pace roughly doubles.\n\n## Three things to prepare\n\n**Algebra and graphs.** Nearly every early Physics chapter assumes you can rearrange equations and read a graph without thinking.\n\n**Basic trigonometry.** Vectors need sine and cosine in the first few weeks.\n\n**The mole concept.** If this is shaky, most of Physical Chemistry will be too.\n\n## A word for parents\n\nA drop in marks in the first term is common and usually temporary. Ask what your child found confusing, not only what they scored.',
  },
];

export const siteContent = {
  hero: {
    heading: 'Dream Big. Prepare Smart. Achieve More.',
    text: 'Your journey towards IIT, NEET and academic excellence starts with Udvexa. Learn with structured courses, expert guidance and a smarter approach to preparation.',
  },
  highlights: [
    { title: 'Expert guidance', text: 'Teachers who explain the why, not only the how.' },
    { title: 'Structured learning', text: 'A plan for the year, broken into weeks.' },
    { title: 'Regular practice', text: 'Problems to solve after every class.' },
    { title: 'Concept clarity', text: 'Ideas first, formulas second.' },
    { title: 'Student support', text: 'Someone to ask when you get stuck.' },
  ],
  whyUdvexa: [
    { title: 'Expert faculty guidance', text: 'Learn from subject teachers who know the exams and the mistakes students make in them.' },
    { title: 'Concept-based learning', text: 'Every chapter starts from the idea, so unfamiliar questions stay solvable.' },
    { title: 'Structured study plans', text: 'Know what to study this week and how it fits into the year.' },
    { title: 'Regular mock tests', text: 'Sit timed papers in the real pattern until exam day feels ordinary.' },
    { title: 'Doubt-solving support', text: 'Bring a question and leave with the method, not just the answer.' },
    { title: 'Performance analysis', text: 'See which chapters cost you marks, and what to do about each one.' },
    { title: 'Personalised mentorship', text: 'A mentor who follows your progress and helps you adjust the plan.' },
    { title: 'Comprehensive study material', text: 'Notes, problem sets and revision sheets matched to the syllabus.' },
  ],
  approach: [
    { title: 'Learn', text: 'Understand the concept in class.' },
    { title: 'Practice', text: 'Solve problems, from easy to hard.' },
    { title: 'Evaluate', text: 'Take a timed test on the chapter.' },
    { title: 'Improve', text: 'Study your errors and fix the gaps.' },
    { title: 'Achieve', text: 'Walk into the exam prepared.' },
  ],
  cta: {
    heading: 'Your Success Story Starts With Udvexa.',
    text: 'Take the first step towards your academic goals with the right guidance and preparation.',
  },
  contact: { email: 'info@udvexa.com', altEmail: 'udvexa@gmail.com', phone: '', whatsapp: '', address: '', hours: '' },
  social: {
    youtube: 'https://youtube.com/@udvexa', facebook: 'https://www.facebook.com/Udvexa',
    instagram: 'https://www.instagram.com/udvexa', x: 'https://x.com/udvexa',
  },
  pages: {
    about:
      'Udvexa is a modern educational platform dedicated to helping students achieve academic excellence through quality education, expert guidance, structured learning and smart preparation strategies.\n\nWe provide specialised learning programmes for JEE, NEET and Foundation students.\n\n## What we believe\n\nCompetitive exams are hard, but they are not mysterious. A student who understands the idea behind a chapter, practises it on enough problems and looks honestly at their mistakes will improve. Our job is to make that cycle clear and keep it going.\n\n## How we work\n\nWe plan the year before it begins, teach concepts before formulas, test often, and use every test to decide what comes next. Parents can ask how their child is doing at any time and get a straight answer.',
    privacy:
      '*This is a starting draft. Have it reviewed by a legal adviser before launch.*\n\n## Information we collect\n\nWhen you send an enquiry or create an account, we collect the details you enter: name, parent name, mobile number, email address, class, course interest and message.\n\n## How we use it\n\nWe use these details to respond to enquiries, manage your account and provide our courses. We do not sell personal information.\n\n## Students under 18\n\nIf you are under 18, please ask a parent or guardian before sending us your details. Parents can ask us to view, correct or delete a child’s information.\n\n## Cookies\n\nWe use one essential cookie to keep you logged in. We do not use advertising cookies.\n\n## Storage and security\n\nPasswords are stored in hashed form, and access to student information is limited to authorised staff.\n\n## Your choices\n\nYou may ask to see, correct or delete your information by writing to info@udvexa.com.',
    terms:
      '*This is a starting draft. Have it reviewed by a legal adviser before launch.*\n\n## Using this website\n\nBy using this website you agree to these terms. Please provide accurate information in forms and keep your account password private.\n\n## Courses and admissions\n\nCourse details are provided for guidance and may change. Admission, fees, schedules and refunds are confirmed in writing at the time of enrolment.\n\n## Results\n\nWe support each student’s preparation, but results depend on many factors and cannot be guaranteed.\n\n## Content\n\nNotes, tests and other material on this website belong to Udvexa and may not be copied or sold without permission.\n\n## Contact\n\nQuestions about these terms can be sent to info@udvexa.com.',
  },
};
