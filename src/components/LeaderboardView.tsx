import React, { useEffect, useState } from 'react';
import { Award, Check, Pencil, UserPlus } from 'lucide-react';
import { TOTAL_CHAPTERS_COUNT } from '../data/curriculum';
import {
  LeaderboardEntry,
  POINTS_PER_CHAPTER,
  POINTS_PER_UPLOAD,
  VALIDATION_LIMITS,
} from '../types/study';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  loading: boolean;
  studentId: string;
  displayName: string;
  studiedCount: number;
  myUploadsCount: number;
  onUpdateDisplayName: (nextName: string) => Promise<void>;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  entries,
  loading,
  studentId,
  displayName,
  studiedCount,
  myUploadsCount,
  onUpdateDisplayName,
}) => {
  const hasName = Boolean(displayName.trim());
  const [editingName, setEditingName] = useState(!hasName);
  const [nameInput, setNameInput] = useState(displayName);
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    setNameInput(displayName);
    if (!displayName.trim()) {
      setEditingName(true);
    }
  }, [displayName]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    setSavingName(true);
    try {
      await onUpdateDisplayName(cleaned);
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  };

  const myPoints =
    studiedCount * POINTS_PER_CHAPTER + myUploadsCount * POINTS_PER_UPLOAD;

  return (
    <div className="space-y-6">
      {/* Header & Name-Only Join / Edit */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Friends Study Leaderboard
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Just enter your name · +{POINTS_PER_CHAPTER} pts per chapter studied · +{POINTS_PER_UPLOAD} pts per PYQ or note added
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5">
            {editingName ? (
              <form onSubmit={handleSaveName} className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.AUTHOR_NAME_MAX}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your name..."
                  className="min-h-[42px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                />
                <button
                  type="submit"
                  disabled={savingName || !nameInput.trim()}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                >
                  {hasName ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Save
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      Join
                    </>
                  )}
                </button>
                {hasName && (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(displayName);
                      setEditingName(false);
                    }}
                    className="min-h-[42px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                )}
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {displayName}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Pencil className="w-3 h-3" />
                  Change Name
                </button>
              </div>
            )}
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {myPoints} pts · {studiedCount}/{TOTAL_CHAPTERS_COUNT} chapters · {myUploadsCount} uploads
            </p>
          </div>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading leaderboard...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <Award className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-800">
              No friends on the leaderboard yet
            </p>
            <p className="text-xs text-slate-500">
              Enter your name above and mark a chapter studied or upload a PYQ to take #1.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-16">Rank</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4 text-right">Chapters</th>
                  <th className="py-3 px-4 text-right">PYQs Added</th>
                  <th className="py-3 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {entries.map((entry, idx) => {
                  const isMe = entry.uid === studentId;
                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'}
                    >
                      <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slate-700">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <span>{entry.displayName}</span>
                        {isMe && (
                          <span className="ml-2 text-xs font-medium text-blue-700">
                            (You)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {entry.studiedCount}/{TOTAL_CHAPTERS_COUNT}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {entry.pyqsCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {entry.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
