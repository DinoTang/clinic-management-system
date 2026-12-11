import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { User, Lock, Eye, EyeSlash } from "@boxicons/react";
import Swal from "sweetalert2";
import { login as loginApi } from "../../../services/auth/authService.js";
import { USER_STATUS, USER_ROLE } from "../../../enums/index.js";
import { normalizeRole } from "../../../desktop/roles.js";

function Form() {
	const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
	const { login: loginContext } = useAuth();
	const navigate = useNavigate();

    async function handleLogin(event) {
        event.preventDefault();

        setError(null);
        setLoading(true);

        try {
            const data = await loginApi(username, password);
            const userWithIds = {
                ...data.user,
                doctorId: data.doctorId,
                staffId: data.staffId,
                patientId: data.patientId,
            };
            loginContext(data.token, userWithIds);

            const normalizedRole = normalizeRole(data?.user?.role);

            // Lưu phiên làm việc đồng bộ cho role workspace desktop
            sessionStorage.setItem(
                "clinic-staff-session",
                JSON.stringify({
                    mode: "database",
                    token: data.token,
                    role: normalizedRole || data.user.role,
                    user: userWithIds,
                    doctorId: data.doctorId,
                    staffId: data.staffId,
                })
            );

			Swal.fire({
			    icon: "success",
			    title: "Đăng nhập thành công",
			    text: "Chào mừng bạn quay trở lại!",
			    timer: 2000,
	        showConfirmButton: true,
		    });

			if (data.user.status == USER_STATUS.LOCKED) {
				Swal.fire({
				    icon: "error",
				    title: "Đăng nhập từ chối",
				    text: `Tài khoản ${data.user.username} đã bị khóa`,
				    timer: 5000,
		        showConfirmButton: true,
			    });
			    navigate("/");
			    return;
			}
			
			if (normalizedRole === "ADMIN" || data.user.role == USER_ROLE.DEV || data.user.role == "DEV" || data.user.role == "Nhà phát triển") {
				navigate("/admin");
			} else if (normalizedRole === "STAFF") {
				navigate("/staff");
			} else if (normalizedRole === "DOCTOR") {
				navigate("/doctor");
			} else if (normalizedRole === "PATIENT" || data.user.role == USER_ROLE.PATIENT) {
				sessionStorage.setItem(
					"clinic-patient-session",
					JSON.stringify({
						token: data.token,
						patient: {
							patientId: data.patientId,
							fullName: data.user.fullName,
							role: data.user.role,
							phone: data.user.phone,
							email: data.user.email,
						},
					})
				);
				localStorage.removeItem("clinic-patient-session");
				navigate("/patient");
			} else {
				navigate("/");
			}

        } catch (error) {
        	setError(error);
        	const msg = error?.message || error?.error || "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.";
			Swal.fire({
			    icon: "error",
			    title: "Đăng nhập thất bại",
			    text: msg,
			    timer: 3000,
		        showConfirmButton: true,
		    });
        } finally {
            setLoading(false);
        }
    }

    function togglePassword() {
	    setShowPassword(!showPassword);
	}

	const errorText =
		error && !error.username && !error.password
			? error.message || error.error || "Đăng nhập thất bại. Kiểm tra lại tên đăng nhập và mật khẩu."
			: "";

	return (
		<form onSubmit={handleLogin} className="login-form" noValidate>

			<div className={`login-field${error?.username ? " has-error" : ""}`}>
				<label htmlFor="username">Tên đăng nhập</label>
				<div className="login-field__box">
					<User aria-hidden="true" />
					<input
						id="username"
						name="username"
						type="text"
						autoComplete="username"
						autoFocus
						value={username}
						onChange={(event) => setUsername(event.target.value)}
						placeholder="Nhập tên đăng nhập"
					/>
				</div>
				{error?.username && <p className="login-field__error">{error.username}</p>}
			</div>

			<div className={`login-field${error?.password ? " has-error" : ""}`}>
				<label htmlFor="password">Mật khẩu</label>
				<div className="login-field__box">
					<Lock aria-hidden="true" />
					<input
						id="password"
						name="password"
						type={showPassword ? "text" : "password"}
						autoComplete="current-password"
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						placeholder="Nhập mật khẩu"
					/>
					<button
						type="button"
						className="login-field__toggle"
						onClick={togglePassword}
						aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
						aria-pressed={showPassword}
					>
						{showPassword ? <EyeSlash /> : <Eye />}
					</button>
				</div>
				{error?.password && <p className="login-field__error">{error.password}</p>}
			</div>

			<button type="submit" className="login-form__submit" disabled={loading}>
				{loading ? "Đang đăng nhập…" : "Đăng nhập"}
			</button>

			{errorText && (
				<p className="login-form__alert" role="alert">{errorText}</p>
			)}

			<p className="login-form__help">
				Gặp sự cố đăng nhập? Liên hệ Quản trị viên để được hỗ trợ.
			</p>
		</form>
	);
}
export default Form;
