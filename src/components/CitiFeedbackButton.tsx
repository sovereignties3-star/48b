import React, { useState, useEffect, useCallback } from 'react';
import { Check, ExternalLink, MessageSquarePlus, Send, Star, X } from 'lucide-react';
import { apiFetch } from '../utils/apiClient';

const CITI_FEEDBACK_FORM_URL =
  'https://citifeedback.qualtrics.com/jfe/form/SV_a2T2e4aeQGHap38?Q_CHL=si&Q_CanScreenCapture=1';

interface FeedbackRecord {
  id: string;
  rating: number;
  comment: string;
  submittedAt: string;
  upstreamForwarded: boolean;
  upstreamStatus?: number | null;
}

interface CitiFeedbackButtonProps {
  variant?: 'navbar' | 'eapp';
  className?: string;
}

export const CitiFeedbackButton: React.FC<CitiFeedbackButtonProps> = ({
  variant = 'eapp',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState<number>(3);
  const [comment, setComment] = useState<string>('love');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<FeedbackRecord[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; history?: FeedbackRecord[] }>('/api/citi/feedback');
      if (res.ok && res.data?.history) {
        setHistory(res.data.history);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void loadHistory();
    }
  }, [isOpen, loadHistory]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setErrorMessage('Please enter a short feedback comment before submitting.');
      return;
    }

    setSubmitting(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const res = await apiFetch<{
        success: boolean;
        upstreamForwarded?: boolean;
        upstreamStatus?: number | null;
        message?: string;
        record?: FeedbackRecord;
        history?: FeedbackRecord[];
        error?: string;
      }>('/api/citi/feedback', {
        method: 'POST',
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
          resolution:
            typeof window !== 'undefined'
              ? { x: window.innerWidth, y: window.innerHeight }
              : { x: 1366, y: 768 },
          prefersColorScheme:
            typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
              ? 'dark'
              : 'light',
        }),
      });

      if (res.ok && res.data?.success) {
        if (res.data.history) {
          setHistory(res.data.history);
        }
        setStatusMessage(
          res.data.upstreamForwarded
            ? `Forwarded directly to Citi Qualtrics (HTTP ${res.data.upstreamStatus}) and logged.`
            : res.data.message || 'Feedback recorded for Citi Qualtrics survey SV_a2T2e4aeQGHap38.'
        );
      } else {
        setErrorMessage(res.error || res.data?.error || 'Could not submit feedback.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          variant === 'navbar'
            ? `inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#003B70]/25 hover:bg-[#003B70]/45 border border-sky-500/40 text-sky-200 hover:text-white text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${className}`
            : `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#003B70] hover:bg-[#004c91] border border-sky-400/40 text-white text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${className}`
        }
        title="Open Citi Qualtrics Feedback Survey (SV_a2T2e4aeQGHap38)"
      >
        <MessageSquarePlus className="w-3.5 h-3.5 text-sky-300" />
        <span>Citi Feedback</span>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="citi-feedback-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg bg-[#161B22] border border-[#30363D] rounded-2xl shadow-2xl overflow-hidden text-[#C9D1D9]">
            <div className="px-5 py-4 bg-[#0d1117] border-b border-[#30363D] flex items-center justify-between gap-3">
              <div>
                <h2 id="citi-feedback-title" className="text-sm font-bold text-white">
                  Citi Qualtrics Feedback Survey
                </h2>
                <p className="text-[11px] font-mono text-[#8B949E]">
                  Form SV_a2T2e4aeQGHap38 · citifeedback.qualtrics.com
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Citi Feedback modal"
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-[#21262d] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-white">
                  Experience Rating (QID4)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => {
                    const selected = rating === num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        aria-label={`Rate ${num} out of 5`}
                        className={`flex-1 py-2 rounded-lg border text-xs font-bold font-mono flex items-center justify-center gap-1 transition cursor-pointer ${
                          selected
                            ? 'bg-sky-600 border-sky-400 text-white'
                            : 'bg-[#0d1117] border-[#30363D] text-gray-300 hover:border-gray-500'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${selected ? 'fill-white text-white' : 'text-amber-400'}`} />
                        <span>{num}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="citi-feedback-comment" className="block text-xs font-semibold text-white">
                  Feedback Response (QID5)
                </label>
                <textarea
                  id="citi-feedback-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share feedback on your Citi eApp / Open Banking experience..."
                  className="w-full rounded-xl bg-[#0d1117] border border-[#30363D] focus:border-sky-500 px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none"
                />
              </div>

              {statusMessage && (
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs">
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <a
                  href={CITI_FEEDBACK_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0d1117] hover:bg-[#21262d] border border-[#30363D] text-xs font-semibold text-sky-300 hover:text-white transition whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Live Survey</span>
                </a>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold transition whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Submit Citi Feedback'}</span>
                </button>
              </div>
            </form>

            {history.length > 0 && (
              <div className="px-5 py-3 bg-[#0d1117] border-t border-[#30363D] space-y-2 max-h-40 overflow-y-auto">
                <p className="text-[11px] font-mono text-[#8B949E]">
                  Recent Feedback Submissions ({history.length})
                </p>
                {history.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs text-gray-300 border-b border-[#21262d] pb-1.5 last:border-0 last:pb-0"
                  >
                    <span className="truncate">
                      Rating {item.rating}/5 · &ldquo;{item.comment}&rdquo;
                    </span>
                    <span className="text-[10px] font-mono text-[#8B949E] shrink-0 tabular-nums">
                      {item.upstreamForwarded ? `Qualtrics ${item.upstreamStatus}` : 'Recorded'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default CitiFeedbackButton;
