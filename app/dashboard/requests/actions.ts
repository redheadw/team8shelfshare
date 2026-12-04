"use server";

import { revalidatePath } from "next/cache";
import {
  BorrowRequestError,
  decideBorrowRequest,
  type Decision,
} from "@/lib/borrow-requests";
import { getCurrentUserId } from "@/lib/current-user";

export type DecisionState = { ok: boolean; message: string } | null;

const DECISIONS: Decision[] = ["approve", "decline", "return"];

const SUCCESS: Record<Decision, string> = {
  approve: "Approved. The item is now marked as lent out.",
  decline: "Declined. The borrower will see the update.",
  return: "Marked as returned. The item is available again.",
};

// Called by the Approve / Decline / Mark as returned buttons. The real
// permission check (is this your item?) happens inside decideBorrowRequest.
export async function decideRequest(
  _prevState: DecisionState,
  formData: FormData,
): Promise<DecisionState> {
  const ownerId = await getCurrentUserId();
  if (!ownerId) {
    return { ok: false, message: "Please sign in again to manage requests." };
  }

  const requestId = formData.get("requestId");
  const decision = formData.get("decision");
  if (
    typeof requestId !== "string" ||
    !DECISIONS.includes(decision as Decision)
  ) {
    return { ok: false, message: "That action isn't valid." };
  }

  try {
    const { autoDeclined } = await decideBorrowRequest(
      ownerId,
      requestId,
      decision as Decision,
    );
    revalidatePath("/dashboard/requests");

    const extra =
      autoDeclined > 0
        ? ` ${autoDeclined} other pending request${autoDeclined === 1 ? " was" : "s were"} declined.`
        : "";
    return { ok: true, message: SUCCESS[decision as Decision] + extra };
  } catch (error) {
    if (error instanceof BorrowRequestError) {
      return { ok: false, message: error.message };
    }
    console.error(`decideRequest(${requestId}, ${decision}) failed:`, error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}
