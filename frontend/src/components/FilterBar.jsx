import { CloseIcon, RefreshIcon, SearchIcon } from "./Icons";

export default function FilterBar({
  filters,
  options,
  hasActiveFilters,
  onFilterChange,
  onReset,
}) {
  return (
    <section className="filter-panel" aria-label="Search and filter patients">
      <div className="filter-grid">
        <div className="filter-field filter-field--search">
          <label htmlFor="patient-search" className="filter-label">
            Search by Name
          </label>
          <div className="search-input-wrap">
            <SearchIcon className="search-icon" />
            <input
              id="patient-search"
              type="text"
              className="input search-input"
              placeholder="Search patient name..."
              value={filters.search}
              onChange={(e) => onFilterChange("search", e.target.value)}
              aria-label="Search patients by name"
            />
            {filters.search && (
              <button
                type="button"
                className="search-clear"
                onClick={() => onFilterChange("search", "")}
                aria-label="Clear search"
                title="Clear search"
              >
                <CloseIcon className="icon-xs" />
              </button>
            )}
          </div>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-ward" className="filter-label">
            Ward
          </label>
          <select
            id="filter-ward"
            className="select"
            value={filters.ward}
            onChange={(e) => onFilterChange("ward", e.target.value)}
          >
            <option value="">All Wards</option>
            {options.wards.map((ward) => (
              <option key={ward} value={ward}>
                {ward}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-department" className="filter-label">
            Department
          </label>
          <select
            id="filter-department"
            className="select"
            value={filters.department}
            onChange={(e) => onFilterChange("department", e.target.value)}
          >
            <option value="">All Departments</option>
            {options.departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-doctor" className="filter-label">
            Doctor
          </label>
          <select
            id="filter-doctor"
            className="select"
            value={filters.doctor}
            onChange={(e) => onFilterChange("doctor", e.target.value)}
          >
            <option value="">All Doctors</option>
            {options.doctors.map((doc) => (
              <option key={doc} value={doc}>
                {doc}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-status" className="filter-label">
            Status
          </label>
          <select
            id="filter-status"
            className="select"
            value={filters.status}
            onChange={(e) => onFilterChange("status", e.target.value)}
          >
            <option value="">All Statuses</option>
            {options.statuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-actions">
          <button
            type="button"
            className="btn btn-ghost btn-reset"
            onClick={onReset}
            disabled={!hasActiveFilters}
          >
            <RefreshIcon className="btn-icon" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </section>
  );
}
