import { startTransition, type FormEvent } from "react";

/**
 * React empties a form's fields after its action runs, even when the action answered with an error.
 * Submitting through this handler keeps what the person typed. The form's `action` stays in place
 * for a submit that happens before the page has hydrated.
 */
export function keepFields(action: (data: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>): void => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };
}
