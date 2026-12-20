// Quản lý phiên đăng nhập hỗ trợ cả Ghi nhớ đăng nhập (localStorage) và Phiên tạm thời theo tab (sessionStorage)
const Session = {
  TOKEN_KEY: "sd_token",
  USER_KEY: "sd_user",

  getToken() {
    return localStorage.getItem(this.TOKEN_KEY) || sessionStorage.getItem(this.TOKEN_KEY);
  },

  getUser() {
    try {
      const raw = localStorage.getItem(this.USER_KEY) || sessionStorage.getItem(this.USER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.role === "auditor") {
        parsed.role = "accountant";
      }
      return parsed;
    } catch (e) {
      return null;
    }
  },

  save(token, user, remember = true) {
    const target = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;
    other.removeItem(this.TOKEN_KEY);
    other.removeItem(this.USER_KEY);
    target.setItem(this.TOKEN_KEY, token);
    target.setItem(this.USER_KEY, JSON.stringify(user));
  },

  clear() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    sessionStorage.removeItem(this.TOKEN_KEY);
    sessionStorage.removeItem(this.USER_KEY);
  },
};
