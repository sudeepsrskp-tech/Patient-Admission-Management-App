import { useEffect } from "react";
import { AlertIcon, CloseIcon } from "./Icons";

export default function DeleteConfirmModal({
  patient,
  deleting,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!patient) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !deleting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [patient, deleting, onCancel]);

  if (!patient) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onCancel();
      }}
    >
      <div className="modal-card modal-card--confirm">
        <div className="modal-header">
          <div className="confirm-title-wrap">
            <span className="confirm-icon-badge" aria-hidden="true">
              <AlertIcon className="icon-sm" />
            </span>
            <h2 id="delete-modal-title" className="modal-title">
              Delete Patient Record
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            disabled={deleting}
            aria-label="Close confirmation dialog"
          >
            <CloseIcon className="icon-sm" />
          </button>
        </div>

        <div className="confirm-body">
          <p>
            Are you sure you want to permanently delete{" "}
            <strong>{patient.name}</strong> (ID #{patient.id})?
          </p>
          <p className="confirm-meta">
            {patient.ward} • {patient.department} • {patient.doctor}
          </p>
          <p className="confirm-warning">This action cannot be undone.</p>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onConfirm(patient)}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
