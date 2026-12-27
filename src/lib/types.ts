export type Level = "elementary" | "secondary";

export type CourseRef = {
  slug: string;
  label: string; // "Grade 4 · Mathematics", "MTH1W Mathematics"
  name: string;
  code: string | null; // secondary course code, e.g. MTH1W
  grade: string | null; // "4", "9", "Kindergarten"…
  sourceUrl: string;
  count: number; // expectations available digitally; 0 = PDF only
};

export type Subject = {
  slug: string;
  title: string;
  level: Level;
  year: number | null;
  sourceUrl: string;
  courses: CourseRef[];
};

export type Index = { generatedAt: string; subjects: Subject[] };

export type Expectation = { code: string; title: string; html: string; text: string };
export type Overall = Expectation & { specifics: Expectation[] };
export type Strand = { letter: string; title: string; describer: string; overall: Overall[] };

export type Course = CourseRef & {
  subject: string;
  subjectTitle: string;
  level: Level;
  strands: Strand[];
};

/** courses: [key "subject/course", label, grade]; rows: [course index, code, text]; pdfOnly: [subject, label, grade, official page] */
export type SearchIndex = {
  courses: [string, string, string | null][];
  rows: [number, string, string][];
  pdfOnly: [string, string, string | null, string][];
};
