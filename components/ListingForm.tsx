
"use client";

import {
  createContext,
  useContext,
  useState,
  useActionState,
  startTransition,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  initialListingFormState,
  type ListingFormState,
} from "@/lib/listing-form-state";

type ListingAction = (
  previousState: ListingFormState,
  formData: FormData,
) => Promise<ListingFormState>;

interface ListingFormContextValue {
  setIsUploading: (isUploading: boolean) => void;
}

const ListingFormContext =
  createContext<ListingFormContextValue | null>(null);

export function useListingFormUploadState() {
  return useContext(ListingFormContext);
}

interface ListingFormProps {
  action: ListingAction;
  children: ReactNode;
  className?: string;
}

export default function ListingForm({
  action,
  children,
  className,
}: ListingFormProps) {
  const [isUploading, setIsUploading] = useState(false);

  const [state, formAction, isPending] = useActionState(
    action,
    initialListingFormState,
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isUploading || isPending) {
      return;
    }

    const formData = new FormData(event.currentTarget);

    startTransition(() => {
      formAction(formData);
    });
  }

  return (
    <ListingFormContext.Provider value={{ setIsUploading }}>
      <form
        action={formAction}
        onSubmit={handleSubmit}
        className={className}
        aria-busy={isPending || isUploading}
      >
        {state.error && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800"
          >
            <p className="font-semibold">
              Unable to save listing
            </p>
            <p className="mt-1">{state.error}</p>
          </div>
        )}

        <fieldset
          disabled={isUploading || isPending}
          className="contents"
        >
          {children}
        </fieldset>

        {isUploading && (
          <p role="status" className="mt-3 text-sm text-[#047857]">
            Please wait until the image upload finishes.
          </p>
        )}

        {isPending && (
          <p role="status" className="mt-3 text-sm text-[#047857]">
            Saving your listing...
          </p>
        )}
      </form>
    </ListingFormContext.Provider>
  );
}
