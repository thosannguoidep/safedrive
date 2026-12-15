// HTTP Client chuẩn gọi REST API kèm JWT Bearer token
const API_BASE = "/api";

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = Session.getToken();
  if (token) headers.Authorization = "Bearer " + token;

  const res = await fetch(API_BASE + path, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }

  if (!res.ok) {
    const err = new Error((data && data.message) || "Có lỗi xảy ra, vui lòng thử lại");
    err.status = res.status;
    throw err;
  }
  return data;
}
