"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, CheckCircle2, Clock3, X } from "lucide-react";

interface HistoryStatusGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const statusItems = [
  {
    label: "Completed",
    description: "You marked this meal as eaten. It is part of your completed meal activity.",
    icon: CheckCircle2,
    iconClassName: "bg-emerald-100 text-emerald-700",
    dotClassName: "bg-emerald-500",
  },
  {
    label: "Saved",
    description: "This meal was generated for you. It is saved as an option you can come back to.",
    icon: Bookmark,
    iconClassName: "bg-sky-100 text-sky-700",
    dotClassName: "bg-sky-500",
  },
  {
    label: "Partial",
    description: "You added this meal to your plan but have not marked it as eaten yet.",
    icon: Clock3,
    iconClassName: "bg-amber-100 text-amber-700",
    dotClassName: "bg-amber-500",
  },
];

export default function HistoryStatusGuideModal({
  isOpen,
  onClose,
}: HistoryStatusGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto bg-slate-950/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-status-guide-title"
            className="relative w-full max-h-[88vh] overflow-y-auto rounded-t-[2rem] border border-slate-100 bg-white shadow-2xl sm:max-w-lg sm:rounded-[2rem]"
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="px-5 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    Meal history
                  </p>
                  <h2
                    id="history-status-guide-title"
                    className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl"
                  >
                    What each status means
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close status guide"
                  autoFocus
                  className="shrink-0 rounded-full border border-slate-100 bg-slate-50 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                >
                  <X aria-hidden="true" size={18} />
                </button>
              </div>

              <div className="space-y-3">
                {statusItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                    >
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.iconClassName}`}
                      >
                        <Icon aria-hidden="true" size={21} strokeWidth={2} />
                      </div>
                      <div className="min-w-0 pt-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`h-2 w-2 rounded-full ${item.dotClassName}`}
                          />
                          <h3 className="text-sm font-bold text-slate-900">
                            {item.label}
                          </h3>
                        </div>
                        <p className="mt-1.5 text-sm leading-6 text-slate-600">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-12 w-full rounded-xl bg-[#1E6B3C] px-5 text-sm font-bold text-white shadow-md shadow-emerald-900/10 transition hover:bg-[#185A31] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 cursor-pointer"
              >
                Got it
              </button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
