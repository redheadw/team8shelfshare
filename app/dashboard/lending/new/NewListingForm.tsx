"use client";

import {
  createContext,
  useContext,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

type ListingAction = (formData: FormData) => void | Promise<void>;

interface ListingFormContextValue {
  setIsUploading: (isUploading: boolean) => void;
}

const ListingFormContext = createContext<ListingFormContextValue | null>(null);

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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (isUploading) {
      event.preventDefault();
    }
  }

  return (
    <ListingFormContext.Provider value={{ setIsUploading }}>
      <form action={action} onSubmit={handleSubmit} className={className}>
        <fieldset disabled={isUploading} className="contents">
          {children}
        </fieldset>
        {isUploading && (
          <p role="status" className="mt-3 text-sm text-[#047857]">
            Please wait until the image upload finishes.
          </p>
        )}
      </form>
    </ListingFormContext.Provider>
  );
}
