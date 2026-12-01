import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { OperationProgress } from "@/types";
import { ProgressBar } from "@/components/ProgressBar";

export function ProgressToast() {
  const [ops, setOps] = useState<Record<string, OperationProgress>>({});

  useEffect(() => {
    const unsubscribe = window.fileAPI.onProgress((progress) => {
      setOps((prev) => ({ ...prev, [progress.id]: progress }));
      if (progress.done) {
        // An error gets a longer read-out time than a normal completion - a failed
        // copy/move is something the user actually needs to notice and act on (retry,
        // check the network mount, etc), not just a brief "Done" flash.
        setTimeout(
          () => {
            setOps((prev) => {
              const next = { ...prev };
              delete next[progress.id];
              return next;
            });
          },
          progress.error ? 6000 : 1200
        );
      }
    });
    return unsubscribe;
  }, []);

  const active = Object.values(ops);

  return (
    <div className="pointer-events-none absolute bottom-10 right-4 flex flex-col gap-2">
      <AnimatePresence>
        {active.map((op) => (
          <motion.div
            key={op.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className={`pointer-events-auto w-64 rounded-lg p-3 text-xs text-white shadow-lg backdrop-blur ${
              op.error ? "bg-red-900/90" : "bg-black/80"
            }`}
          >
            <div className="mb-1 flex justify-between capitalize">
              <span>{op.error ? "Failed" : op.done ? "Done" : op.op + "ing"}</span>
              {!op.error && (
                <span>
                  {op.current}/{op.total}
                </span>
              )}
            </div>
            {op.error ? (
              <div className="whitespace-normal text-red-100">{op.error}</div>
            ) : (
              <>
                <div className="mb-1 truncate text-gray-300">{op.currentFile}</div>
                <ProgressBar percent={op.total ? (op.current / op.total) * 100 : 0} className="h-1.5" />
              </>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
