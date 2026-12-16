import { HospitalCrossIcon, PlusIcon } from "./Icons";

export default function Header({ onAddClick }) {
  return (
    <header className="app-header">
      <div className="container header-inner">
        <div className="brand">
          <div className="brand-badge" aria-hidden="true">
            <HospitalCrossIcon className="brand-icon" />
          </div>
          <div>
            <h1 className="brand-title">CareWard</h1>
            <p className="brand-subtitle">Patient Admission &amp; Ward Management</p>
          </div>
        </div>

        <button type="button" className="btn btn-primary btn-add" onClick={onAddClick}>
          <PlusIcon className="btn-icon" />
          <span>Add Patient</span>
        </button>
      </div>
    </header>
  );
}
