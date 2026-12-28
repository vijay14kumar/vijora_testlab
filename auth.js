document.addEventListener("DOMContentLoaded", () => {
  const oldBtn = document.getElementById("clientAuthBtn");
  if (oldBtn) {
    const newBtn = oldBtn.cloneNode(true);
    oldBtn.parentNode.replaceChild(newBtn, oldBtn);
    newBtn.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelectorAll(".page-view").forEach(v => v.classList.remove("active"));
      document.getElementById("view-client-auth")?.classList.add("active");
      document.querySelectorAll("#mainNav a").forEach(a => a.classList.remove("active"));
    });
  }
});

function switchAuthTab(mode) {
  document.getElementById("login-form").style.display = mode === "login" ? "block" : "none";
  document.getElementById("signup-form").style.display = mode === "signup" ? "block" : "none";
  document.getElementById("tab-login").classList.toggle("active", mode === "login");
  document.getElementById("tab-signup").classList.toggle("active", mode === "signup");
}

function handleClientLogin(e) {
  e.preventDefault();
  const id = document.getElementById("login-id").value.trim().toUpperCase();
  const btn = document.getElementById("clientAuthBtn");
  if (btn) btn.textContent = "👤 " + id;
  document.querySelector('[data-nav="dashboard"]')?.click();
}

function handleClientSignup(e) {
  e.preventDefault();
  alert("Account created! Please login now.");
  switchAuthTab("login");
}
