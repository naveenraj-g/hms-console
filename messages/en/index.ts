/**
 * English messages. One JSON file per area, one per hospital module.
 * To add a module: create modules/<slug>.json and add it below.
 * Other locales mirror this folder and must export the same shape.
 */
import common from "./common.json";
import home from "./home.json";
import clinic from "./clinic.json";
import about from "./about.json";
import fhir from "./fhir.json";
import modulesPage from "./modulesPage.json";
import auth from "./auth.json";
import appearance from "./appearance.json";
import table from "./table.json";
import errors from "./errors.json";
import nav from "./nav.json";
import administrationHealthcareServicesList from "./modules/administration/healthcare-services/list.json";
import administrationHealthcareServicesForm from "./modules/administration/healthcare-services/form.json";
import administrationHealthcareServicesCreate from "./modules/administration/healthcare-services/create.json";
import administrationHealthcareServicesEdit from "./modules/administration/healthcare-services/edit.json";
import administrationObservationDefinitionsList from "./modules/administration/observation-definitions/list.json";
import administrationObservationDefinitionsDependencies from "./modules/administration/observation-definitions/dependencies.json";
import administrationChargeItemDefinitionsList from "./modules/administration/charge-item-definitions/list.json";
import administrationChargeItemDefinitionsForm from "./modules/administration/charge-item-definitions/form.json";
import administrationChargeItemDefinitionsCreate from "./modules/administration/charge-item-definitions/create.json";
import administrationChargeItemDefinitionsEdit from "./modules/administration/charge-item-definitions/edit.json";
import administrationChargeItemDefinitionsDependencies from "./modules/administration/charge-item-definitions/dependencies.json";
import administrationSpecimenDefinitionsList from "./modules/administration/specimen-definitions/list.json";
import administrationSpecimenDefinitionsForm from "./modules/administration/specimen-definitions/form.json";
import administrationSpecimenDefinitionsCreate from "./modules/administration/specimen-definitions/create.json";
import administrationSpecimenDefinitionsEdit from "./modules/administration/specimen-definitions/edit.json";
import administrationSpecimenDefinitionsDependencies from "./modules/administration/specimen-definitions/dependencies.json";
import administrationActivityDefinitionsList from "./modules/administration/activity-definitions/list.json";
import administrationActivityDefinitionsForm from "./modules/administration/activity-definitions/form.json";
import administrationActivityDefinitionsCreate from "./modules/administration/activity-definitions/create.json";
import administrationActivityDefinitionsEdit from "./modules/administration/activity-definitions/edit.json";
import administrationActivityDefinitionsDependencies from "./modules/administration/activity-definitions/dependencies.json";
import administrationMedicationsList from "./modules/administration/medications/list.json";
import administrationMedicationsForm from "./modules/administration/medications/form.json";
import administrationMedicationsCreate from "./modules/administration/medications/create.json";
import administrationMedicationsEdit from "./modules/administration/medications/edit.json";
import administrationCareTeamsList from "./modules/administration/care-teams/list.json";
import administrationCareTeamsForm from "./modules/administration/care-teams/form.json";
import administrationCareTeamsCreate from "./modules/administration/care-teams/create.json";
import administrationCareTeamsEdit from "./modules/administration/care-teams/edit.json";
import administrationDeviceDefinitionsList from "./modules/administration/device-definitions/list.json";
import administrationDeviceDefinitionsForm from "./modules/administration/device-definitions/form.json";
import administrationDeviceDefinitionsCreate from "./modules/administration/device-definitions/create.json";
import administrationDeviceDefinitionsEdit from "./modules/administration/device-definitions/edit.json";
import administrationPlanDefinitionsList from "./modules/administration/plan-definitions/list.json";
import administrationPlanDefinitionsForm from "./modules/administration/plan-definitions/form.json";
import administrationPlanDefinitionsCreate from "./modules/administration/plan-definitions/create.json";
import administrationPlanDefinitionsEdit from "./modules/administration/plan-definitions/edit.json";
import administrationObservationDefinitionsForm from "./modules/administration/observation-definitions/form.json";
import administrationObservationDefinitionsCreate from "./modules/administration/observation-definitions/create.json";
import administrationObservationDefinitionsEdit from "./modules/administration/observation-definitions/edit.json";
import administrationPractitionersList from "./modules/administration/practitioners/list.json";
import practitionersAccount from "./modules/administration/practitioners/account.json";
import administrationPractitionersForm from "./modules/administration/practitioners/form.json";
import administrationPractitionersCreate from "./modules/administration/practitioners/create.json";
import administrationPractitionersEdit from "./modules/administration/practitioners/edit.json";
import administrationPractitionerRolesList from "./modules/administration/practitioner-roles/list.json";
import administrationPractitionerRolesForm from "./modules/administration/practitioner-roles/form.json";
import administrationPractitionerRolesCreate from "./modules/administration/practitioner-roles/create.json";
import administrationPractitionerRolesEdit from "./modules/administration/practitioner-roles/edit.json";
import patientsPatientsList from "./modules/patients/patients/list.json";
import patientsPatientsAccount from "./modules/patients/patients/account.json";
import patientsPatientsForm from "./modules/patients/patients/form.json";
import patientsPatientsCreate from "./modules/patients/patients/create.json";
import patientsPatientsRegistration from "./modules/patients/patients/registration.json";
import patientsPatientsEdit from "./modules/patients/patients/edit.json";
import patientsPatientsWorkspace from "./modules/patients/patients/workspace.json";
import patientsMedicalRecordsList from "./modules/patients/medical-records/list.json";
import patientsMedicalRecordsUpload from "./modules/patients/medical-records/upload.json";
import patientsMedicalRecordsDetails from "./modules/patients/medical-records/details.json";
import practitionerWorklist from "./modules/practitioner/worklist.json";
import practitionerChart from "./modules/practitioner/chart.json";
import practitionerConsultation from "./modules/practitioner/consultation.json";
import inpatient_notLinked from "./modules/inpatient/not-linked.json";
import inpatient_admissions from "./modules/inpatient/admissions.json";
import inpatient_patients from "./modules/inpatient/patients.json";
import inpatient_patient from "./modules/inpatient/patient.json";
import inpatient_stays from "./modules/inpatient/stays.json";
import inpatient_beds from "./modules/inpatient/beds.json";
import nurseOutpatient from "./modules/nurse/outpatient.json";
import nurseLifestyle from "./modules/nurse/lifestyle.json";
import nurseVitals from "./modules/nurse/vitals.json";
import nurseStay from "./modules/nurse/stay.json";
import nurseMar from "./modules/nurse/mar.json";
import laboratoryWorklist from "./modules/laboratory/worklist.json";
import laboratoryBench from "./modules/laboratory/bench.json";
import laboratoryOrders from "./modules/laboratory/orders.json";
import billingPatients from "./modules/billing/patients.json";
import billingBill from "./modules/billing/bill.json";
import pharmacyPatients from "./modules/pharmacy/patients.json";
import pharmacyPrescriptions from "./modules/pharmacy/prescriptions.json";
import admissionsBoard from "./modules/admissions/board.json";
import admissionsAdmit from "./modules/admissions/admit.json";
import schedulingAppointmentsList from "./modules/scheduling/appointments/list.json";
import schedulingAppointmentsBook from "./modules/scheduling/appointments/book.json";
import schedulingNoticesAppointmentBooked from "./modules/scheduling/notices/appointment-booked.json";
import administrationLocationsList from "./modules/administration/locations/list.json";
import administrationLocationsForm from "./modules/administration/locations/form.json";
import administrationLocationsCreate from "./modules/administration/locations/create.json";
import administrationLocationsEdit from "./modules/administration/locations/edit.json";
import administrationOrganizationsList from "./modules/administration/organizations/list.json";
import administrationOrganizationsForm from "./modules/administration/organizations/form.json";
import administrationOrganizationsCreate from "./modules/administration/organizations/create.json";
import administrationOrganizationsEdit from "./modules/administration/organizations/edit.json";
import administrationOrganizationsTree from "./modules/administration/organizations/tree.json";
import administrationLocationsTree from "./modules/administration/locations/tree.json";
import administrationOrganizationsDependencies from "./modules/administration/organizations/dependencies.json";
import administrationLocationsDependencies from "./modules/administration/locations/dependencies.json";
import fhirForm from "./shared/fhirForm.json";
import userLink from "./shared/userLink.json";
import files from "./shared/files.json";
import notices from "./shared/notices.json";
import diagnostics from "./shared/diagnostics.json";
import lifestyle from "./shared/lifestyle.json";
import stayChart from "./shared/stayChart.json";
import vitals from "./shared/vitals.json";
import admission from "./shared/admission.json";
import orderable from "./shared/orderable.json";
import medications from "./shared/medications.json";
import categories from "./categories.json";
import m_asset_management from "./modules/asset-management.json";
import m_blood_bank from "./modules/blood-bank.json";
import m_canteen from "./modules/canteen.json";
import m_cardiology from "./modules/cardiology.json";
import m_cssd from "./modules/cssd.json";
import m_dialysis from "./modules/dialysis.json";
import m_dietary from "./modules/dietary.json";
import m_doctor_fee_accounting from "./modules/doctor-fee-accounting.json";
import m_emr_doctors_desk from "./modules/emr-doctors-desk.json";
import m_front_office from "./modules/front-office.json";
import m_health_checkup from "./modules/health-checkup.json";
import m_hrms from "./modules/hrms.json";
import m_insurance from "./modules/insurance.json";
import m_inventory from "./modules/inventory.json";
import m_issue_tracker from "./modules/issue-tracker.json";
import m_laboratory from "./modules/laboratory.json";
import m_loyalty from "./modules/loyalty.json";
import m_medical_records from "./modules/medical-records.json";
import m_mis_dashboard from "./modules/mis-dashboard.json";
import m_online_appointments from "./modules/online-appointments.json";
import m_op_ip_billing from "./modules/op-ip-billing.json";
import m_operation_theatre from "./modules/operation-theatre.json";
import m_patient_feedback from "./modules/patient-feedback.json";
import m_pharmacy from "./modules/pharmacy.json";
import m_physiotherapy from "./modules/physiotherapy.json";
import m_radiology from "./modules/radiology.json";
import m_ward_bed_management from "./modules/ward-bed-management.json";

const messages = {
  ...common,
  ...home,
  ...clinic,
  ...about,
  ...fhir,
  ...modulesPage,
  ...auth,
  ...appearance,
  ...table,
  ...errors,
  ...nav,
  // The doctor's module.
  practitioner: { ...practitionerWorklist, ...practitionerChart, ...practitionerConsultation },
  // The inpatient coordinator's module: admissions and beds.
  inpatient: { ...inpatient_notLinked, ...inpatient_admissions, ...inpatient_patients, ...inpatient_patient, ...inpatient_stays, ...inpatient_beds },
  nurse: { ...nurseOutpatient, ...nurseVitals, ...nurseLifestyle, ...nurseStay, ...nurseMar },
  // Pathology and radiology.
  laboratory: { ...laboratoryWorklist, ...laboratoryBench, ...laboratoryOrders },
  billing: { ...billingPatients, ...billingBill },
  pharmacy: { ...pharmacyPatients, ...pharmacyPrescriptions },
  // Inpatient admissions (front office).
  admissions: { ...admissionsBoard, ...admissionsAdmit },
  // Scheduling module (front office): appointment booking.
  scheduling: {
    appointments: {
      list: schedulingAppointmentsList,
      ...schedulingAppointmentsBook,
    },
    ...schedulingNoticesAppointmentBooked,
  },
  // Patients module (front office): one folder per resource under modules/patients, one file per page or concern.
  patients: {
    patients: {
      ...patientsPatientsList,
      ...patientsPatientsAccount,
      ...patientsPatientsForm,
      ...patientsPatientsCreate,
      ...patientsPatientsRegistration,
      ...patientsPatientsEdit,
      ...patientsPatientsWorkspace,
    },
    medicalRecords: {
      ...patientsMedicalRecordsList,
      ...patientsMedicalRecordsUpload,
      ...patientsMedicalRecordsDetails,
    },
  },
  // Administration module: one folder per resource under modules/administration, one file per page or concern.
  administration: {
    practitioners: {
      ...administrationPractitionersList, ...practitionersAccount,
      ...administrationPractitionersForm,
      ...administrationPractitionersCreate,
      ...administrationPractitionersEdit,
    },
    practitionerRoles: {
      ...administrationPractitionerRolesList,
      ...administrationPractitionerRolesForm,
      ...administrationPractitionerRolesCreate,
      ...administrationPractitionerRolesEdit,
    },
    locations: {
      ...administrationLocationsList,
      ...administrationLocationsForm,
      ...administrationLocationsCreate,
      ...administrationLocationsEdit,
      ...administrationLocationsTree,
      ...administrationLocationsDependencies,
    },
    healthcareServices: {
      ...administrationHealthcareServicesList,
      ...administrationHealthcareServicesForm,
      ...administrationHealthcareServicesCreate,
      ...administrationHealthcareServicesEdit,
    },
    observationDefinitions: {
      ...administrationObservationDefinitionsList,
      ...administrationObservationDefinitionsDependencies,
      ...administrationObservationDefinitionsForm,
      ...administrationObservationDefinitionsCreate,
      ...administrationObservationDefinitionsEdit,
    },
    chargeItemDefinitions: {
      ...administrationChargeItemDefinitionsList,
      ...administrationChargeItemDefinitionsForm,
      ...administrationChargeItemDefinitionsCreate,
      ...administrationChargeItemDefinitionsEdit,
      ...administrationChargeItemDefinitionsDependencies,
    },
    specimenDefinitions: {
      ...administrationSpecimenDefinitionsList,
      ...administrationSpecimenDefinitionsForm,
      ...administrationSpecimenDefinitionsCreate,
      ...administrationSpecimenDefinitionsEdit,
      ...administrationSpecimenDefinitionsDependencies,
    },
    activityDefinitions: {
      ...administrationActivityDefinitionsList,
      ...administrationActivityDefinitionsForm,
      ...administrationActivityDefinitionsCreate,
      ...administrationActivityDefinitionsEdit,
      ...administrationActivityDefinitionsDependencies,
    },
    medications: {
      ...administrationMedicationsList,
      ...administrationMedicationsForm,
      ...administrationMedicationsCreate,
      ...administrationMedicationsEdit,
    },
    deviceDefinitions: {
      ...administrationDeviceDefinitionsList,
      ...administrationDeviceDefinitionsForm,
      ...administrationDeviceDefinitionsCreate,
      ...administrationDeviceDefinitionsEdit,
    },
    careTeams: {
      ...administrationCareTeamsList,
      ...administrationCareTeamsForm,
      ...administrationCareTeamsCreate,
      ...administrationCareTeamsEdit,
    },
    planDefinitions: {
      ...administrationPlanDefinitionsList,
      ...administrationPlanDefinitionsForm,
      ...administrationPlanDefinitionsCreate,
      ...administrationPlanDefinitionsEdit,
    },
    organizations: {
      ...administrationOrganizationsList,
      ...administrationOrganizationsForm,
      ...administrationOrganizationsCreate,
      ...administrationOrganizationsEdit,
      ...administrationOrganizationsTree,
      ...administrationOrganizationsDependencies,
    },
  },
  ...fhirForm,
  ...userLink,
  ...diagnostics,
  ...stayChart,
  ...vitals,
  ...admission,
  ...orderable,
  ...medications,
  ...lifestyle,
  ...files,
  ...notices,
  ...categories,
  modules: {
    ...m_asset_management.modules,
    ...m_blood_bank.modules,
    ...m_canteen.modules,
    ...m_cardiology.modules,
    ...m_cssd.modules,
    ...m_dialysis.modules,
    ...m_dietary.modules,
    ...m_doctor_fee_accounting.modules,
    ...m_emr_doctors_desk.modules,
    ...m_front_office.modules,
    ...m_health_checkup.modules,
    ...m_hrms.modules,
    ...m_insurance.modules,
    ...m_inventory.modules,
    ...m_issue_tracker.modules,
    ...m_laboratory.modules,
    ...m_loyalty.modules,
    ...m_medical_records.modules,
    ...m_mis_dashboard.modules,
    ...m_online_appointments.modules,
    ...m_op_ip_billing.modules,
    ...m_operation_theatre.modules,
    ...m_patient_feedback.modules,
    ...m_pharmacy.modules,
    ...m_physiotherapy.modules,
    ...m_radiology.modules,
    ...m_ward_bed_management.modules,
  },
};

export default messages;
