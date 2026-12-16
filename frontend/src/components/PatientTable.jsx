import { formatDisplayDate } from "../constants/options";
import { CheckCircleIcon, EditIcon, PlusIcon, TrashIcon } from "./Icons";

function StatusBadge({ status }) {
  const isAdmitted = status === "Admitted";
  return (
    <span className={`status-badge ${isAdmitted ? "status-badge--admitted" : "status-badge--discharged"}`}>
      <span className="status-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export default function PatientTable({
  patients,
  loading,
  hasActiveFilters,
  dischargingId,
  onEdit,
  onDelete,
  onDischarge,
  onResetFilters,
  onAddClick,
}) {
  if (loading && patients.length === 0) {
    return (
      <section className="panel table-panel" aria-busy="true">
        <div className="empty-state">
          <div className="spinner" aria-hidden="true" />
          <p className="empty-title">Loading patient records...</p>
        </div>
      </section>
    );
  }

  if (!loading && patients.length === 0) {
    return (
      <section className="panel table-panel">
        <div className="empty-state">
          <h2 className="empty-title">
            {hasActiveFilters ? "No matching patients found" : "No patients admitted yet"}
          </h2>
          <p className="empty-subtitle">
            {hasActiveFilters
              ? "Try adjusting your search query or clearing active ward, department, or doctor filters."
              : "Start by adding your first patient admission record."}
          </p>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
              Clear All Filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onAddClick}>
              <PlusIcon className="btn-icon" />
              <span>Add First Patient</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="panel table-panel" aria-label="Patient list">
      <div className="table-header-bar">
        <h2 className="section-title">Patient Directory</h2>
        <span className="result-count">
          {patients.length} {patients.length === 1 ? "patient" : "patients"}
          {loading ? " • Refreshing..." : ""}
        </span>
      </div>

      {/* Desktop View: Structured Data Table */}
      <div className="desktop-table-wrap">
        <table className="patient-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Age / Gender</th>
              <th>Ward</th>
              <th>Department</th>
              <th>Doctor</th>
              <th>Admission Date</th>
              <th>Status</th>
              <th className="th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((patient) => {
              const isAdmitted = patient.status === "Admitted";
              const isBusy = dischargingId === patient.id;
              return (
                <tr key={patient.id} className={!isAdmitted ? "row-discharged" : ""}>
                  <td>
                    <div className="patient-name-cell">
                      <span className="patient-name">{patient.name}</span>
                      <span className="patient-id">ID #{patient.id}</span>
                    </div>
                  </td>
                  <td>
                    <span className="cell-primary">{patient.age} yrs</span>
                    <span className="cell-secondary">{patient.gender}</span>
                  </td>
                  <td>
                    <span className="ward-chip">{patient.ward}</span>
                  </td>
                  <td>{patient.department}</td>
                  <td>{patient.doctor}</td>
                  <td className="date-cell">{formatDisplayDate(patient.admission_date)}</td>
                  <td>
                    <StatusBadge status={patient.status} />
                  </td>
                  <td className="td-actions">
                    <div className="row-actions">
                      {isAdmitted && (
                        <button
                          type="button"
                          className="btn btn-discharge btn-sm"
                          onClick={() => onDischarge(patient)}
                          disabled={isBusy}
                          title="Mark patient as Discharged"
                          aria-label={`Mark ${patient.name} as Discharged`}
                        >
                          <CheckCircleIcon className="btn-icon-sm" />
                          <span>{isBusy ? "Updating..." : "Discharge"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEdit(patient)}
                        title="Edit patient"
                        aria-label={`Edit ${patient.name}`}
                      >
                        <EditIcon className="btn-icon-sm" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => onDelete(patient)}
                        title="Delete patient"
                        aria-label={`Delete ${patient.name}`}
                      >
                        <TrashIcon className="btn-icon-sm" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tablet & Mobile View: Responsive Patient Cards */}
      <div className="patient-cards-grid">
        {patients.map((patient) => {
          const isAdmitted = patient.status === "Admitted";
          const isBusy = dischargingId === patient.id;
          return (
            <article
              key={patient.id}
              className={`patient-card ${!isAdmitted ? "patient-card--discharged" : ""}`}
            >
              <div className="patient-card-top">
                <div>
                  <h3 className="patient-card-name">{patient.name}</h3>
                  <p className="patient-card-meta">
                    ID #{patient.id} • {patient.age} yrs • {patient.gender}
                  </p>
                </div>
                <StatusBadge status={patient.status} />
              </div>

              <dl className="patient-card-details">
                <div>
                  <dt>Ward</dt>
                  <dd>{patient.ward}</dd>
                </div>
                <div>
                  <dt>Department</dt>
                  <dd>{patient.department}</dd>
                </div>
                <div>
                  <dt>Doctor</dt>
                  <dd>{patient.doctor}</dd>
                </div>
                <div>
                  <dt>Admitted On</dt>
                  <dd>{formatDisplayDate(patient.admission_date)}</dd>
                </div>
              </dl>

              <div className="patient-card-actions">
                {isAdmitted && (
                  <button
                    type="button"
                    className="btn btn-discharge btn-sm"
                    onClick={() => onDischarge(patient)}
                    disabled={isBusy}
                    aria-label={`Mark ${patient.name} as Discharged`}
                  >
                    <CheckCircleIcon className="btn-icon-sm" />
                    <span>{isBusy ? "Updating..." : "Mark Discharged"}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onEdit(patient)}
                  aria-label={`Edit ${patient.name}`}
                >
                  <EditIcon className="btn-icon-sm" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => onDelete(patient)}
                  aria-label={`Delete ${patient.name}`}
                >
                  <TrashIcon className="btn-icon-sm" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
