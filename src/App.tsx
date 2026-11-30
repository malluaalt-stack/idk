import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  FileText,
  Layers,
  Pencil,
  Plus,
  Search,
  Share2,
} from 'lucide-react';
import { SUBJECTS, TOTAL_CHAPTERS_COUNT } from './data/curriculum';
import {
  ExamType,
  ItemType,
  LeaderboardEntry,
  NavTab,
  StudyMaterial,
  VALIDATION_LIMITS,
} from './types/study';
import {
  createMaterial,
  deleteMaterial,
  subscribeToLeaderboard,
  subscribeToMaterials,
  syncLeaderboardProfile,
  toggleUpvoteMaterial,
  updateMaterial,
} from './services/studyService';
import { MaterialCard } from './components/MaterialCard';
import { UploadModal } from './components/UploadModal';
import { LeaderboardView } from './components/LeaderboardView';
import { ProgressView } from './components/ProgressView';

const LOCAL_STUDIED_KEY = 'plustwo_vault_studied_v1';
const LOCAL_NAME_KEY = 'plustwo_vault_name_v1';
const LOCAL_STUDENT_ID_KEY = 'plustwo_vault_student_id_v1';
const HERO_IMAGE_PATH = '/src/assets/images/hero_study_archive_1796052258880.jpg';

function getOrCreateStudentId(): string {
  try {
    const existing = localStorage.getItem(LOCAL_STUDENT_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      return existing;
    }
    const generated = `stu_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    localStorage.setItem(LOCAL_STUDENT_ID_KEY, generated);
    return generated;
  } catch {
    return `stu_${Date.now().toString(36)}`;
  }
}

export default function App() {
  const [studentId] = useState<string>(() => getOrCreateStudentId());
  const [studentName, setStudentName] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [editingToolbarName, setEditingToolbarName] = useState(false);
  const [toolbarNameDraft, setToolbarNameDraft] = useState('');

  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [syncError, setSyncError] = useState<string>('');

  const [activeTab, setActiveTab] = useState<NavTab>('subjects');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(SUBJECTS[0].id);
  const [bankSubjectFilter, setBankSubjectFilter] = useState<string>('all');
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);

  const [examFilter, setExamFilter] = useState<'All' | ExamType>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | ItemType>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [studiedChapterIds, setStudiedChapterIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STUDIED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StudyMaterial | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Real-time public study materials & leaderboard subscriptions
  useEffect(() => {
    const unsubMaterials = subscribeToMaterials(
      (items) => {
        setMaterials(items);
        setMaterialsLoading(false);
        setSyncError('');
      },
      (err) => {
        setMaterialsLoading(false);
        setSyncError(err.message);
      }
    );

    const unsubLeaderboard = subscribeToLeaderboard(
      (entries) => {
        setLeaderboard(entries);
        setLeaderboardLoading(false);
      },
      (err) => {
        setLeaderboardLoading(false);
        setSyncError(err.message);
      }
    );

    return () => {
      unsubMaterials();
      unsubLeaderboard();
    };
  }, []);

  const myUploadsCount = useMemo(
    () => materials.filter((m) => m.authorId === studentId).length,
    [materials, studentId]
  );

  // Sync leaderboard profile automatically whenever the student has entered a name
  useEffect(() => {
    const cleanName = studentName.trim();
    if (!cleanName) return;

    const timeout = window.setTimeout(() => {
      void syncLeaderboardProfile({
        uid: studentId,
        displayName: cleanName,
        studiedChapterIds,
        pyqsCount: myUploadsCount,
      }).catch((err) => {
        console.error('Leaderboard sync error:', err);
      });
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [studentId, studentName, studiedChapterIds, myUploadsCount]);

  const handleSaveName = async (nextName: string) => {
    const clean = nextName.trim().slice(0, VALIDATION_LIMITS.AUTHOR_NAME_MAX);
    if (!clean) return;
    setStudentName(clean);
    localStorage.setItem(LOCAL_NAME_KEY, clean);
    await syncLeaderboardProfile({
      uid: studentId,
      displayName: clean,
      studiedChapterIds,
      pyqsCount: myUploadsCount,
    });
  };

  const handleToolbarNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolbarNameDraft.trim()) return;
    await handleSaveName(toolbarNameDraft);
    setEditingToolbarName(false);
  };

  const handleToggleChapterStudied = (chapterId: string) => {
    setStudiedChapterIds((prev) => {
      const next = prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId];
      localStorage.setItem(LOCAL_STUDIED_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setUploadModalOpen(true);
  };

  const handleSubmitMaterial = async (payload: {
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
  }) => {
    const cleanAuthor = payload.authorName.trim().slice(0, VALIDATION_LIMITS.AUTHOR_NAME_MAX);
    if (cleanAuthor && cleanAuthor !== studentName) {
      setStudentName(cleanAuthor);
      localStorage.setItem(LOCAL_NAME_KEY, cleanAuthor);
    }

    if (editingItem) {
      await updateMaterial(editingItem.id, payload);
    } else {
      await createMaterial({
        ...payload,
        authorId: studentId,
      });
    }
  };

  const handleToggleUpvote = async (item: StudyMaterial) => {
    await toggleUpvoteMaterial(item, studentId);
  };

  const handleDeleteMaterial = async (item: StudyMaterial) => {
    await deleteMaterial(item.id);
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setSyncError('Copy the address bar URL to share this study vault with friends.');
    }
  };

  const selectedSubject = useMemo(
    () => SUBJECTS.find((s) => s.id === selectedSubjectId) || SUBJECTS[0],
    [selectedSubjectId]
  );

  const selectedChapter = useMemo(
    () =>
      selectedChapterId
        ? selectedSubject.chapters.find((c) => c.id === selectedChapterId) || null
        : null,
    [selectedSubject, selectedChapterId]
  );

  const studiedSet = useMemo(
    () => new Set(studiedChapterIds),
    [studiedChapterIds]
  );

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((item) => {
      if (examFilter !== 'All' && item.examType !== examFilter) return false;
      if (typeFilter !== 'All' && item.itemType !== typeFilter) return false;
      if (activeTab === 'subjects' && selectedChapterId) {
        if (item.chapterId !== selectedChapterId) return false;
      }
      if (activeTab === 'bank' && bankSubjectFilter !== 'all') {
        if (item.subjectId !== bankSubjectFilter) return false;
      }
      if (q) {
        const hay = `${item.title} ${item.content} ${item.answer} ${item.year} ${item.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    materials,
    examFilter,
    typeFilter,
    activeTab,
    selectedChapterId,
    bankSubjectFilter,
    searchQuery,
  ]);

  const groupedChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visible = q
      ? selectedSubject.chapters.filter((ch) =>
          `${ch.title} ${ch.unit || ''}`.toLowerCase().includes(q)
        )
      : selectedSubject.chapters;

    const groups: { unitLabel: string | null; chapters: typeof visible }[] = [];
    for (const ch of visible) {
      const unitLabel = ch.unit || null;
      const last = groups[groups.length - 1];
      if (!last || last.unitLabel !== unitLabel) {
        groups.push({ unitLabel, chapters: [ch] });
      } else {
        last.chapters.push(ch);
      }
    }
    return groups;
  }, [selectedSubject, searchQuery]);

  const materialCountByChapter = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of materials) {
      if (examFilter !== 'All' && m.examType !== examFilter) continue;
      map.set(m.chapterId, (map.get(m.chapterId) || 0) + 1);
    }
    return map;
  }, [materials, examFilter]);

  const materialCountBySubject = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of materials) {
      if (examFilter !== 'All' && m.examType !== examFilter) continue;
      map.set(m.subjectId, (map.get(m.subjectId) || 0) + 1);
    }
    return map;
  }, [materials, examFilter]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-12">
      {/* Top Bar Contract: Exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setActiveTab('subjects');
              setSelectedChapterId(null);
            }}
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            PlusTwo Vault
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {(
              [
                ['subjects', 'Subjects'],
                ['bank', 'PYQ Bank'],
                ['leaderboard', 'Leaderboard'],
                ['progress', 'Progress'],
              ] as [NavTab, string][]
            ).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === tabKey
                    ? 'text-slate-900 border-blue-700 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 text-white text-xs sm:text-sm font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add PYQ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Toolbar (Exam Filters, Search, Share, Name-only Student Identity) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
              role="group"
              aria-label="Filter by exam"
            >
              {(['All', 'Christmas', 'Model', 'Public'] as const).map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setExamFilter(ex)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    examFilter === ex
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ex === 'All' ? 'All Exams' : `${ex} Exam`}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chapters or PYQs..."
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share with Friends</span>
                </>
              )}
            </button>

            {editingToolbarName || !studentName.trim() ? (
              <form
                onSubmit={handleToolbarNameSubmit}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.AUTHOR_NAME_MAX}
                  value={toolbarNameDraft}
                  onChange={(e) => setToolbarNameDraft(e.target.value)}
                  placeholder="Your name (no email)"
                  className="min-h-[38px] w-36 sm:w-44 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                />
                <button
                  type="submit"
                  disabled={!toolbarNameDraft.trim()}
                  className="min-h-[38px] px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  Save Name
                </button>
                {studentName.trim() && (
                  <button
                    type="button"
                    onClick={() => setEditingToolbarName(false)}
                    className="min-h-[38px] px-2 py-1 text-xs text-slate-500 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                )}
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setToolbarNameDraft(studentName);
                  setEditingToolbarName(true);
                }}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
              >
                <span>{studentName}</span>
                <Pencil className="w-3 h-3 text-slate-500" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sync Error Notice */}
      {syncError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800 flex items-center justify-between gap-4">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError('')}
              className="text-amber-900 underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'subjects' && (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <aside className="w-full lg:w-72 shrink-0">
              <div className="lg:sticky lg:top-24 space-y-2">
                <p className="text-xs font-semibold text-slate-500 px-1 hidden lg:block">
                  Subjects ({SUBJECTS.length})
                </p>
                <div className="flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
                  {SUBJECTS.map((subj) => {
                    const isSelected = subj.id === selectedSubject.id;
                    const count = materialCountBySubject.get(subj.id) || 0;
                    const doneCount = subj.chapters.filter((ch) =>
                      studiedSet.has(ch.id)
                    ).length;

                    return (
                      <button
                        key={subj.id}
                        type="button"
                        onClick={() => {
                          setSelectedSubjectId(subj.id);
                          setSelectedChapterId(null);
                        }}
                        className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition-colors shrink-0 lg:w-full ${
                          isSelected
                            ? 'bg-white border-blue-700 shadow-sm'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`text-sm font-semibold whitespace-nowrap lg:whitespace-normal ${
                              isSelected ? 'text-blue-700' : 'text-slate-900'
                            }`}
                          >
                            {subj.number}. {subj.shortName}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                            {count}
                          </span>
                        </div>
                        <p className="hidden lg:block mt-1 text-xs text-slate-500 font-mono tabular-nums">
                          {doneCount}/{subj.chapters.length} chapters studied
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            <div className="flex-1 min-w-0 w-full space-y-6">
              {!selectedChapter ? (
                <>
                  <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                    <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          {selectedSubject.chapters.length} Chapters ·{' '}
                          {materialCountBySubject.get(selectedSubject.id) || 0} Uploaded PYQs & Notes
                        </p>
                        <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
                          {selectedSubject.name}
                        </h1>
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                          Pick any chapter below to browse Christmas, Model, and Public exam PYQs, study notes, and question paper snapshots contributed by you and your friends.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={handleOpenAddModal}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          Upload to {selectedSubject.shortName}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('leaderboard')}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                          <Award className="w-4 h-4" />
                          View Leaderboard
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-5 min-h-[180px] bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
                      {!heroImgFailed ? (
                        <img
                          src={HERO_IMAGE_PATH}
                          alt="Organized accountancy ledger and commerce textbooks on study desk"
                          referrerPolicy="no-referrer"
                          onError={() => setHeroImgFailed(true)}
                          className="w-full h-48 lg:h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-48 lg:h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100">
                          <BookOpen className="w-8 h-8 text-slate-400 mb-2" />
                          <p className="text-xs font-semibold text-slate-600">
                            {selectedSubject.name} Study Archive
                          </p>
                        </div>
                      )}
                    </div>
                  </section>

                  <div className="space-y-6">
                    {groupedChapters.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                        <p className="text-sm font-medium text-slate-700">
                          No chapters match "{searchQuery}"
                        </p>
                      </div>
                    ) : (
                      groupedChapters.map((group, gIdx) => (
                        <div
                          key={group.unitLabel || `group-${gIdx}`}
                          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                        >
                          {group.unitLabel && (
                            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
                              <h2 className="text-sm font-bold text-slate-900">
                                {group.unitLabel}
                              </h2>
                            </div>
                          )}

                          <ul className="divide-y divide-slate-100">
                            {group.chapters.map((chapter) => {
                              const isStudied = studiedSet.has(chapter.id);
                              const itemCount =
                                materialCountByChapter.get(chapter.id) || 0;

                              return (
                                <li
                                  key={chapter.id}
                                  className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 hover:bg-slate-50/70 transition-colors"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleChapterStudied(chapter.id)
                                    }
                                    className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-700 shrink-0"
                                    title={
                                      isStudied
                                        ? 'Marked as studied (+10 pts)'
                                        : 'Mark chapter studied (+10 pts)'
                                    }
                                    aria-label={`Mark ${chapter.title} studied`}
                                  >
                                    {isStudied ? (
                                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                    ) : (
                                      <Circle className="w-5 h-5 text-slate-300" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedChapterId(chapter.id)
                                    }
                                    className="flex-1 min-w-0 text-left py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
                                  >
                                    <span className="text-sm sm:text-[15px] font-medium text-slate-900 leading-snug">
                                      <span className="font-mono tabular-nums text-slate-400 mr-2">
                                        {String(chapter.number).padStart(2, '0')}.
                                      </span>
                                      {chapter.title}
                                    </span>

                                    <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                                      {itemCount}{' '}
                                      {itemCount === 1 ? 'item' : 'items'}
                                      {isStudied ? ' · Studied' : ''}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-5">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <button
                      type="button"
                      onClick={() => setSelectedChapterId(null)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 -ml-2.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back to {selectedSubject.shortName} Chapters
                    </button>

                    <div className="mt-3 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500">
                          {selectedSubject.name}
                          {selectedChapter.unit ? ` · ${selectedChapter.unit}` : ''}
                          {' · '}Chapter {selectedChapter.number}
                        </p>
                        <h1 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                          {selectedChapter.title}
                        </h1>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleChapterStudied(selectedChapter.id)
                          }
                          className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                            studiedSet.has(selectedChapter.id)
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {studiedSet.has(selectedChapter.id) ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400" />
                          )}
                          <span>
                            {studiedSet.has(selectedChapter.id)
                              ? 'Studied (+10 pts)'
                              : 'Mark Studied'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleOpenAddModal}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4" />
                          Add PYQ / Notes
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
                        {(
                          [
                            ['All', 'All Types'],
                            ['pyq', 'PYQs'],
                            ['note', 'Notes'],
                            ['image', 'Photos'],
                            ['link', 'Links'],
                          ] as ['All' | ItemType, string][]
                        ).map(([tKey, tLabel]) => (
                          <button
                            key={tKey}
                            type="button"
                            onClick={() => setTypeFilter(tKey)}
                            className={`min-h-[36px] px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                              typeFilter === tKey
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {tLabel}
                          </button>
                        ))}
                      </div>

                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        {filteredMaterials.length}{' '}
                        {filteredMaterials.length === 1 ? 'result' : 'results'}
                      </span>
                    </div>
                  </div>

                  {materialsLoading ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                      Loading chapter PYQs...
                    </div>
                  ) : filteredMaterials.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                      <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          No PYQs or study notes in this chapter yet
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Be the first to upload a{' '}
                          {examFilter === 'All'
                            ? 'Christmas, Model, or Public'
                            : examFilter}{' '}
                          question, photo, or note.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenAddModal}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
                      >
                        <Plus className="w-4 h-4" />
                        Add First Item
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredMaterials.map((item) => (
                        <MaterialCard
                          key={item.id}
                          item={item}
                          currentUserId={studentId}
                          onToggleUpvote={handleToggleUpvote}
                          onEdit={(it) => {
                            setEditingItem(it);
                            setUploadModalOpen(true);
                          }}
                          onDelete={handleDeleteMaterial}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'bank' && (
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  All Uploaded PYQs & Study Materials
                </h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  Browse every shared question, note, snapshot, and link across all {SUBJECTS.length} subjects.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bankSubjectFilter}
                  onChange={(e) => setBankSubjectFilter(e.target.value)}
                  className="min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-700"
                >
                  <option value="all">All Subjects</option>
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {materialsLoading ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Loading PYQ bank...
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  No uploaded materials match your current filters.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
                >
                  <Plus className="w-4 h-4" />
                  Upload PYQ or Note
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredMaterials.map((item) => (
                  <MaterialCard
                    key={item.id}
                    item={item}
                    currentUserId={studentId}
                    showChapterContext
                    onToggleUpvote={handleToggleUpvote}
                    onEdit={(it) => {
                      setEditingItem(it);
                      setUploadModalOpen(true);
                    }}
                    onDelete={handleDeleteMaterial}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            entries={leaderboard}
            loading={leaderboardLoading}
            studentId={studentId}
            displayName={studentName}
            studiedCount={studiedChapterIds.length}
            myUploadsCount={myUploadsCount}
            onUpdateDisplayName={handleSaveName}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            materials={materials}
            studiedChapterIds={studiedChapterIds}
            onToggleChapterStudied={handleToggleChapterStudied}
            onSelectChapter={(subjId, chapId) => {
              setSelectedSubjectId(subjId);
              setSelectedChapterId(chapId);
              setActiveTab('subjects');
            }}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-14">
          <button
            type="button"
            onClick={() => setActiveTab('subjects')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeTab === 'subjects' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span>Subjects</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bank')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeTab === 'bank' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span>PYQ Bank</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeTab === 'leaderboard' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <Award className="w-5 h-5" />
            <span>Ranks</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('progress')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeTab === 'progress' ? 'text-blue-700 font-semibold' : 'text-slate-500'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>
              {studiedChapterIds.length}/{TOTAL_CHAPTERS_COUNT}
            </span>
          </button>
        </div>
      </nav>

      {/* Upload / Edit Modal */}
      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => {
          setUploadModalOpen(false);
          setEditingItem(null);
        }}
        defaultSubjectId={selectedSubjectId}
        defaultChapterId={selectedChapterId || selectedSubject.chapters[0].id}
        defaultExamType={examFilter === 'All' ? 'Christmas' : examFilter}
        defaultAuthorName={studentName}
        editingItem={editingItem}
        onSubmit={handleSubmitMaterial}
      />
    </div>
  );
}
