import { AlertIcon, CheckCircleIcon, CloseIcon } from "./Icons";

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div className={`toast ${isError ? "toast--error" : "toast--success"}`}>
        {isError ? (
          <AlertIcon className="icon-sm toast-icon" />
        ) : (
          <CheckCircleIcon className="icon-sm toast-icon" />
        )}
        <span className="toast-message">{toast.message}</span>
        <button
          type="button"
          className="toast-close"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          <CloseIcon className="icon-xs" />
        </button>
      </div>
    </div>
  );
}
