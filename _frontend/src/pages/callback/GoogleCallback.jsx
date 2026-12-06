import { useEffect, useState } from "react";
import { loginGoogle } from "../../services/auth/authService.js";
import { useAuth } from "../../context/AuthContext";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { USER_STATUS, USER_ROLE, isPatientRole } from "../../enums/index.js";
import { normalizeRole } from "../../desktop/roles.js";
import { hideAppSplash } from "../../mobile/appSplash.js";

function GoogleCallback() {
	const { login: loginContext } = useAuth();
	const navigate = useNavigate();
	const [errorMessage, setErrorMessage] = useState("");

	const handleGoogleLogin = async () => {
		// Bệnh nhân đăng nhập thành công sẽ tải lại trang → màn chờ Gobi giữ nguyên tới trang chủ.
		// Mọi kết quả khác (lỗi, tài khoản khóa, nhân viên) thì gỡ màn chờ để thấy thông báo.
		let redirecting = false;
		try {
			const data = await loginGoogle();

			if (data?.user?.status === USER_STATUS.LOCKED || data?.user?.status === "LOCKED") {
				Swal.fire({
					icon: "error",
					title: "Đăng nhập từ chối",
					text: `Tài khoản ${data.user.username || data.user.email} đã bị khóa`,
					timer: 5000,
					showConfirmButton: true,
				});
				navigate("/login", { replace: true });
				return;
			}

			const userWithIds = {
				...data.user,
				doctorId: data.doctorId,
				staffId: data.staffId,
				patientId: data.patientId,
			};

			const rawRole = data?.user?.role;
			const desktopRole = normalizeRole(rawRole);
			const isDev = rawRole === "DEV" || rawRole === USER_ROLE.DEV;
			const isPatient = isPatientRole(rawRole);

			if (isPatient) {
				if (!data.token || !data.patientId) {
					const msg = "Tài khoản Google chưa có hồ sơ bệnh nhân hợp lệ.";
					setErrorMessage(msg);
					Swal.fire({
						icon: "error",
						title: "Đăng nhập thất bại",
						text: msg,
						timer: 3000,
						showConfirmButton: true,
					});
					return;
				}

				loginContext(data.token, userWithIds);

				const session = {
					token: data.token,
					patient: {
						patientId: data.patientId,
						fullName: data.user.fullName,
						role: data.user.role,
						phone: data.user.phone,
						email: data.user.email,
					},
				};
				sessionStorage.setItem(
					"clinic-patient-session",
					JSON.stringify(session),
				);
				localStorage.removeItem("clinic-patient-session");
				redirecting = true;
				window.location.replace(
					import.meta.env.VITE_APP_MODE === "mobile" ? "/" : "/mobile",
				);
				return;
			}

			loginContext(data.token, userWithIds);

			sessionStorage.setItem(
				"clinic-staff-session",
				JSON.stringify({
					mode: "database",
					token: data.token,
					role: desktopRole || (isDev ? "DEV" : rawRole),
					user: userWithIds,
					doctorId: data.doctorId,
					staffId: data.staffId,
				}),
			);

			Swal.fire({
				icon: "success",
				title: "Đăng nhập thành công",
				text: "Chào mừng bạn quay trở lại!",
				timer: 2000,
				showConfirmButton: true,
			});

			if (desktopRole === "ADMIN" || isDev) navigate("/admin", { replace: true });
			else if (desktopRole === "STAFF") navigate("/staff", { replace: true });
			else if (desktopRole === "DOCTOR") navigate("/doctor", { replace: true });
			else navigate("/login", { replace: true });
		} catch (error) {
			const msg =
				error?.message ||
				error?.error ||
				"Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.";
			setErrorMessage(msg);
			Swal.fire({
				icon: "error",
				title: "Đăng nhập thất bại",
				text: msg,
				timer: 4000,
				showConfirmButton: true,
			});
		} finally {
			if (!redirecting) hideAppSplash();
		}
	};

	useEffect(() => {
		handleGoogleLogin();
	}, []);

	if (errorMessage) {
		return (
			<div style={{ padding: "2rem", textAlign: "center" }}>
				<p style={{ color: "#b91c1c", marginBottom: "1rem" }}>{errorMessage}</p>
				<button
					type="button"
					onClick={() => navigate("/login", { replace: true })}
					style={{
						padding: "0.5rem 1rem",
						borderRadius: "0.5rem",
						border: "1px solid #cbd5e1",
						cursor: "pointer",
					}}
				>
					Quay lại trang đăng nhập
				</button>
			</div>
		);
	}

	return <p style={{ padding: "2rem", textAlign: "center" }}>Đang hoàn tất đăng nhập Google...</p>;
}

export default GoogleCallback;