import { fetchWithAuth, getToken } from './auth';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function fetchMembers() {
    const res = await fetchWithAuth(`${BASE_URL}/members/`);
    if (!res.ok) throw new Error('Failed to fetch members');
    return res.json();
}

export async function createMember(memberData) {
    const res = await fetchWithAuth(`${BASE_URL}/members/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(memberData),
    });
    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.detail || 'Failed to create member');
    }
    return res.json();
}

export async function fetchMemberById(id) {
    const res = await fetchWithAuth(`${BASE_URL}/members/${id}`);
    if (!res.ok) throw new Error('Failed to fetch member details');
    return res.json();
}

export async function downloadExcelReport() {
    const token = getToken();
    if (!token) throw new Error('Not authenticated');
    const url = `${BASE_URL}/analytics/export/excel?token=${encodeURIComponent(token)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to generate Excel report');
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'FHFMS_Club_Report.xlsx';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
}

export async function downloadCsvReport() {
    const token = getToken();
    if (!token) throw new Error('Not authenticated');
    const url = `${BASE_URL}/analytics/export/csv?token=${encodeURIComponent(token)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to generate CSV report');
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'FHFMS_Financial_Report.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
}
