import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { isNativeApp } from "./config/serverConfig";
import MobileWebFrame from "./mobile/components/MobileWebFrame.jsx";

// App Android (MediGo) chỉ dành cho bệnh nhân: mở thẳng giao diện bệnh nhân,
// không qua trang đăng nhập nhân viên hay router của desktop.
const AppRoutes = lazy(() => import("./routes/AppRoutes.jsx"));
const PatientMobileApp = lazy(() => import("./mobile/PatientMobileApp.jsx"));
const GoogleCallback = lazy(() => import("./pages/callback/GoogleCallback.jsx"));

const isMobileWebOnly = import.meta.env.VITE_APP_MODE === "mobile";

function MobileWebLoadingFallback() {
  return (
    <div className="mobile-web-loading" aria-live="polite">
      <span className="mobile-web-loading-spinner" aria-hidden="true" />
      <span>Đang tải giao diện...</span>
    </div>
  );
}

function App() {
    if (isNativeApp()) {
        return (
            <Suspense fallback={<div aria-live="polite">Đang tải giao diện...</div>}>
                <PatientMobileApp />
            </Suspense>
        );
    }

    if (isMobileWebOnly) {
        return (
            <BrowserRouter>
                <Routes>
                    <Route
                        path="/oauth/callback"
                        element={
                            <Suspense fallback={<MobileWebLoadingFallback />}>
                                <GoogleCallback />
                            </Suspense>
                        }
                    />
                    <Route
                        path="/*"
                        element={
                            <MobileWebFrame>
                                <Suspense fallback={<MobileWebLoadingFallback />}>
                                    <PatientMobileApp />
                                </Suspense>
                            </MobileWebFrame>
                        }
                    />
                </Routes>
            </BrowserRouter>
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
