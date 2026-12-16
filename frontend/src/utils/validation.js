import { DEFAULT_OPTIONS, getTodayLocalISO } from "../constants/options.js";

const NAME_REGEX = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
const INTEGER_REGEX = /^[+-]?\d+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(isoDate) {
  if (!ISO_DATE_REGEX.test(isoDate)) return false;
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d &&
    y >= 1900
  );
}

export function normalizeName(value) {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
}

export function validatePatientField(field, value, options = DEFAULT_OPTIONS) {
  switch (field) {
    case "name": {
      const cleaned = normalizeName(value);
      if (!cleaned) return "Name is required.";
      if (cleaned.length > 100) return "Name must be 100 characters or fewer.";
      if (!NAME_REGEX.test(cleaned)) {
        return "Name must contain letters only (spaces allowed between words).";
      }
      return "";
    }

    case "age": {
      const raw = value === null || value === undefined ? "" : String(value).trim();
      if (raw === "") return "Age is required.";
      if (!INTEGER_REGEX.test(raw)) {
        return "Age must be a whole number between 0 and 120.";
      }
      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 120) {
        return "Age must be between 0 and 120.";
      }
      return "";
    }

    case "gender": {
      const allowed = options.genders || DEFAULT_OPTIONS.genders;
      if (!value) return "Gender is required.";
      if (!allowed.includes(value)) return "Please select a valid gender from the list.";
      return "";
    }

    case "ward": {
      const allowed = options.wards || DEFAULT_OPTIONS.wards;
      if (!value) return "Ward is required.";
      if (!allowed.includes(value)) return "Please select a valid ward from the list.";
      return "";
    }

    case "department": {
      const allowed = options.departments || DEFAULT_OPTIONS.departments;
      if (!value) return "Department is required.";
      if (!allowed.includes(value)) return "Please select a valid department from the list.";
      return "";
    }

    case "doctor": {
      const allowed = options.doctors || DEFAULT_OPTIONS.doctors;
      if (!value) return "Doctor is required.";
      if (!allowed.includes(value)) return "Please select a valid doctor from the list.";
      return "";
    }

    case "admission_date": {
      const raw = String(value ?? "").trim();
      if (!raw) return "Admission Date is required.";
      if (!isValidCalendarDate(raw)) {
        return "Admission Date must be a valid calendar date.";
      }
      if (raw > getTodayLocalISO()) {
        return "Admission Date cannot be a future date.";
      }
      return "";
    }

    case "status": {
      const allowed = options.statuses || DEFAULT_OPTIONS.statuses;
      if (!value) return "Status is required.";
      if (!allowed.includes(value)) return "Status must be Admitted or Discharged.";
      return "";
    }

    default:
      return "";
  }
}

export function validatePatientForm(values, options = DEFAULT_OPTIONS) {
  const fields = [
    "name",
    "age",
    "gender",
    "ward",
    "department",
    "doctor",
    "admission_date",
    "status",
  ];
  const errors = {};
  for (const field of fields) {
    const message = validatePatientField(field, values[field], options);
    if (message) {
      errors[field] = message;
    }
  }
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
