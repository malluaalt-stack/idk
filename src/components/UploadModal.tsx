import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import {
  ExamType,
  ItemType,
  StudyMaterial,
  VALIDATION_LIMITS,
} from '../types/study';
import { compressImageToDataUrl } from '../utils/imageCompress';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSubjectId: string;
  defaultChapterId: string;
  defaultExamType: ExamType;
  defaultAuthorName: string;
  editingItem: StudyMaterial | null;
  onSubmit: (payload: {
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
    authorName: string;
  }) => Promise<void>;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  defaultSubjectId,
  defaultChapterId,
  defaultExamType,
  defaultAuthorName,
  editingItem,
  onSubmit,
}) => {
  const [subjectId, setSubjectId] = useState(defaultSubjectId);
  const [chapterId, setChapterId] = useState(defaultChapterId);
  const [examType, setExamType] = useState<ExamType>(defaultExamType);
  const [itemType, setItemType] = useState<ItemType>('pyq');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [answer, setAnswer] = useState('');
  const [year, setYear] = useState('2024');
  const [marks, setMarks] = useState<string>('4');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [compressing, setCompressing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setSubjectId(editingItem.subjectId);
      setChapterId(editingItem.chapterId);
      setExamType(editingItem.examType);
      setItemType(editingItem.itemType);
      setTitle(editingItem.title);
      setContent(editingItem.content);
      setAnswer(editingItem.answer);
      setYear(editingItem.year);
      setMarks(editingItem.marks > 0 ? String(editingItem.marks) : '');
      setImageDataUrl(editingItem.imageDataUrl);
      setLinkUrl(editingItem.linkUrl);
      setAuthorName(editingItem.authorName || defaultAuthorName);
    } else {
      setSubjectId(defaultSubjectId);
      setChapterId(defaultChapterId);
      setExamType(defaultExamType);
      setItemType('pyq');
      setTitle('');
      setContent('');
      setAnswer('');
      setYear('2024');
      setMarks('4');
      setImageDataUrl('');
      setLinkUrl('');
      setAuthorName(defaultAuthorName);
    }
    setErrorMsg('');
  }, [
    isOpen,
    editingItem,
    defaultSubjectId,
    defaultChapterId,
    defaultExamType,
    defaultAuthorName,
  ]);

  if (!isOpen) return null;

  const selectedSubject =
    SUBJECTS.find((s) => s.id === subjectId) || SUBJECTS[0];

  const handleSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    const subj = SUBJECTS.find((s) => s.id === nextSubjectId);
    if (subj && subj.chapters.length > 0) {
      setChapterId(subj.chapters[0].id);
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setCompressing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
      if (itemType === 'pyq' && !content && !title) {
        setItemType('image');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to process image.'
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanTitle = title.trim();
    if (cleanTitle.length < VALIDATION_LIMITS.TITLE_MIN) {
      setErrorMsg('Please enter a short title or question heading.');
      return;
    }

    const cleanAuthor = authorName.trim();
    if (!cleanAuthor) {
      setErrorMsg('Please enter your name for attribution.');
      return;
    }

    const cleanLink = linkUrl.trim();
    if (cleanLink && !/^https?:\/\/.+/i.test(cleanLink)) {
      setErrorMsg('Resource link must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        subjectId,
        chapterId,
        examType,
        itemType,
        title: cleanTitle,
        content: content.trim(),
        answer: answer.trim(),
        year: year.trim(),
        marks: marks ? Math.max(0, Math.min(100, Number(marks) || 0)) : 0,
        imageDataUrl,
        linkUrl: cleanLink,
        authorName: cleanAuthor,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save study material.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag affordance on mobile */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingItem ? 'Edit Study Material' : 'Add PYQ or Study Material'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Shared with all friends · Earns +15 leaderboard points
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Subject & Chapter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-700"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.number}. {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Chapter
              </label>
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-700"
              >
                {selectedSubject.chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.unit ? `${ch.unit} — ` : ''}
                    {ch.number}. {ch.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Exam Target & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Exam Category
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['Christmas', 'Model', 'Public'] as ExamType[]).map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setExamType(ex)}
                    className={`min-h-[38px] px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      examType === ex
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Material Type
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    ['pyq', 'PYQ'],
                    ['note', 'Notes'],
                    ['image', 'Photo'],
                    ['link', 'Link'],
                  ] as [ItemType, string][]
                ).map(([typeKey, label]) => (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => setItemType(typeKey)}
                    className={`min-h-[38px] px-1.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      itemType === typeKey
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Title / Question Heading *
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {title.length}/{VALIDATION_LIMITS.TITLE_MAX}
              </span>
            </div>
            <input
              type="text"
              required
              maxLength={VALIDATION_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Distinguish between Receipts & Payments A/c and Income & Expenditure A/c"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
            />
          </div>

          {/* Year, Marks, Your Name */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Exam Year
              </label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.YEAR_MAX}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2024"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Marks
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                placeholder="4"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Your Name *
              </label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.AUTHOR_NAME_MAX}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your name"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          {/* Question Details / Study Note */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Full Question / Notes Content
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {content.length}/{VALIDATION_LIMITS.CONTENT_MAX}
              </span>
            </div>
            <textarea
              rows={4}
              maxLength={VALIDATION_LIMITS.CONTENT_MAX}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the full question, sub-questions, formulas, or short revision notes..."
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
            />
          </div>

          {/* Answer / Solution */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Answer / Marking Key (Optional, collapsible for self-testing)
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {answer.length}/{VALIDATION_LIMITS.ANSWER_MAX}
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={VALIDATION_LIMITS.ANSWER_MAX}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Add key points, journal entry solution, or hint..."
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
            />
          </div>

          {/* Photo Upload + External Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Question Paper Photo / Note Snapshot
              </span>
              <label className="flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 shrink-0" />
                <span>
                  {compressing
                    ? 'Optimizing image...'
                    : imageDataUrl
                    ? 'Replace Photo'
                    : 'Upload Photo (Mobile / PC)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />
              </label>
              {imageDataUrl && (
                <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <img
                    src={imageDataUrl}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    className="h-12 w-16 object-cover rounded border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setImageDataUrl('')}
                    className="min-h-[36px] px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                External PDF / Video Link (Optional)
              </label>
              <input
                type="url"
                maxLength={VALIDATION_LIMITS.LINK_URL_MAX}
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
            >
              {submitting
                ? 'Saving...'
                : editingItem
                ? 'Save Changes'
                : 'Publish to Vault'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
