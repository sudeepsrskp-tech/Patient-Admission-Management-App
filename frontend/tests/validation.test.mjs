import test from "node:test";
import assert from "node:assert/strict";
import { getTodayLocalISO } from "../src/constants/options.js";
import { validatePatientField, validatePatientForm } from "../src/utils/validation.js";

function validRecord(overrides = {}) {
  return {
    name: "Aarav Sharma",
    age: "34",
    gender: "Male",
    ward: "ICU",
    department: "Cardiology",
    doctor: "Dr. Aarav Sharma",
    admission_date: getTodayLocalISO(),
    status: "Admitted",
    ...overrides,
  };
}

test("accepts valid patient including age 0 and age 120 boundaries", () => {
  assert.equal(validatePatientForm(validRecord({ age: "0" })).isValid, true);
  assert.equal(validatePatientForm(validRecord({ age: 120 })).isValid, true);
  assert.equal(validatePatientForm(validRecord({ name: "  Priya   Nair " })).isValid, true);
});

test("rejects invalid names (empty, digits, symbols)", () => {
  assert.match(validatePatientField("name", ""), /required/i);
  assert.match(validatePatientField("name", "   "), /required/i);
  assert.match(validatePatientField("name", "John123"), /letters only/i);
  assert.match(validatePatientField("name", "John@Doe"), /letters only/i);
  assert.match(validatePatientField("name", "John-Doe"), /letters only/i);
});

test("rejects invalid ages (empty, negative, >120, decimal, text)", () => {
  assert.match(validatePatientField("age", ""), /required/i);
  assert.match(validatePatientField("age", "-1"), /between 0 and 120/i);
  assert.match(validatePatientField("age", "121"), /between 0 and 120/i);
  assert.match(validatePatientField("age", "25.5"), /whole number/i);
  assert.match(validatePatientField("age", "abc"), /whole number/i);
});

test("rejects missing or invalid select list options", () => {
  assert.match(validatePatientField("gender", ""), /required/i);
  assert.match(validatePatientField("gender", "Invalid"), /valid gender/i);
  assert.match(validatePatientField("ward", "InvalidWard"), /valid ward/i);
  assert.match(validatePatientField("department", "InvalidDept"), /valid department/i);
  assert.match(validatePatientField("doctor", "Dr. Unknown"), /valid doctor/i);
});

test("rejects empty, malformed, and future admission dates", () => {
  assert.match(validatePatientField("admission_date", ""), /required/i);
  assert.match(validatePatientField("admission_date", "2026-02-30"), /valid calendar date/i);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const y = tomorrow.getFullYear();
  const m = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const d = String(tomorrow.getDate()).padStart(2, "0");
  assert.match(
    validatePatientField("admission_date", `${y}-${m}-${d}`),
    /cannot be a future date/i
  );
});
