export type ExamType = 'Christmas' | 'Model' | 'Public';
export type ItemType = 'pyq' | 'note' | 'image' | 'link';
export type NavTab = 'subjects' | 'bank' | 'leaderboard' | 'progress';

export interface ChapterItem {
  id: string;
  number: number;
  title: string;
  unit?: string;
}

export interface SubjectItem {
  id: string;
  number: number;
  name: string;
  shortName: string;
  accentHex: string;
  chapters: ChapterItem[];
}

export interface StudyMaterial {
  id: string;
  subjectId: string;
  chapterId: string;
  examType: ExamType;
  itemType: ItemType;
  title: string;
  content: string;
  answer: string;
  year: string;
  marks: number;
  imageDataUrl: string;
  linkUrl: string;
  authorId: string;
  authorName: string;
  upvotes: number;
  upvotedBy: string[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  points: number;
  studiedCount: number;
  pyqsCount: number;
  studiedChapterIds: string[];
  updatedAtMs: number;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  TITLE_MIN: 2,
  TITLE_MAX: 160,
  CONTENT_MAX: 8000,
  ANSWER_MAX: 8000,
  YEAR_MAX: 20,
  MARKS_MIN: 0,
  MARKS_MAX: 100,
  IMAGE_DATA_URL_MAX: 450000,
  LINK_URL_MAX: 500,
  AUTHOR_NAME_MIN: 1,
  AUTHOR_NAME_MAX: 40,
  STUDIED_CHAPTERS_MAX: 100,
  UPVOTED_BY_MAX: 500,
} as const;

export const POINTS_PER_CHAPTER = 10;
export const POINTS_PER_UPLOAD = 15;
