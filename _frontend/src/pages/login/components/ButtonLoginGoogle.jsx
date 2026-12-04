import IconGG from "../../../assets/icon_gg.png";
import { getServerUrl } from "../../../config/serverConfig";

function ButtonLoginGoogle({classname}){
	const handleGoogleLogin = async () => {
		const backendOrigin = (
			getServerUrl() ||
			import.meta.env.VITE_BACKEND_URL ||
			"http://localhost:8080"
		).replace(/\/+$/, "");
		window.location.href = `${backendOrigin}/oauth2/authorization/google`;
	}
	return (
		<>
			<button
				onClick={handleGoogleLogin}
				type="button"
				className="flex flex-row items-center gap-2 !p-3 border rounded-[1rem] font-bold justify-center cursor-pointer">
				<img src={IconGG} className="w-[2rem] h-[2rem]"/>
				Đăng nhập với Google
			</button>
		</>
		);
}

export default ButtonLoginGoogle;