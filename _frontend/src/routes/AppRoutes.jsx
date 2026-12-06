import { Routes, Route } from "react-router-dom";
import { lazy, useEffect } from "react";
import { hideAppSplash } from "../mobile/appSplash.js";
import LoginPage from "../pages/login/Login.jsx";
import AdminPage from "../pages/admin/Admin.jsx";
import AccountPage from "../pages/account/Account";
import RoomPage from "../pages/room/Room";
import PatientPage from "../pages/patient/Patient";
import MedicinePage from "../pages/medicine/Medicine";
import AppointmentPage from "../pages/appointment/Appointment";
import SpecialtyPage from "../pages/specialty/Specialty";
import InvoicePage from "../pages/invoice/Invoice";
import ServiceCatalogPage from "../pages/serviceCatalog/ServiceCatalog";
import DoctorPage from "../pages/doctor/Doctor";
import GoogleCallback from "../pages/callback/GoogleCallback";
import AdminLayout from "../layouts/AdminLayout.jsx";
import DesktopSchedulePage from "../desktop/pages/SchedulePage/DesktopSchedulePage.jsx";
import {
    AdminRoleRoutes,
    DoctorRoleRoutes,
    StaffRoleRoutes,
} from "../desktop/RoleWorkspaceRoutes.jsx";

import { ProtectedRoute } from "./ProtectedRoute";

const PatientMobileApp = lazy(() =>
    import("../mobile/PatientMobileApp.jsx")
);

const DesktopApp = lazy(() =>
    import("../desktop/DesktopApp.jsx")
);

function AppRoutes() {
    useEffect(() => {
        hideAppSplash();
    }, []);

    return (
        <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/oauth/callback" element={<GoogleCallback />} />

            {/* 2. Nhóm Route dành riêng cho ADMIN */}
            <Route element={<ProtectedRoute allowedRoles={["ADMIN", "DEV"]} />}>
                <Route element={<AdminLayout />}>
                    <Route path="/admin" element={<AdminPage />} />
                    <Route path="/admin/accounts" element={<AccountPage />} />
                    <Route path="/admin/patients" element={<PatientPage />} />
                    <Route path="/admin/doctors" element={<DoctorPage />} />
                    <Route path="/admin/specialties" element={<SpecialtyPage />} />
                    <Route path="/admin/clinics" element={<RoomPage />} />
                    <Route path="/admin/schedules" element={<DesktopSchedulePage />} />
                    <Route path="/admin/appointments" element={<AppointmentPage />} />
                    <Route path="/admin/medicines" element={<MedicinePage />} />
                    <Route path="/admin/services" element={<ServiceCatalogPage />} />
                    <Route path="/admin/invoices" element={<InvoicePage />} />
                    <Route path="/schedules" element={<DesktopSchedulePage />} />
                </Route>
                <Route path="/a/*" element={<AdminRoleRoutes />} />
            </Route>

            {/* 3. Nhóm Route dành cho BÁC SĨ (có thể cho phép cả Admin vào xem nếu muốn) */}
            <Route element={<ProtectedRoute allowedRoles={["DOCTOR", "ADMIN", "DEV"]} />}>
                <Route path="/doctor/*" element={<DoctorRoleRoutes />} />
            </Route>

            {/* 4. Nhóm Route dành cho NHÂN VIÊN */}
            <Route element={<ProtectedRoute allowedRoles={["STAFF", "ADMIN", "DEV"]} />}>
                <Route path="/staff/*" element={<StaffRoleRoutes />} />
            </Route>

            {/* 5. Nhóm Route dành cho BỆNH NHÂN */}
            <Route element={<ProtectedRoute allowedRoles={["PATIENT", "DEV"]} />}>
                <Route path="/mobile/*" element={<PatientMobileApp />} />
                <Route path="/patient/*" element={<PatientMobileApp />} />
            </Route>

            {/* Các trang chung hoặc fallback */}
            <Route path="/desktop/*" element={<DesktopApp />} />
            <Route path="/*" element={<PatientMobileApp />} />
        </Routes>
    );
}

export default AppRoutes;
