import { useEffect, useState } from "react";
import Form from "./components/Form.jsx";
import Wordmark from "../../assets/medigo-wordmark.png";
import "./login.css";

function greetingFor(hour) {
	if (hour < 11) return "Chào buổi sáng";
	if (hour < 13) return "Chào buổi trưa";
	if (hour < 18) return "Chào buổi chiều";
	return "Chào buổi tối";
}

const timeFormat = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false });
const dateFormat = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// Đồng hồ của ca làm việc: cập nhật đúng lúc sang phút mới.
function useNow() {
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		let timer;
		const tick = () => {
			const current = new Date();
			setNow(current);
			timer = window.setTimeout(tick, 60000 - (current.getSeconds() * 1000 + current.getMilliseconds()) + 50);
		};
		tick();
		return () => window.clearTimeout(timer);
	}, []);
	return now;
}

function Login() {
	const now = useNow();
	const date = dateFormat.format(now);

	return (
		<main className="login">
			<aside className="login-shift" aria-label="Thời gian hiện tại">
				<p className="login-shift__greeting">{greetingFor(now.getHours())}</p>
				<time className="login-shift__clock" dateTime={now.toISOString()}>
					{timeFormat.format(now)}
				</time>
				<p className="login-shift__date">{date.charAt(0).toUpperCase() + date.slice(1)}</p>

				<p className="login-shift__note">
					Cổng làm việc nội bộ dành cho Bác sĩ, Lễ tân và Quản trị viên.
					<br />
					Bệnh nhân vui lòng đặt lịch qua ứng dụng MediGo.
				</p>
			</aside>

			<section className="login-panel">
				<div className="login-panel__body">
					<img className="login-panel__wordmark" src={Wordmark} alt="MediGo" />
					<Form />
				</div>
			</section>
		</main>
	);
}

export default Login;
