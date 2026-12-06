
"use client";

import { useState, useActionState } from "react";
import { deleteListingWithState } from "@/app/dashboard/lending/actions";
import { initialListingFormState } from "@/lib/listing-form-state";

interface DeleteListingButtonProps {
  id: string;
}

export default function DeleteListingButton({
  id,
}: DeleteListingButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  const [state, formAction, isPending] = useActionState(
    deleteListingWithState.bind(null, id),
    initialListingFormState,
  );

  if (isConfirming) {
    return (
      <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
        <p className="text-sm text-red-800">
          Are you sure you want to delete this item?
        </p>

        {state.error && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-300 bg-white p-3 text-sm text-red-800"
          >
            <p className="font-semibold">
              Unable to delete listing
            </p>
            <p className="mt-1">{state.error}</p>
          </div>
        )}

        <div className="mt-3 flex gap-2">
          <form action={formAction} aria-busy={isPending}>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? "Deleting..." : "Confirm delete"}
            </button>
          </form>

          <button
            type="button"
            disabled={isPending}
            onClick={() => setIsConfirming(false)}
            className="rounded-lg border border-[#E7E5E4] px-4 py-2 text-sm font-semibold text-[#57534E] hover:bg-white disabled:opacity-50"
          >
            Cancel
          </button>
        </div>

        {isPending && (
          <p role="status" className="mt-2 text-sm text-red-800">
            Deleting your listing...
          </p>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setIsConfirming(true)}
      className="mt-3 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
    >
      Delete Item
    </button>
  );
}
