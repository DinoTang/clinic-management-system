import { lazy, Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import { isNativeApp } from "./config/serverConfig";
import AppRoutes from "./routes/AppRoutes.jsx";

// App Android (MediGo) chỉ dành cho bệnh nhân: mở thẳng giao diện bệnh nhân,
// không qua trang đăng nhập nhân viên hay router của desktop.
const PatientMobileApp = lazy(() => import("./mobile/PatientMobileApp.jsx"));

function App() {
    if (isNativeApp()) {
        return (
            <Suspense fallback={<div aria-live="polite">Đang tải giao diện...</div>}>
                <PatientMobileApp />
            </Suspense>
        );
    }

    return (
        <BrowserRouter>
            <Suspense fallback={<div aria-live="polite">Đang tải giao diện...</div>}>
                <AppRoutes />
            </Suspense>
        </BrowserRouter>
    );

}

export default App;
