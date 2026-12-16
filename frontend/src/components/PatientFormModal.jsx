import { useEffect, useState } from "react";
import { getTodayLocalISO } from "../constants/options";
import {
  normalizeName,
  validatePatientField,
  validatePatientForm,
} from "../utils/validation";
import { AlertIcon, CloseIcon } from "./Icons";

function buildInitialState(patient) {
  if (patient) {
    return {
      name: patient.name || "",
      age: patient.age !== undefined && patient.age !== null ? String(patient.age) : "",
      gender: patient.gender || "",
      ward: patient.ward || "",
      department: patient.department || "",
      doctor: patient.doctor || "",
      admission_date: patient.admission_date || getTodayLocalISO(),
      status: patient.status || "Admitted",
    };
  }
  return {
    name: "",
    age: "",
    gender: "",
    ward: "",
    department: "",
    doctor: "",
    admission_date: getTodayLocalISO(),
    status: "Admitted",
  };
}

export default function PatientFormModal({
  isOpen,
  mode,
  patient,
  options,
  submitting,
  serverError,
  serverFieldErrors,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(() => buildInitialState(patient));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (isOpen) {
      setFormData(buildInitialState(patient));
      setErrors({});
      setTouched({});
    }
  }, [isOpen, patient, mode]);

  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const todayISO = getTodayLocalISO();
  const isEdit = mode === "edit";

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field] || errors[field]) {
      const msg = validatePatientField(field, value, options);
      setErrors((prev) => {
        const next = { ...prev };
        if (msg) next[field] = msg;
        else delete next[field];
        return next;
      });
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validatePatientField(field, formData[field], options);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const allTouched = {
      name: true,
      age: true,
      gender: true,
      ward: true,
      department: true,
      doctor: true,
      admission_date: true,
      status: true,
    };
    setTouched(allTouched);

    const result = validatePatientForm(formData, options);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    onSubmit({
      name: normalizeName(formData.name),
      age: Number(String(formData.age).trim()),
      gender: formData.gender,
      ward: formData.ward,
      department: formData.department,
      doctor: formData.doctor,
      admission_date: formData.admission_date,
      status: formData.status,
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-card modal-card--form">
        <div className="modal-header">
          <div>
            <h2 id="patient-modal-title" className="modal-title">
              {isEdit ? "Edit Patient Record" : "Admit New Patient"}
            </h2>
            <p className="modal-subtitle">
              {isEdit
                ? "Update patient admission details and clinical assignment."
                : "Enter verified patient details to record a new admission."}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <CloseIcon className="icon-sm" />
          </button>
        </div>

        {serverError && (
          <div className="alert-banner alert-banner--error" role="alert">
            <AlertIcon className="icon-sm" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="modal-form">
          <div className="form-grid">
            <div className="form-field form-field--full">
              <label htmlFor="field-name" className="form-label">
                Full Name <span className="required-star">*</span>
              </label>
              <input
                id="field-name"
                type="text"
                className={`input ${errors.name ? "input--error" : ""}`}
                placeholder="e.g. Aarav Sharma"
                value={formData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                onBlur={() => handleBlur("name")}
                aria-invalid={Boolean(errors.name)}
                autoFocus
              />
              {errors.name ? (
                <p className="field-error" role="alert">
                  {errors.name}
                </p>
              ) : (
                <p className="field-hint">Letters and spaces only (no numbers or symbols).</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="field-age" className="form-label">
                Age <span className="required-star">*</span>
              </label>
              <input
                id="field-age"
                type="number"
                min="0"
                max="120"
                step="1"
                className={`input ${errors.age ? "input--error" : ""}`}
                placeholder="0 – 120"
                value={formData.age}
                onChange={(e) => handleChange("age", e.target.value)}
                onBlur={() => handleBlur("age")}
                aria-invalid={Boolean(errors.age)}
              />
              {errors.age ? (
                <p className="field-error" role="alert">
                  {errors.age}
                </p>
              ) : (
                <p className="field-hint">Whole number between 0 and 120.</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="field-gender" className="form-label">
                Gender <span className="required-star">*</span>
              </label>
              <select
                id="field-gender"
                className={`select ${errors.gender ? "input--error" : ""}`}
                value={formData.gender}
                onChange={(e) => handleChange("gender", e.target.value)}
                onBlur={() => handleBlur("gender")}
                aria-invalid={Boolean(errors.gender)}
              >
                <option value="">Select Gender</option>
                {options.genders.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.gender && (
                <p className="field-error" role="alert">
                  {errors.gender}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="field-ward" className="form-label">
                Ward <span className="required-star">*</span>
              </label>
              <select
                id="field-ward"
                className={`select ${errors.ward ? "input--error" : ""}`}
                value={formData.ward}
                onChange={(e) => handleChange("ward", e.target.value)}
                onBlur={() => handleBlur("ward")}
                aria-invalid={Boolean(errors.ward)}
              >
                <option value="">Select Ward</option>
                {options.wards.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.ward && (
                <p className="field-error" role="alert">
                  {errors.ward}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="field-department" className="form-label">
                Department <span className="required-star">*</span>
              </label>
              <select
                id="field-department"
                className={`select ${errors.department ? "input--error" : ""}`}
                value={formData.department}
                onChange={(e) => handleChange("department", e.target.value)}
                onBlur={() => handleBlur("department")}
                aria-invalid={Boolean(errors.department)}
              >
                <option value="">Select Department</option>
                {options.departments.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.department && (
                <p className="field-error" role="alert">
                  {errors.department}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="field-doctor" className="form-label">
                Attending Doctor <span className="required-star">*</span>
              </label>
              <select
                id="field-doctor"
                className={`select ${errors.doctor ? "input--error" : ""}`}
                value={formData.doctor}
                onChange={(e) => handleChange("doctor", e.target.value)}
                onBlur={() => handleBlur("doctor")}
                aria-invalid={Boolean(errors.doctor)}
              >
                <option value="">Select Doctor</option>
                {options.doctors.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.doctor && (
                <p className="field-error" role="alert">
                  {errors.doctor}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="field-admission-date" className="form-label">
                Admission Date <span className="required-star">*</span>
              </label>
              <input
                id="field-admission-date"
                type="date"
                max={todayISO}
                className={`input ${errors.admission_date ? "input--error" : ""}`}
                value={formData.admission_date}
                onChange={(e) => handleChange("admission_date", e.target.value)}
                onBlur={() => handleBlur("admission_date")}
                aria-invalid={Boolean(errors.admission_date)}
              />
              {errors.admission_date ? (
                <p className="field-error" role="alert">
                  {errors.admission_date}
                </p>
              ) : (
                <p className="field-hint">Cannot be a future date.</p>
              )}
            </div>

            <div className="form-field form-field--full">
              <label htmlFor="field-status" className="form-label">
                Admission Status <span className="required-star">*</span>
              </label>
              <select
                id="field-status"
                className={`select ${errors.status ? "input--error" : ""}`}
                value={formData.status}
                onChange={(e) => handleChange("status", e.target.value)}
                onBlur={() => handleBlur("status")}
                aria-invalid={Boolean(errors.status)}
              >
                {options.statuses.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.status && (
                <p className="field-error" role="alert">
                  {errors.status}
                </p>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : isEdit
                ? "Save Changes"
                : "Admit Patient"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
