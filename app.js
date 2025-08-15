/* ======================================================
   UTIL: Notification
====================================================== */
function notify(message, type = "success") {
  const el = document.getElementById("notification");
  if (!el) return;
  el.textContent = message;
  el.className = `notification show ${type === "error" ? "error" : "success"}`;
  // auto-hide
  setTimeout(() => {
    el.classList.remove("show");
  }, 2000);
}

/* ======================================================
   UTIL: LocalStorage Helpers
====================================================== */
function getUsers() {
  return JSON.parse(localStorage.getItem("users")) || [];
}
function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

function getCurrentUser() {
  return localStorage.getItem("currentUser") || null;
}
function setSession(username) {
  localStorage.setItem("isLogin", "true");
  localStorage.setItem("currentUser", username);
}
function clearSession() {
  localStorage.removeItem("isLogin");
  localStorage.removeItem("currentUser");
}

function notesKey(username){
  return `notes_${username}`;
}
function getNotes(username){
  return JSON.parse(localStorage.getItem(notesKey(username))) || [];
}
function saveNotes(username, notes){
  localStorage.setItem(notesKey(username), JSON.stringify(notes));
}

/* ======================================================
   PAGE ROUTER
====================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;

  if (page === "register") initRegisterPage();
  if (page === "login")    initLoginPage();
  if (page === "dashboard")initDashboardPage();
});

/* ======================================================
   REGISTER PAGE
====================================================== */
function initRegisterPage(){
  const form = document.getElementById("registerForm");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document.getElementById("regUsername").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirm  = document.getElementById("regConfirm").value;

    // Validasi dasar
    if (username.length < 4 || username.includes(" ")) {
      notify("❌ Username min. 4 karakter & tanpa spasi", "error");
      return;
    }
    if (password.length < 8) {
      notify("❌ Password min. 8 karakter", "error");
      return;
    }
    if (password !== confirm) {
      notify("❌ Konfirmasi password tidak sama", "error");
      return;
    }

    const users = getUsers();
    const exist = users.find(u => u.username.toLowerCase() === username.toLowerCase());
    if (exist) {
      notify("❌ Username sudah dipakai", "error");
      return;
    }

    // Simpan user baru
    users.push({ username, password }); // (Catatan: untuk latihan. Produksi sebaiknya hash.)
    saveUsers(users);

    notify("✅ Registrasi berhasil! Silakan login.");
    form.reset();
    setTimeout(() => location.href = "index.html", 800);
  });
}

/* ======================================================
   LOGIN PAGE
====================================================== */
function initLoginPage(){
  const form = document.getElementById("loginForm");
  if (!form) return;

  // remember me (prefill)
  const remembered = localStorage.getItem("rememberedUsername");
  if (remembered) {
    document.getElementById("loginUsername").value = remembered;
    document.getElementById("rememberMe").checked = true;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;
    const remember = document.getElementById("rememberMe").checked;

    if (!username || !password) {
      notify("❌ Username & password wajib diisi", "error");
      return;
    }

    const users = getUsers();
    const user = users.find(u => u.username === username);

    if (!user) {
      notify("❌ Username tidak ditemukan", "error");
      return;
    }
    if (user.password !== password) {
      notify("❌ Password salah", "error");
      return;
    }

    // Set session
    setSession(username);
    if (remember) localStorage.setItem("rememberedUsername", username);
    else localStorage.removeItem("rememberedUsername");

    notify("✅ Login berhasil!");
    setTimeout(() => location.href = "dashboard.html", 500);
  });
}

/* ======================================================
   DASHBOARD PAGE
====================================================== */
function initDashboardPage(){
  // Proteksi halaman
  if (localStorage.getItem("isLogin") !== "true") {
    location.href = "index.html";
    return;
  }

  const username = getCurrentUser();
  const welcome = document.getElementById("welcomeUser");
  if (welcome) welcome.textContent = `👋 Hai, ${username}`;

  const input = document.getElementById("noteInput");
  const addBtn = document.getElementById("addNoteBtn");
  const clearAllBtn = document.getElementById("clearAllBtn");
  const list = document.getElementById("noteList");
  const logoutBtn = document.getElementById("logoutBtn");

  let notes = getNotes(username);

  function render(){
    list.innerHTML = "";
    if (!notes.length){
      const empty = document.createElement("div");
      empty.className = "note-item";
      empty.innerHTML = `<span class="tag">Belum ada catatan. Tulis sesuatu ✨</span>`;
      list.appendChild(empty);
      return;
    }

    notes.forEach((text, idx) => {
      const row = document.createElement("div");
      row.className = "note-item";

      const p = document.createElement("div");
      p.className = "note-text";
      p.textContent = text;

      const actions = document.createElement("div");
      actions.className = "note-actions";

      const editBtn = document.createElement("button");
      editBtn.className = "btn";
      editBtn.textContent = "✏️ Edit";
      editBtn.addEventListener("click", () => {
        const updated = prompt("Ubah catatan:", notes[idx]);
        if (updated === null) return; // cancel
        if (!updated.trim()){
          notify("❌ Catatan tidak boleh kosong", "error");
          return;
        }
        notes[idx] = updated.trim();
        saveNotes(username, notes);
        render();
        notify("✅ Catatan diperbarui");
      });

      const delBtn = document.createElement("button");
      delBtn.className = "btn danger";
      delBtn.textContent = "🗑️ Hapus";
      delBtn.addEventListener("click", () => {
        if (!confirm("Yakin hapus catatan ini?")) return;
        notes.splice(idx, 1);
        saveNotes(username, notes);
        render();
        notify("🗑️ Catatan dihapus");
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      row.appendChild(p);
      row.appendChild(actions);
      list.appendChild(row);
    });
  }

  function addNote() {
    const text = (input.value || "").trim();
    if (!text){
      notify("❌ Catatan tidak boleh kosong", "error");
      return;
    }
    notes.push(text);
    saveNotes(username, notes);
    input.value = "";
    render();
    notify("✅ Catatan ditambahkan");
  }

  // Events
  addBtn?.addEventListener("click", addNote);
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addNote();
  });

  clearAllBtn?.addEventListener("click", () => {
    if (!notes.length) {
      notify("ℹ️ Tidak ada catatan untuk dihapus", "error");
      return;
    }
    if (!confirm("Hapus SEMUA catatan?")) return;
    notes = [];
    saveNotes(username, notes);
    render();
    notify("🧹 Semua catatan dihapus");
  });

  logoutBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    clearSession();
    notify("👋 Logout berhasil");
    setTimeout(() => location.href = "index.html", 500);
  });

  // First render
  render();
}
