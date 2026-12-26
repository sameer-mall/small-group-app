import { startTransition, type SyntheticEvent } from "react";

// An onSubmit for forms in a dialog. React resets an uncontrolled form once its
// `action` finishes, even when the save was refused, so an error message would
// come with everything the member typed gone. Sending the data ourselves keeps it.
export function submitTo(formAction: (formData: FormData) => void) {
  return (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  };
}
