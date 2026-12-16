export const DEFAULT_OPTIONS = {
  genders: ["Male", "Female", "Other"],
  wards: [
    "General Ward",
    "ICU",
    "Emergency",
    "Pediatric Ward",
    "Maternity Ward",
    "Surgical Ward",
  ],
  departments: [
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Pediatrics",
    "General Medicine",
    "Oncology",
  ],
  doctors: [
    "Dr. Aarav Sharma",
    "Dr. Priya Nair",
    "Dr. Rohan Mehta",
    "Dr. Ananya Iyer",
    "Dr. Vikram Patel",
    "Dr. Sneha Kulkarni",
  ],
  statuses: ["Admitted", "Discharged"],
};

export function getTodayLocalISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return "—";
  const parts = String(isoDate).split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dt = new Date(year, month, day);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
