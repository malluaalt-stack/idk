import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { SUBJECTS, TOTAL_CHAPTERS_COUNT } from '../data/curriculum';
import { StudyMaterial } from '../types/study';

interface ProgressViewProps {
  materials: StudyMaterial[];
  studiedChapterIds: string[];
  onToggleChapterStudied: (chapterId: string) => void;
  onSelectChapter: (subjectId: string, chapterId: string) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  materials,
  studiedChapterIds,
  onToggleChapterStudied,
  onSelectChapter,
}) => {
  const studiedSet = new Set(studiedChapterIds);
  const overallPercent = Math.round(
    (studiedSet.size / TOTAL_CHAPTERS_COUNT) * 100
  );

  const christmasCount = materials.filter((m) => m.examType === 'Christmas').length;
  const modelCount = materials.filter((m) => m.examType === 'Model').length;
  const publicCount = materials.filter((m) => m.examType === 'Public').length;

  return (
    <div className="space-y-6">
      {/* Overall KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Chapters Studied</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {studiedSet.size}/{TOTAL_CHAPTERS_COUNT}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {overallPercent}% complete
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-teal-700">Christmas Exam</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {christmasCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">PYQs & notes added</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-amber-700">Model Exam</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {modelCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">PYQs & notes added</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-blue-700">Public Exam</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {publicCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">PYQs & notes added</p>
        </div>
      </div>

      {/* Subject Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SUBJECTS.map((subject) => {
          const subjectStudied = subject.chapters.filter((ch) =>
            studiedSet.has(ch.id)
          ).length;
          const pct = Math.round(
            (subjectStudied / subject.chapters.length) * 100
          );
          const subjectMaterials = materials.filter(
            (m) => m.subjectId === subject.id
          ).length;

          return (
            <section
              key={subject.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {subject.number}. {subject.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                    {subjectStudied}/{subject.chapters.length} studied · {subjectMaterials} uploads
                  </p>
                </div>
                <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                  {pct}%
                </span>
              </div>

              <div className="mt-3 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: subject.accentHex,
                  }}
                />
              </div>

              <ul className="mt-4 divide-y divide-slate-100 max-h-64 overflow-y-auto pr-1">
                {subject.chapters.map((chapter) => {
                  const isDone = studiedSet.has(chapter.id);
                  return (
                    <li
                      key={chapter.id}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleChapterStudied(chapter.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-slate-50 shrink-0"
                        aria-label={`Mark ${chapter.title} as ${isDone ? 'unstudied' : 'studied'}`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-300" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectChapter(subject.id, chapter.id)}
                        className={`flex-1 text-left text-xs leading-snug py-1.5 hover:text-blue-700 transition-colors ${
                          isDone ? 'text-slate-500 line-through' : 'text-slate-800 font-medium'
                        }`}
                      >
                        {chapter.number}. {chapter.title}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};
