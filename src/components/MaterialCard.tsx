import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { ALL_CHAPTERS_MAP } from '../data/curriculum';
import { StudyMaterial } from '../types/study';

interface MaterialCardProps {
  item: StudyMaterial;
  currentUserId: string | null;
  showChapterContext?: boolean;
  onToggleUpvote: (item: StudyMaterial) => void;
  onEdit: (item: StudyMaterial) => void;
  onDelete: (item: StudyMaterial) => Promise<void>;
}

const ITEM_TYPE_LABEL: Record<StudyMaterial['itemType'], string> = {
  pyq: 'PYQ',
  note: 'Study Note',
  image: 'Paper Snapshot',
  link: 'Resource Link',
};

const EXAM_ACCENT_TEXT: Record<StudyMaterial['examType'], string> = {
  Christmas: 'text-teal-700 font-semibold',
  Model: 'text-amber-700 font-semibold',
  Public: 'text-blue-700 font-semibold',
};

export const MaterialCard: React.FC<MaterialCardProps> = ({
  item,
  currentUserId,
  showChapterContext = false,
  onToggleUpvote,
  onEdit,
  onDelete,
}) => {
  const [showAnswer, setShowAnswer] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [zoomImage, setZoomImage] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const isAuthor = Boolean(currentUserId && item.authorId === currentUserId);
  const hasUpvoted = Boolean(currentUserId && item.upvotedBy.includes(currentUserId));
  const chapterMeta = ALL_CHAPTERS_MAP.get(item.chapterId);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(item);
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 transition-colors hover:border-slate-300">
      {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={EXAM_ACCENT_TEXT[item.examType]}>
            {item.examType} Exam
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-700">
            {ITEM_TYPE_LABEL[item.itemType]}
          </span>
          {item.year && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-600">{item.year}</span>
            </>
          )}
          {item.marks > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-600">
                {item.marks} {item.marks === 1 ? 'Mark' : 'Marks'}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>by {item.authorName}</span>
        </div>

        {showChapterContext && chapterMeta && (
          <span className="text-xs text-slate-500 truncate max-w-xs">
            {chapterMeta.subject.shortName} · Ch. {chapterMeta.chapter.number}
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="mt-2.5 text-base font-semibold text-slate-900 leading-snug">
        {item.title}
      </h3>

      {/* Body Content */}
      {item.content && (
        <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
          {item.content}
        </p>
      )}

      {/* Uploaded Image Snapshot */}
      {item.imageDataUrl && !imgFailed && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setZoomImage(true)}
            className="group relative block w-full sm:max-w-md overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <img
              src={item.imageDataUrl}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full max-h-64 object-contain bg-slate-50"
            />
            <span className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border-t border-slate-200 bg-white group-hover:text-blue-700">
              <ImageIcon className="w-3.5 h-3.5" />
              Tap to enlarge image
            </span>
          </button>
        </div>
      )}

      {item.imageDataUrl && imgFailed && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
          <ImageIcon className="w-4 h-4 text-slate-400 shrink-0" />
          <span>Snapshot preview unavailable for {item.title}</span>
        </div>
      )}

      {/* External Study Link */}
      {item.linkUrl && (
        <div className="mt-3">
          <a
            href={item.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-blue-700 hover:bg-blue-50 hover:border-blue-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate max-w-[240px] sm:max-w-md">{item.linkUrl}</span>
          </a>
        </div>
      )}

      {/* Collapsible Answer / Solution */}
      {item.answer && (
        <div className="mt-4 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowAnswer((prev) => !prev)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 -ml-3 rounded-lg text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors"
          >
            {showAnswer ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Hide Answer / Key Points
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                Show Answer / Key Points
              </>
            )}
          </button>
          {showAnswer && (
            <div className="mt-2 rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {item.answer}
            </div>
          )}
        </div>
      )}

      {/* Action Footer */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggleUpvote(item)}
          className={`inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            hasUpvoted
              ? 'bg-blue-50 text-blue-700 border border-blue-200'
              : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          <ThumbsUp className="w-3.5 h-3.5" />
          <span>Helpful</span>
          <span className="font-mono tabular-nums">{item.upvotes}</span>
        </button>

        {isAuthor && (
          <div className="flex items-center gap-2">
            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-50 whitespace-nowrap"
                >
                  {deleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Image Lightbox */}
      {zoomImage && item.imageDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomImage(false)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-xl overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <p className="text-sm font-semibold text-slate-900 truncate pr-4">
                {item.title}
              </p>
              <button
                type="button"
                onClick={() => setZoomImage(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                aria-label="Close image preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 bg-slate-100 flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={item.imageDataUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
