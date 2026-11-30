import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ExamType,
  ItemType,
  LeaderboardEntry,
  POINTS_PER_CHAPTER,
  POINTS_PER_UPLOAD,
  StudyMaterial,
  VALIDATION_LIMITS,
} from '../types/study';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function sanitizeSlug(val: string, maxLen: number): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .slice(0, maxLen);
}

function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function subscribeToMaterials(
  onData: (items: StudyMaterial[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'materials';
  const q = query(
    collection(db, path),
    where('examType', 'in', ['Christmas', 'Model', 'Public']),
    limit(400)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: StudyMaterial[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          subjectId: String(data.subjectId || ''),
          chapterId: String(data.chapterId || ''),
          examType: (data.examType as ExamType) || 'Public',
          itemType: (data.itemType as ItemType) || 'pyq',
          title: String(data.title || ''),
          content: String(data.content || ''),
          answer: String(data.answer || ''),
          year: String(data.year || ''),
          marks: typeof data.marks === 'number' ? data.marks : 0,
          imageDataUrl: String(data.imageDataUrl || ''),
          linkUrl: String(data.linkUrl || ''),
          authorId: String(data.authorId || ''),
          authorName: String(data.authorName || 'Student'),
          upvotes: typeof data.upvotes === 'number' ? data.upvotes : 0,
          upvotedBy: Array.isArray(data.upvotedBy) ? data.upvotedBy.map(String) : [],
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export function subscribeToLeaderboard(
  onData: (entries: LeaderboardEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'leaderboard';
  const q = query(
    collection(db, path),
    where('points', '>=', 0),
    orderBy('points', 'desc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: LeaderboardEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Student'),
          points: typeof data.points === 'number' ? data.points : 0,
          studiedCount: typeof data.studiedCount === 'number' ? data.studiedCount : 0,
          pyqsCount: typeof data.pyqsCount === 'number' ? data.pyqsCount : 0,
          studiedChapterIds: Array.isArray(data.studiedChapterIds)
            ? data.studiedChapterIds.map(String)
            : [],
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      onData(entries);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export interface MaterialPayloadInput {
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
}

function normalizeMaterialInput(input: MaterialPayloadInput) {
  const title = sanitizeText(input.title, VALIDATION_LIMITS.TITLE_MAX);
  if (title.length < VALIDATION_LIMITS.TITLE_MIN) {
    throw new Error(`Title must be at least ${VALIDATION_LIMITS.TITLE_MIN} characters.`);
  }

  const authorName =
    sanitizeText(input.authorName, VALIDATION_LIMITS.AUTHOR_NAME_MAX) || 'Student';

  const linkUrl = sanitizeText(input.linkUrl, VALIDATION_LIMITS.LINK_URL_MAX);
  if (linkUrl && !/^https?:\/\/.+/i.test(linkUrl)) {
    throw new Error('Link URL must start with http:// or https://');
  }

  const imageDataUrl = input.imageDataUrl.trim();
  if (imageDataUrl.length > VALIDATION_LIMITS.IMAGE_DATA_URL_MAX) {
    throw new Error('Uploaded image exceeds maximum size limit.');
  }
  if (
    imageDataUrl &&
    !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(imageDataUrl)
  ) {
    throw new Error('Invalid image format. Use JPG, PNG, or WebP.');
  }

  const marks = Math.min(
    VALIDATION_LIMITS.MARKS_MAX,
    Math.max(VALIDATION_LIMITS.MARKS_MIN, Math.round(Number(input.marks) || 0))
  );

  return {
    subjectId: sanitizeSlug(input.subjectId, 50),
    chapterId: sanitizeSlug(input.chapterId, 80),
    examType: input.examType,
    itemType: input.itemType,
    title,
    content: sanitizeText(input.content, VALIDATION_LIMITS.CONTENT_MAX),
    answer: sanitizeText(input.answer, VALIDATION_LIMITS.ANSWER_MAX),
    year: sanitizeText(input.year, VALIDATION_LIMITS.YEAR_MAX),
    marks,
    imageDataUrl,
    linkUrl,
    authorId: input.authorId,
    authorName,
  };
}

export async function createMaterial(input: MaterialPayloadInput): Promise<string> {
  const newRef = doc(collection(db, 'materials'));
  const path = `materials/${newRef.id}`;
  const clean = normalizeMaterialInput(input);

  try {
    await setDoc(newRef, {
      ...clean,
      upvotes: 0,
      upvotedBy: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMaterial(
  materialId: string,
  input: Omit<MaterialPayloadInput, 'authorId'>
): Promise<void> {
  const path = `materials/${materialId}`;
  const docRef = doc(db, 'materials', materialId);
  const clean = normalizeMaterialInput({ ...input, authorId: 'placeholder' });

  try {
    await updateDoc(docRef, {
      subjectId: clean.subjectId,
      chapterId: clean.chapterId,
      examType: clean.examType,
      itemType: clean.itemType,
      title: clean.title,
      content: clean.content,
      answer: clean.answer,
      year: clean.year,
      marks: clean.marks,
      imageDataUrl: clean.imageDataUrl,
      linkUrl: clean.linkUrl,
      authorName: clean.authorName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMaterial(materialId: string): Promise<void> {
  const path = `materials/${materialId}`;
  try {
    await deleteDoc(doc(db, 'materials', materialId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleUpvoteMaterial(
  material: StudyMaterial,
  userId: string
): Promise<void> {
  const path = `materials/${material.id}`;
  const docRef = doc(db, 'materials', material.id);
  const alreadyUpvoted = material.upvotedBy.includes(userId);

  const nextUpvotedBy = alreadyUpvoted
    ? material.upvotedBy.filter((id) => id !== userId)
    : [...material.upvotedBy.slice(0, VALIDATION_LIMITS.UPVOTED_BY_MAX - 1), userId];

  try {
    await updateDoc(docRef, {
      upvotedBy: nextUpvotedBy,
      upvotes: nextUpvotedBy.length,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncLeaderboardProfile(params: {
  uid: string;
  displayName: string;
  studiedChapterIds: string[];
  pyqsCount: number;
}): Promise<void> {
  const path = `leaderboard/${params.uid}`;
  const docRef = doc(db, 'leaderboard', params.uid);

  const cleanName =
    sanitizeText(params.displayName, VALIDATION_LIMITS.AUTHOR_NAME_MAX) || 'Student';
  const cleanChapters = Array.from(new Set(params.studiedChapterIds)).slice(
    0,
    VALIDATION_LIMITS.STUDIED_CHAPTERS_MAX
  );
  const pyqsCount = Math.max(0, Math.min(5000, Math.round(params.pyqsCount)));
  const studiedCount = cleanChapters.length;
  const points = studiedCount * POINTS_PER_CHAPTER + pyqsCount * POINTS_PER_UPLOAD;

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        uid: params.uid,
        displayName: cleanName,
        points,
        studiedCount,
        pyqsCount,
        studiedChapterIds: cleanChapters,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        displayName: cleanName,
        points,
        studiedCount,
        pyqsCount,
        studiedChapterIds: cleanChapters,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
