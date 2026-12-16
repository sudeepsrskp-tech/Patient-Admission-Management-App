import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ApiError,
  createPatient,
  deletePatient,
  dischargePatient,
  fetchOptions,
  fetchPatients,
  updatePatient,
} from "./api/patients";
import DeleteConfirmModal from "./components/DeleteConfirmModal";
import FilterBar from "./components/FilterBar";
import Header from "./components/Header";
import { AlertIcon } from "./components/Icons";
import PatientFormModal from "./components/PatientFormModal";
import PatientTable from "./components/PatientTable";
import StatsBar from "./components/StatsBar";
import Toast from "./components/Toast";
import { DEFAULT_OPTIONS } from "./constants/options";

const INITIAL_FILTERS = {
  search: "",
  ward: "",
  department: "",
  doctor: "",
  status: "",
};

const INITIAL_STATS = {
  total: 0,
  admitted: 0,
  discharged: 0,
  filtered: 0,
};

export default function App() {
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [patients, setPatients] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [formState, setFormState] = useState({
    isOpen: false,
    mode: "add",
    patient: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [dischargingId, setDischargingId] = useState(null);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 180);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    const controller = new AbortController();
    fetchOptions(controller.signal)
      .then((data) => {
        if (data) setOptions(data);
      })
      .catch(() => {
        // Fallback DEFAULT_OPTIONS stays active if options request aborts or fails initially
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");

    fetchPatients(
      {
        ward: filters.ward,
        department: filters.department,
        doctor: filters.doctor,
        status: filters.status,
        search: debouncedSearch,
      },
      controller.signal
    )
      .then((data) => {
        setPatients(data.patients || []);
        setStats(data.stats || INITIAL_STATS);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setLoadError(
          err.message || "Unable to connect to the backend server. Please verify it is running."
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [filters.ward, filters.department, filters.doctor, filters.status, debouncedSearch, refreshTick]);

  const hasActiveFilters = useMemo(() => {
    return Boolean(
      filters.search.trim() ||
        filters.ward ||
        filters.department ||
        filters.doctor ||
        filters.status
    );
  }, [filters]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    if (field === "search" && value === "") {
      setDebouncedSearch("");
    }
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setDebouncedSearch("");
  };

  const openAddModal = () => {
    setServerError("");
    setServerFieldErrors({});
    setFormState({ isOpen: true, mode: "add", patient: null });
  };

  const openEditModal = (patient) => {
    setServerError("");
    setServerFieldErrors({});
    setFormState({ isOpen: true, mode: "edit", patient });
  };

  const closeFormModal = () => {
    if (submitting) return;
    setFormState({ isOpen: false, mode: "add", patient: null });
    setServerError("");
    setServerFieldErrors({});
  };

  const handleFormSubmit = async (payload) => {
    setSubmitting(true);
    setServerError("");
    setServerFieldErrors({});
    try {
      if (formState.mode === "edit" && formState.patient) {
        const updated = await updatePatient(formState.patient.id, payload);
        showToast(`Updated record for ${updated.name}.`);
      } else {
        const created = await createPatient(payload);
        showToast(`Admitted ${created.name} to ${created.ward}.`);
      }
      setFormState({ isOpen: false, mode: "add", patient: null });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
        setServerFieldErrors(err.fieldErrors || {});
      } else {
        setServerError("Failed to save patient record. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDischarge = async (patient) => {
    setDischargingId(patient.id);
    try {
      const updated = await dischargePatient(patient.id);
      showToast(`${updated.name} marked as Discharged.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(err.message || "Could not mark patient as Discharged.", "error");
    } finally {
      setDischargingId(null);
    }
  };

  const handleDeleteConfirm = async (patient) => {
    setDeleting(true);
    try {
      await deletePatient(patient.id);
      setDeleteTarget(null);
      showToast(`Deleted record for ${patient.name}.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast(err.message || "Could not delete patient record.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="app-shell">
      <Header onAddClick={openAddModal} />

      <main className="container main-content">
        <StatsBar stats={stats} hasActiveFilters={hasActiveFilters} />

        <FilterBar
          filters={filters}
          options={options}
          hasActiveFilters={hasActiveFilters}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {loadError && (
          <div className="alert-banner alert-banner--error" role="alert">
            <AlertIcon className="icon-sm" />
            <span className="alert-text">{loadError}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRefreshTick((t) => t + 1)}
            >
              Retry
            </button>
          </div>
        )}

        <PatientTable
          patients={patients}
          loading={loading}
          hasActiveFilters={hasActiveFilters}
          dischargingId={dischargingId}
          onEdit={openEditModal}
          onDelete={setDeleteTarget}
          onDischarge={handleDischarge}
          onResetFilters={handleResetFilters}
          onAddClick={openAddModal}
        />
      </main>

      <PatientFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        patient={formState.patient}
        options={options}
        submitting={submitting}
        serverError={serverError}
        serverFieldErrors={serverFieldErrors}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmModal
        patient={deleteTarget}
        deleting={deleting}
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
