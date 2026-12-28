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

// नाम से सिर्फ First Name निकालें (जैसे "Vijay Kumar" -> "Vijay")
function getFirstName(rawText) {
  const clean = rawText.includes("@") ? rawText.split("@")[0] : rawText;
  const firstWord = clean.trim().split(/[\s._-]+/)[0];
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();
}

function handleClientSignup(e) {
  e.preventDefault();
  const fullName = document.getElementById("signup-name").value.trim();
  const firstName = getFirstName(fullName);
  localStorage.setItem("vw_client_first_name", firstName);

  alert("Account created for " + firstName + "! Please login now.");
  switchAuthTab("login");
}

function handleClientLogin(e) {
  e.preventDefault();
  const savedFirstName = localStorage.getItem("vw_client_first_name");
  const rawInput = document.getElementById("login-id").value.trim();
  const displayName = savedFirstName || getFirstName(rawInput);

  const btn = document.getElementById("clientAuthBtn");
  if (btn) btn.textContent = "👤 " + displayName;

  // डैशबोर्ड पर भी "Welcome back, Vijay" अपडेट करें
  const welcomeHeading = document.querySelector("#view-dashboard .welcome-title h2");
  if (welcomeHeading) welcomeHeading.textContent = "Welcome back, " + displayName;

  document.querySelector('[data-nav="dashboard"]')?.click();
}
