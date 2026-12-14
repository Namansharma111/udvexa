/** Course card details and extra page content. Dates, timings and fees are demo values, marked as such on the website. */
interface Card { target: string; start: string; end: string; schedule: string; fee: number; badge?: string; objectives: string[] }

export const courseCards: Record<string, Card> = {
  'jee-class-11': { target: 'Target 2029', start: 'April 2027', end: 'March 2029', schedule: 'Mon to Fri, 3 hrs', fee: 500, badge: 'Popular', objectives: ['Finish the Class 11 syllabus at JEE Main level', 'Meet JEE Advanced problems chapter by chapter', 'Keep school marks strong along the way'] },
  'jee-class-12': { target: 'Target 2028', start: 'April 2027', end: 'March 2028', schedule: 'Mon to Fri, 3 hrs', fee: 500, objectives: ['Complete Class 12 with time left to revise', 'Keep Class 11 chapters fresh all year', 'Be ready for boards and JEE in the same season'] },
  'jee-dropper': { target: 'Target 2028', start: 'June 2027', end: 'April 2028', schedule: 'Mon to Sat, 5 hrs', fee: 1000, objectives: ['Find out where last year’s marks were lost', 'Cover both years again in linked blocks', 'Sit full-length papers early and often'] },
  'neet-class-11': { target: 'Target 2029', start: 'April 2027', end: 'April 2029', schedule: 'Mon to Fri, 3 hrs', fee: 500, badge: 'Popular', objectives: ['Read NCERT Biology closely, line by line', 'Make Physics numericals comfortable', 'Build the habit of accurate MCQ practice'] },
  'neet-class-12': { target: 'Target 2028', start: 'April 2027', end: 'April 2028', schedule: 'Mon to Fri, 3 hrs', fee: 500, objectives: ['Finish Class 12 and revise Class 11 together', 'Cut down negative marking', 'Prepare for boards without pausing NEET work'] },
  'neet-dropper': { target: 'Target 2028', start: 'June 2027', end: 'April 2028', schedule: 'Mon to Sat, 5 hrs', fee: 1000, objectives: ['Turn Physics from a weakness into safe marks', 'Read NCERT twice, then question yourself on it', 'Practise full papers at exam time of day'] },
  'foundation-class-6': { target: 'Session 2027–28', start: 'April 2027', end: 'February 2028', schedule: 'Mon, Wed, Fri, 1.5 hrs', fee: 300, objectives: ['Enjoy numbers, patterns and puzzles', 'Learn science by looking and trying', 'Feel at ease asking questions'] },
  'foundation-class-7': { target: 'Session 2027–28', start: 'April 2027', end: 'February 2028', schedule: 'Mon, Wed, Fri, 1.5 hrs', fee: 300, objectives: ['Move confidently from arithmetic to algebra', 'Write full working, not only answers', 'Connect each science chapter to an experiment'] },
  'foundation-class-8': { target: 'Session 2027–28', start: 'April 2027', end: 'March 2028', schedule: 'Mon, Wed, Fri, 1.5 hrs', fee: 300, objectives: ['Close every gap before Class 9 begins', 'Use algebra as an everyday tool', 'Explain science in complete sentences'] },
  'foundation-class-9': { target: 'Session 2027–28', start: 'April 2027', end: 'March 2028', schedule: 'Mon to Fri, 2 hrs', fee: 400, objectives: ['Understand proofs and geometry properly', 'Handle Physics numericals from day one', 'Lay the groundwork for Class 10 boards'] },
  'foundation-class-10': { target: 'Boards 2028', start: 'April 2027', end: 'February 2028', schedule: 'Mon to Fri, 2 hrs', fee: 400, badge: 'Popular', objectives: ['Complete the board syllabus early', 'Write answers the way examiners want them', 'Choose a stream for Class 11 with confidence'] },
};

type Row = { kind: 'material' | 'test'; title: string; text: string };
const row = (kind: Row['kind'], title: string, text: string): Row => ({ kind, title, text });

/** Added to the practice rows each course already has. */
export function extraPractice(slug: string): Row[] {
  if (slug.startsWith('jee')) return [row('material', 'Formula and revision sheets', 'One page for each chapter, made for the week before a test.'), row('test', 'Chapter tests', 'A check at the end of every chapter, before the next one starts.')];
  if (slug.startsWith('neet')) return [row('material', 'NCERT revision sheets', 'Diagrams, terms and reactions from each chapter, ready to self-test.'), row('test', 'Chapter tests', 'MCQs on each chapter, written from the NCERT text.')];
  return [row('material', 'Revision sheets', 'Short summaries to read before school exams.'), row('test', 'Chapter checks', 'A few questions at the end of each chapter.')];
}
