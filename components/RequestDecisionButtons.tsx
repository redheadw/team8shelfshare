"use client";

import { useActionState } from "react";
import {
  decideRequest,
  type DecisionState,
} from "@/app/dashboard/requests/actions";
import type { RequestStatus } from "@/lib/types";

const buttonBase =
  "min-h-11 rounded-full px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 disabled:cursor-wait disabled:opacity-60";

type Props = {
  requestId: string;
  status: RequestStatus;
  itemTitle: string;
  borrowerName: string;
};

// Pending → Approve / Decline. Approved → Mark as returned.
export default function RequestDecisionButtons({
  requestId,
  status,
  itemTitle,
  borrowerName,
}: Props) {
  const [state, formAction, isPending] = useActionState<
    DecisionState,
    FormData
  >(decideRequest, null);

  const actionable = status === "pending" || status === "approved";
  // Keep showing the result message after a decline (no buttons left then).
  if (!actionable && !state) return null;

  return (
    <form action={formAction} className="mt-4 space-y-2">
      <input type="hidden" name="requestId" value={requestId} />
      {actionable && (
        <div className="flex flex-wrap gap-2">
          {status === "pending" ? (
            <>
              {/* The clicked button's name/value is sent as "decision". */}
              <button
                type="submit"
                name="decision"
                value="approve"
                disabled={isPending}
                aria-label={`Approve ${borrowerName}'s request for ${itemTitle}`}
                className={`${buttonBase} bg-green-800 text-white hover:bg-green-900`}
              >
                Approve
              </button>
              <button
                type="submit"
                name="decision"
                value="decline"
                disabled={isPending}
                aria-label={`Decline ${borrowerName}'s request for ${itemTitle}`}
                className={`${buttonBase} border border-stone-300 bg-white text-stone-900 hover:bg-stone-100`}
              >
                Decline
              </button>
            </>
          ) : (
            <button
              type="submit"
              name="decision"
              value="return"
              disabled={isPending}
              aria-label={`Mark ${itemTitle} as returned by ${borrowerName}`}
              className={`${buttonBase} border border-stone-300 bg-white text-stone-900 hover:bg-stone-100`}
            >
              Mark as returned
            </button>
          )}
        </div>
      )}

      {/* aria-live reads the result out to screen-reader users. */}
      <p
        aria-live="polite"
        className={`text-sm ${
          isPending
            ? "text-stone-600"
            : state?.ok
              ? "text-green-900"
              : "text-red-800"
        }`}
      >
        {isPending ? "Saving…" : state?.message}
      </p>
    </form>
  );
}
