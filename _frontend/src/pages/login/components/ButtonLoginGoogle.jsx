import { useEffect, useRef, useState } from "react";
import IconGG from "../../../assets/icon_gg.png";
import { getServerUrl } from "../../../config/serverConfig";
import { mountWebGoogleButton } from "../../../mobile/services/webGoogleAuth";

function ButtonLoginGoogle({
	classname = "",
	disabled = false,
	onStart,
	onSuccess,
	onError,
}) {
	const containerRef = useRef(null);
	const [gisReady, setGisReady] = useState(false);
	const [initError, setInitError] = useState(null);
	const callbacksRef = useRef({ onStart, onSuccess, onError });

	useEffect(() => {
		callbacksRef.current = { onStart, onSuccess, onError };
	}, [onStart, onSuccess, onError]);

	const hasSuccessHandler = Boolean(onSuccess);

	useEffect(() => {
		if (!hasSuccessHandler) return undefined;

		let cancelled = false;

		mountWebGoogleButton({
			container: containerRef.current,
			onStart: () => callbacksRef.current.onStart?.(),
			onSuccess: (data) => callbacksRef.current.onSuccess?.(data),
			onError: (err) => callbacksRef.current.onError?.(err),
		})
			.then(() => {
				if (!cancelled) {
					setInitError(null);
					setGisReady(true);
				}
			})
			.catch((error) => {
				if (!cancelled) {
					setGisReady(false);
					setInitError(error);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [hasSuccessHandler]);

	const handleFallbackLogin = async () => {
		if (onSuccess && initError) {
			try {
				setInitError(null);
				await mountWebGoogleButton({
					container: containerRef.current,
					onStart: () => callbacksRef.current.onStart?.(),
					onSuccess: (data) => callbacksRef.current.onSuccess?.(data),
					onError: (err) => callbacksRef.current.onError?.(err),
				});
				setGisReady(true);
				return;
			} catch (retryError) {
				setInitError(retryError);
				if (retryError?.code === "ERR_NETWORK" || retryError?.response) {
					callbacksRef.current.onError?.(retryError);
					return;
				}
			}
		}

		const backendOrigin = (
			getServerUrl() ||
			import.meta.env.VITE_BACKEND_URL ||
			"http://localhost:8080"
		).replace(/\/+$/, "");
		window.location.href = `${backendOrigin}/oauth2/authorization/google`;
	};

	if (onSuccess) {
		return (
			<div
				className={`auth-google-wrapper ${classname}`}
				style={disabled ? { pointerEvents: "none", opacity: 0.65 } : undefined}
			>
				<button
					onClick={!gisReady ? handleFallbackLogin : undefined}
					disabled={disabled}
					type="button"
					tabIndex={gisReady ? -1 : 0}
					className="auth-google-button"
				>
					<img src={IconGG} alt="" className="auth-google-icon" />
					<span>{disabled ? "Đang đăng nhập..." : "Đăng nhập với Google"}</span>
				</button>
				<div
					ref={containerRef}
					aria-hidden={!gisReady}
					className={`auth-google-gis-overlay${gisReady ? " is-ready" : ""}`}
				/>
			</div>
		);
	}

	return (
		<button
			onClick={handleFallbackLogin}
			disabled={disabled}
			type="button"
			className={`auth-google-button ${classname}`}
		>
			<img src={IconGG} alt="" className="auth-google-icon" />
			<span>Đăng nhập với Google</span>
		</button>
	);
}

export default ButtonLoginGoogle;
