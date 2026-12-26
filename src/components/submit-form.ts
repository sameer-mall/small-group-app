import { startTransition } from "react";
import type { SyntheticEvent } from "react";

export function submitTo(formAction: (formData: FormData) => void) {
  return (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };
}
