import { apiUrl } from "../../config/serverConfig";

// Web/desktop: "/api/auth" (qua proxy). App Android: http://<IP máy chủ>:8080/api/auth
const API_URL = () => apiUrl("/api/auth");

export async function login(username, password) {
    const response = await fetch(`${API_URL()}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            username,
            password
        }),
    });

    const data = await response.json();
    if (!response.ok) {
        throw data;
    }
    return data;
}

export async function loginGoogle() {
    const response = await fetch(`${API_URL()}/oauth-success`, {
        credentials: "include",
    });

    const rawText = await response.text();
    let data = null;
    if (rawText) {
        try {
            data = JSON.parse(rawText);
        } catch {
            data = null;
        }
    }

    if (!response.ok) {
        throw {
            status: response.status,
            message:
                data?.message ||
                (response.status === 401
                    ? "Không tìm thấy phiên đăng nhập Google. Vui lòng đăng nhập lại."
                    : `Đăng nhập Google thất bại (HTTP ${response.status}).`),
        };
    }

    if (!data) {
        throw { status: response.status, message: "Phản hồi đăng nhập Google không hợp lệ." };
    }
    return data;
}

export async function register(request) {
    const response = await fetch(`${API_URL()}/register`,{
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(request)
    });

    const data= await response.json();
    if(!response.ok){
        throw data;
    }
    return data;
}