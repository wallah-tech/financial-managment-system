const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const login = async (username, password) => {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
    });

    if (!response.ok) {
        throw new Error('Login failed');
    }

    const data = await response.json();
    localStorage.setItem('token', data.access_token);
    return data;
};

export const logout = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
};

export const getToken = () => {
    return typeof window !== 'undefined' ? localStorage.getItem('token') : null;
};

export const isAuthenticated = () => {
    return !!getToken();
};

export const getAuthHeader = () => {
    const token = getToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const fetchWithAuth = async (url, options = {}) => {
    const headers = {
        ...options.headers,
        ...getAuthHeader(),
    };

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
        logout();
    }

    return response;
};
