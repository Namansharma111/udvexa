/**
 * Detailed content for each course page. Prices, batches and timings are demo values (flagged isDemo) for Udvexa to
 * replace from the admin dashboard. Syllabus lists follow the NCERT, JEE and NEET syllabuses and should be checked
 * against the latest official notification each year.
 */
type Track = 'jee' | 'neet' | 'junior' | 'senior';
type Subject = [subject: string, focus: string, topics: string];
type Faq = [question: string, answer: string];
interface Detail { track: Track; dropper?: boolean; price: number; original: number; subjects: Subject[]; faqs: Faq[]; practice: [string, string][] }

const list = (s: string) => s.split(';').map((t) => t.trim()).filter(Boolean);

const details: Record<string, Detail> = {
  'jee-class-11': {
    track: 'jee', price: 48000, original: 60000,
    subjects: [
      ['Physics', 'We spend longest on mechanics, because almost every later chapter borrows from it.', 'Units and measurements; Motion in a straight line and in a plane; Laws of motion and friction; Work, energy and power; Centre of mass and rotational motion; Gravitation; Properties of solids and liquids; Thermodynamics; Kinetic theory of gases; Oscillations; Waves'],
      ['Chemistry', 'Physical Chemistry comes first, so numericals are comfortable before Organic begins.', 'Mole concept and stoichiometry; Atomic structure; Periodic classification; Chemical bonding; Chemical thermodynamics; Chemical and ionic equilibrium; Redox reactions; Principles of organic chemistry; Hydrocarbons'],
      ['Mathematics', 'Algebra and coordinate geometry get extra problem-solving hours.', 'Sets, relations and functions; Trigonometric functions; Complex numbers; Quadratic equations; Permutations and combinations; Binomial theorem; Sequences and series; Straight lines; Circles and conic sections; Limits and derivatives; Statistics and probability'],
    ],
    practice: [['Daily practice problems', 'A short sheet after each class, sorted into school, JEE Main and JEE Advanced level.'], ['Weekly tests', 'One test each week on the chapters just taught.'], ['Monthly tests', 'A cumulative paper in all three subjects, so earlier chapters stay fresh.']],
    faqs: [['Do I need to have scored well in Class 10?', 'No fixed mark is needed. You should be comfortable with algebra and basic trigonometry. If you are not, tell us and we will plan some bridge work.'], ['Will this course cover my school exams too?', 'Yes. The chapters follow the Class 11 syllabus, and we slow down for revision before school exams.'], ['When do JEE Advanced problems start?', 'Once a chapter is secure at JEE Main level, usually towards the end of that chapter.']],
  },
  'jee-class-12': {
    track: 'jee', price: 52000, original: 65000,
    subjects: [
      ['Physics', 'Electricity and magnetism run through the first half, with optics and modern physics after.', 'Electrostatics and capacitance; Current electricity; Magnetic effects of current; Magnetism and matter; Electromagnetic induction; Alternating current; Electromagnetic waves; Ray optics; Wave optics; Dual nature of matter; Atoms and nuclei; Electronic devices'],
      ['Chemistry', 'Organic reactions are taught through mechanisms, so there is less to memorise.', 'Solutions; Electrochemistry; Chemical kinetics; p-block elements; d- and f-block elements; Coordination compounds; Haloalkanes and haloarenes; Alcohols, phenols and ethers; Aldehydes, ketones and carboxylic acids; Amines; Biomolecules'],
      ['Mathematics', 'Calculus is the heart of the year, supported by vectors and probability.', 'Inverse trigonometric functions; Matrices and determinants; Continuity and differentiability; Applications of derivatives; Indefinite and definite integrals; Area under curves; Differential equations; Vector algebra; Three-dimensional geometry; Probability'],
    ],
    practice: [['Daily practice problems', 'New-chapter problems on most days, with one day a week for Class 11 chapters.'], ['Weekly tests', 'A timed chapter test every week, with negative marking as in the real exam.'], ['Monthly tests', 'Part-syllabus papers that mix Class 11 and Class 12 chapters.']],
    faqs: [['My Class 11 chapters are weak. Can I still join?', 'Yes. One day each week goes to Class 11 revision. Share your marks when you enquire, so we can suggest where to begin.'], ['How do you handle board exams?', 'We practise full written answers in the weeks before boards, then return to JEE papers.'], ['When will the syllabus be finished?', 'The plan leaves the last months for full-length papers and revision. Exact dates are shared with your batch schedule.']],
  },
  'jee-dropper': {
    track: 'jee', dropper: true, price: 56000, original: 70000,
    subjects: [
      ['Physics', 'Taught in five blocks, so linked chapters from both years are revised together.', 'Mechanics: kinematics to rotation and gravitation; Heat: thermal properties, thermodynamics and kinetic theory; Waves: oscillations, sound and wave optics; Electricity and magnetism: electrostatics to alternating current; Modern physics, ray optics and electronic devices'],
      ['Chemistry', 'Begins with the numerical chapters that repay practice fastest.', 'Physical: mole concept, equilibrium, thermodynamics; Physical: solutions, electrochemistry, kinetics; Inorganic: periodicity, bonding, p-, d- and f-block; Inorganic: coordination compounds; Organic: principles, hydrocarbons and reaction mechanisms; Organic: oxygen and nitrogen compounds, biomolecules'],
      ['Mathematics', 'Built around the topics where last year’s marks were lost.', 'Algebra: quadratics, complex numbers, sequences; Algebra: binomial, permutations, matrices and determinants; Trigonometry and inverse functions; Coordinate geometry: lines, circles and conics; Calculus: limits to differential equations; Vectors and three-dimensional geometry; Statistics and probability'],
    ],
    practice: [['Daily practice problems', 'Longer mixed sheets that combine chapters, as the exam does.'], ['Weekly tests', 'Timed tests with a written error log after every paper.'], ['Monthly tests', 'Full-syllabus papers from early in the year, so there are no surprises at the end.']],
    faqs: [['How is this different from repeating Class 12?', 'There is no school, so classes run in the day and chapters from both years are taught together as blocks.'], ['Should I take a drop year?', 'It helps most when you know what went wrong and are ready to change it. Bring your last scorecard and we will give you an honest view.'], ['Will I start from basics?', 'Yes, each block begins from the fundamentals, then moves quickly to exam-level problems.']],
  },
  'neet-class-11': {
    track: 'neet', price: 48000, original: 60000,
    subjects: [
      ['Physics', 'Taught slowly, with the mathematics explained as it is needed.', 'Units and measurements; Motion in one and two dimensions; Laws of motion; Work, energy and power; Rotational motion; Gravitation; Properties of solids and liquids; Thermodynamics and kinetic theory; Oscillations and waves'],
      ['Chemistry', 'Mole concept and bonding first, since both appear everywhere afterwards.', 'Some basic concepts of chemistry; Structure of the atom; Classification of elements; Chemical bonding; Thermodynamics; Equilibrium; Redox reactions; Basic principles of organic chemistry; Hydrocarbons'],
      ['Botany', 'Read directly from NCERT, with diagrams redrawn in class.', 'The living world; Biological classification; Plant kingdom; Morphology of flowering plants; Anatomy of flowering plants; Cell: the unit of life; Cell cycle and cell division; Photosynthesis; Respiration in plants; Plant growth and development'],
      ['Zoology', 'Human physiology is taught as one connected story.', 'Animal kingdom; Structural organisation in animals; Biomolecules; Breathing and exchange of gases; Body fluids and circulation; Excretory products; Locomotion and movement; Neural control; Chemical coordination'],
    ],
    practice: [['Daily practice problems', 'NCERT-line questions in Biology and short numericals in Physics and Chemistry.'], ['Weekly tests', 'MCQ tests on OMR-style sheets, so filling bubbles becomes routine.'], ['Monthly tests', 'A cumulative paper across all four subjects.']],
    faqs: [['I find Physics difficult. Will I keep up?', 'Most NEET students start there. We begin from the basics and teach the mathematics along the way.'], ['Do I need books beyond NCERT?', 'For Biology, NCERT plus our question sets is the core. For Physics and Chemistry, our practice sheets add the problem-solving.'], ['Is Biology split into Botany and Zoology?', 'Yes. Each is taught as its own subject, as it is in the exam syllabus.']],
  },
  'neet-class-12': {
    track: 'neet', price: 52000, original: 65000,
    subjects: [
      ['Physics', 'Formula-based chapters are practised until they are quick and safe marks.', 'Electrostatics; Current electricity; Magnetic effects of current and magnetism; Electromagnetic induction and alternating current; Electromagnetic waves; Ray and wave optics; Dual nature of matter; Atoms and nuclei; Electronic devices'],
      ['Chemistry', 'Organic conversions and NCERT inorganic facts get regular short revision.', 'Solutions; Electrochemistry; Chemical kinetics; p-block elements; d- and f-block elements; Coordination compounds; Haloalkanes and haloarenes; Alcohols, phenols and ethers; Aldehydes, ketones and acids; Amines; Biomolecules'],
      ['Botany', 'Genetics is the priority, and gets the most class time.', 'Sexual reproduction in flowering plants; Principles of inheritance and variation; Molecular basis of inheritance; Microbes in human welfare; Organisms and populations; Ecosystem; Biodiversity and conservation'],
      ['Zoology', 'Reproduction, evolution and biotechnology, tied closely to NCERT diagrams.', 'Human reproduction; Reproductive health; Evolution; Human health and disease; Biotechnology: principles and processes; Biotechnology and its applications'],
    ],
    practice: [['Daily practice problems', 'Class 12 questions through the week, and a Class 11 Biology set every weekend.'], ['Weekly tests', 'Timed tests with attention to accuracy and negative marking.'], ['Monthly tests', 'Part-syllabus NEET-pattern papers covering both years.']],
    faqs: [['How is Class 11 revised during the year?', 'On a fixed schedule. Each month pairs new Class 12 chapters with a set from Class 11.'], ['How do I reduce negative marking?', 'After each test we sort errors into not known, misread and guessed. The fix for each is different.'], ['Can I join in the middle of the year?', 'It depends on the batch. Send an enquiry with your current progress and we will advise.']],
  },
  'neet-dropper': {
    track: 'neet', dropper: true, price: 56000, original: 70000,
    subjects: [
      ['Physics', 'The subject where repeaters usually gain most, so it gets daily practice.', 'Mechanics, gravitation and properties of matter; Heat and thermodynamics; Oscillations and waves; Electrostatics and current electricity; Magnetism, induction and alternating current; Optics; Modern physics and electronic devices'],
      ['Chemistry', 'Grouped by type, so similar question patterns are learnt together.', 'Physical numericals: mole concept to kinetics; Equilibrium and electrochemistry; Inorganic from NCERT: periodicity to coordination compounds; Organic basics and hydrocarbons; Organic reactions and named tests; Biomolecules'],
      ['Botany', 'A full second reading of NCERT, then question practice by page.', 'Diversity of the living world; Plant morphology and anatomy; Cell structure and division; Plant physiology; Reproduction in plants; Genetics and molecular biology; Ecology and environment'],
      ['Zoology', 'Physiology and reproduction first, for their weight and their reliability.', 'Animal kingdom and tissues; Human physiology: digestion to endocrine control; Human reproduction and reproductive health; Evolution; Human health and disease; Biotechnology'],
    ],
    practice: [['Daily practice problems', 'A mixed-subject sheet every day, with a strict time limit.'], ['Weekly tests', 'Tests that follow the block being taught, each with a personal error log.'], ['Monthly tests', 'Full-syllabus papers, sat at the same time of day as the real exam.']],
    faqs: [['I was close last year. Do I need the full course?', 'Often the missing marks are spread across many chapters. Share your scorecard and we will tell you whether a test series alone might be enough.'], ['Will classes be too basic for me?', 'Basics are covered quickly. Most of the class goes to problems and the traps repeaters tend to fall into.'], ['How do you help with motivation?', 'A mentor checks in through the year and reviews your test log with you, so small dips are caught early.']],
  },
  'foundation-class-6': {
    track: 'junior', price: 18000, original: 24000,
    subjects: [
      ['Mathematics', 'Patterns and puzzles first, rules second.', 'Number patterns; Lines and angles; Prime numbers and factors; Fractions; Integers; Perimeter and area; Symmetry and constructions; Reading data and graphs'],
      ['Science', 'Plenty to observe, sort and try at home.', 'Diversity in plants and animals; Food and nutrition; Magnets; Measurement and motion; Materials around us; Temperature; States of water; Separating mixtures; Earth and the night sky'],
      ['Mental Ability', 'Ten playful minutes at the start of class.', 'Number and letter series; Odd one out; Analogies; Simple coding; Mirror images'],
    ],
    practice: [['Practice worksheets', 'One colourful sheet a week that takes about half an hour.'], ['Weekly quizzes', 'Short and friendly, to find out what needs another look.'], ['Monthly tests', 'A gentle first experience of sitting a test.']],
    faqs: [['Is Class 6 too early for coaching?', 'For exam pressure, yes. For building confidence with numbers and science, it is a lovely time. We keep it light.'], ['How much homework will there be?', 'About one worksheet a week, so there is still time to play.'], ['Can parents see progress?', 'Yes. We share short updates after each monthly test.']],
  },
  'foundation-class-7': {
    track: 'junior', price: 19000, original: 25000,
    subjects: [
      ['Mathematics', 'From arithmetic to the first real algebra.', 'Arithmetic expressions; Integers; Fractions and decimals; Simple equations; Lines, angles and triangles; Ratio and percentage; Perimeter and area; Data handling'],
      ['Science', 'Every chapter begins with a question and an experiment.', 'Acids, bases and indicators; Electric circuits; Metals and non-metals; Physical and chemical changes; Heat transfer; Time and motion; Life processes in animals; Life processes in plants; Light'],
      ['Mental Ability', 'Clear, step-by-step reasoning.', 'Number series; Direction sense; Blood relations; Ranking and order; Completing figures'],
    ],
    practice: [['Practice worksheets', 'Two sheets a week, asking for full working as well as the answer.'], ['Weekly quizzes', 'Quick checks on the idea of the week.'], ['Monthly tests', 'Maths and Science together, reviewed question by question.']],
    faqs: [['My child makes careless mistakes. Will this help?', 'We ask for written working from the start, which is the surest way to catch them.'], ['Do you prepare students for olympiads?', 'The reasoning work gives a good base. Interested students can ask for extra problems.'], ['Which school boards do you follow?', 'The course is built on NCERT topics. Tell us your board when you enquire, so we can check the fit.']],
  },
  'foundation-class-8': {
    track: 'junior', price: 21000, original: 27000,
    subjects: [
      ['Mathematics', 'Algebra becomes a tool rather than a chapter.', 'Squares, cubes and roots; Exponents and powers; Rational numbers; Algebraic expressions and identities; Linear equations; Proportion; Quadrilaterals; Mensuration; Graphs'],
      ['Science', 'Explaining why, in complete sentences.', 'Cells and microorganisms; Health and disease; Force and pressure; Electricity and its effects; Light and mirrors; Particles of matter; Elements, compounds and mixtures; Reproduction and adolescence'],
      ['Mental Ability', 'The question styles used in scholarship exams.', 'Coding and decoding; Venn diagrams; Syllogisms; Clocks and calendars; Non-verbal reasoning'],
    ],
    practice: [['Practice worksheets', 'Chapter sheets with a set of harder problems for those who want them.'], ['Weekly tests', 'Twenty minutes, mixing this week with last month.'], ['Monthly tests', 'Longer papers that prepare students for Class 9.']],
    faqs: [['Why is Class 8 important?', 'Class 9 moves fast and assumes comfort with algebra. Class 8 is the best time to fix any gaps.'], ['What if my child has gaps from earlier classes?', 'We check at the start and give bridge worksheets where they are needed.'], ['Should we be thinking about JEE or NEET already?', 'Not yet. Strong Maths and Science keep both options open.']],
  },
  'foundation-class-9': {
    track: 'senior', price: 25000, original: 32000,
    subjects: [
      ['Mathematics', 'Proof and logic, taught patiently.', 'Number systems; Polynomials; Coordinate geometry; Linear equations in two variables; Lines, angles and triangles; Quadrilaterals; Circles; Heron’s formula; Surface areas and volumes; Statistics'],
      ['Physics', 'The first laws students will meet again in Class 11.', 'Motion; Force and laws of motion; Gravitation; Work and energy; Sound'],
      ['Chemistry', 'Seeing matter as particles.', 'Matter in our surroundings; Pure substances and mixtures; Atoms and molecules; Structure of the atom'],
      ['Biology', 'From cells to food on the table.', 'Cell: the unit of life; Tissues; Improvement in food resources'],
      ['Mental Ability', 'Reasoning for scholarship and talent exams.', 'Series and patterns; Logical deduction; Data interpretation; Spatial reasoning'],
    ],
    practice: [['Daily practice problems', 'Five to eight questions after each class.'], ['Weekly tests', 'One subject each week, in rotation.'], ['Monthly tests', 'A full paper with both objective and written questions.']],
    faqs: [['How different is Class 9 from Class 8?', 'Quite different. Science splits into Physics, Chemistry and Biology, and Maths begins to ask for proofs.'], ['Does this course help with Class 10 boards?', 'Yes. Many Class 10 chapters build directly on Class 9, so this is where board preparation begins.'], ['Are numericals covered in Physics?', 'Yes, from the first chapter. We also teach how to set out a solution.']],
  },
  'foundation-class-10': {
    track: 'senior', price: 28000, original: 35000,
    subjects: [
      ['Mathematics', 'The complete board syllabus, with answers written the way examiners want.', 'Real numbers; Polynomials; Pair of linear equations; Quadratic equations; Arithmetic progressions; Triangles; Coordinate geometry; Trigonometry and its applications; Circles; Surface areas and volumes; Statistics and probability'],
      ['Physics', 'Ray diagrams and circuits, drawn until they are second nature.', 'Light: reflection and refraction; The human eye; Electricity; Magnetic effects of electric current'],
      ['Chemistry', 'Balanced equations and clear reasoning.', 'Chemical reactions and equations; Acids, bases and salts; Metals and non-metals; Carbon and its compounds'],
      ['Biology', 'Labelled diagrams and precise vocabulary.', 'Life processes; Control and coordination; How organisms reproduce; Heredity; Our environment'],
      ['Mental Ability', 'A taste of the reasoning used in entrance exams.', 'Logical reasoning; Data sufficiency; Number puzzles; Pattern recognition'],
    ],
    practice: [['Daily practice problems', 'Board-style questions, with a weekly challenge from Class 11 topics.'], ['Weekly tests', 'Written chapter tests, marked with feedback.'], ['Monthly tests', 'Board-pattern papers against the clock.']],
    faqs: [['Is this course only for boards?', 'Boards come first. We add a short introduction to Class 11 topics for students considering JEE or NEET.'], ['Will you help us choose a stream?', 'Yes. Towards the end of the year, we talk to students and parents about strengths, interests and options.'], ['Are sample papers included?', 'Yes. Board-pattern papers are practised and discussed in the months before the exam.']],
  },
};

const classes = {
  jee: ['Teachers solve problems with you step by step, and you can stop them to ask.', 'Full-chapter problem sessions before each major test.', 'Bring the questions you are stuck on and work through the method together.', 'Concept lectures by chapter, to watch before class or when revising.', 'Missed a class? Watch it again, or replay the part that moved too fast.'],
  neet: ['Teachers read NCERT with you, draw each diagram and pause for questions.', 'Quick passes through Biology facts and Chemistry reactions before tests.', 'Dedicated time for doubts, especially Physics numericals.', 'Chapter lectures for a second hearing of dense Biology topics.', 'Every class can be watched again while you complete your notes.'],
  junior: ['Small, friendly classes with questions, drawing and quick activities.', 'A relaxed recap before each monthly test.', 'A regular slot where no question is too simple.', 'Short videos that explain one idea at a time.', 'Families can replay a class together at home.'],
  senior: ['Concepts explained on the board, with students solving as they go.', 'Chapter revision before school exams and monthly tests.', 'Help with homework, numericals and written answers.', 'Chapter lectures for Maths and Science, to use when revising.', 'Watch a missed class before the next one.'],
};
const classTitles: ['live' | 'recorded', string][] = [['live', 'Live interactive classes'], ['live', 'Revision sessions'], ['live', 'Doubt-solving sessions'], ['recorded', 'Recorded lectures'], ['recorded', 'Class recordings']];

const support = {
  jee: [['Doubt-solving support', 'Ask after class or in a doubt session. We explain the method, so the next question is yours to solve.'], ['Performance tracking', 'See marks by subject and chapter after each test, along with speed and accuracy.'], ['Mentor check-ins', 'A mentor helps you adjust the plan when school and JEE pull in different directions.']],
  neet: [['Doubt-solving support', 'Quick answers for NCERT facts, and patient ones for Physics.'], ['Performance tracking', 'See what you lost to errors and what you lost to gaps, subject by subject.'], ['Mentor check-ins', 'A mentor reviews your error log and sets the next fortnight’s priorities.']],
  junior: [['Doubt-solving support', 'Teachers stay back after class for anyone who needs another explanation.'], ['Performance tracking', 'Simple updates for parents: what is going well, and what to practise.'], ['Parent meetings', 'Talk to the teacher directly whenever you have a concern.']],
  senior: [['Doubt-solving support', 'Regular doubt sessions, and help in the week before school exams.'], ['Performance tracking', 'Chapter-wise marks after each test, shared with students and parents.'], ['Stream guidance', 'Honest advice about subjects and careers when the time comes.']],
};

const pairs = (rows: string[][]) => rows.map(([title, text]) => ({ title, text }));

function timetable(d: Detail) {
  const batch = (name: string, days: string, timing: string, mode: string) => ({ name, starts: 'To be announced', days, timing, mode });
  if (d.dropper) return {
    batches: [batch('Morning batch', 'Monday to Saturday', '8:30 am to 1:30 pm', 'Classroom'), batch('Online batch', 'Monday to Saturday', '9:00 am to 1:00 pm', 'Online')],
    schedule: [{ day: 'Monday to Friday', time: '8:30 am to 1:30 pm', detail: 'Three subject classes with problem solving' }, { day: 'Monday to Friday', time: '3:00 pm to 5:00 pm', detail: 'Supervised practice and doubts' }, { day: 'Saturday', time: '9:00 am to 1:00 pm', detail: 'Test, then discussion of the paper' }],
  };
  if (d.track === 'junior') return {
    batches: [batch('Evening batch', 'Monday, Wednesday, Friday', '5:00 pm to 6:30 pm', 'Classroom'), batch('Weekend batch', 'Saturday and Sunday', '10:00 am to 12:00 pm', 'Online')],
    schedule: [{ day: 'Monday', time: '5:00 pm to 6:30 pm', detail: 'Mathematics and Mental Ability' }, { day: 'Wednesday', time: '5:00 pm to 6:30 pm', detail: 'Science' }, { day: 'Friday', time: '5:00 pm to 6:30 pm', detail: 'Practice, quiz and doubts' }],
  };
  if (d.track === 'senior') return {
    batches: [batch('Evening batch', 'Monday to Friday', '5:00 pm to 7:00 pm', 'Classroom'), batch('Weekend batch', 'Saturday and Sunday', '9:00 am to 1:00 pm', 'Online')],
    schedule: [{ day: 'Monday, Wednesday', time: '5:00 pm to 7:00 pm', detail: 'Mathematics and Mental Ability' }, { day: 'Tuesday, Thursday', time: '5:00 pm to 7:00 pm', detail: 'Physics, Chemistry and Biology' }, { day: 'Friday', time: '5:00 pm to 7:00 pm', detail: 'Weekly test and doubts' }],
  };
  const bio = d.track === 'neet';
  return {
    batches: [batch('Evening batch', 'Monday to Friday', '4:30 pm to 7:30 pm', 'Classroom'), batch('Weekend batch', 'Saturday and Sunday', '9:00 am to 2:00 pm', 'Online')],
    schedule: [{ day: 'Monday, Wednesday', time: '4:30 pm to 7:30 pm', detail: bio ? 'Botany and Physics' : 'Physics and Mathematics' }, { day: 'Tuesday, Thursday', time: '4:30 pm to 7:30 pm', detail: bio ? 'Zoology and Chemistry' : 'Chemistry and Mathematics' }, { day: 'Friday', time: '4:30 pm to 7:30 pm', detail: 'Problem solving and doubts' }, { day: 'Saturday', time: '10:00 am to 1:00 pm', detail: 'Weekly test and discussion' }],
  };
}

const hundred = (n: number) => Math.ceil(n / 100) * 100;

export const courseDetails = Object.fromEntries(Object.entries(details).map(([slug, d]) => [slug, {
  subjects: d.subjects.map(([s]) => s),
  syllabus: d.subjects.map(([subject, focus, topics]) => ({ subject, focus, topics: list(topics) })),
  pricing: {
    price: d.price, originalPrice: d.original, isDemo: true,
    note: 'Demo fees, shown for layout only. Our team will confirm the actual fee.',
    plans: [
      { name: 'Pay in full', amount: d.price, unit: 'one payment', detail: 'The simplest option, paid at admission.' },
      { name: 'Two instalments', amount: hundred(d.price / 2), unit: 'twice', detail: 'Half at admission and half midway through the year.' },
      { name: 'Monthly', amount: hundred((d.price * 1.05) / 10), unit: 'for 10 months', detail: 'Smaller payments spread across the year.' },
    ],
  },
  classes: classTitles.map(([kind, title], i) => ({ kind, title, text: classes[d.track][i], isAvailable: true })),
  practice: pairs(d.practice),
  support: pairs(support[d.track]),
  ...timetable(d),
  scheduleIsDemo: true,
  faqs: d.faqs.map(([question, answer]) => ({ question, answer })),
}]));

const demoFaculty = (subject: string, bio: string, order: number) => ({
  name: 'Faculty name', subject, qualification: 'Qualification to be added', experience: 'Experience to be added', bio, order, isDemo: true,
});
export const faculty = [
  demoFaculty('Physics', 'Starts with a question, draws the situation, and only then reaches for a formula.', 1),
  demoFaculty('Chemistry', 'Connects reactions to reasons, so there is less to memorise and more to understand.', 2),
  demoFaculty('Mathematics', 'Solves each problem in two ways, and asks students which one they would choose.', 3),
  demoFaculty('Botany', 'Teaches from NCERT with the book open, one diagram at a time.', 4),
  demoFaculty('Zoology', 'Explains the human body as one story, from breathing to the beating heart.', 5),
  demoFaculty('Science', 'Believes every chapter should begin with something students can see or try.', 6),
  demoFaculty('Biology', 'Helps Class 9 and 10 students write answers that are short, precise and complete.', 7),
  demoFaculty('Mental Ability', 'Turns reasoning into a game, then shows the logic behind it.', 8),
];
