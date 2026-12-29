// ==================== 1. COMPLETE REST API CONFIG ====================
const FIREBASE_API_KEY = "AIzaSyAHH9NQBYcX2LfKvvakiAIymnm4lCQ_cLo";
const FIREBASE_PROJECT_ID = "vijora-wealth";

const EMAILJS_PUBLIC_KEY = "Kpzlz2RVXgQE3A501";
const EMAILJS_SERVICE_ID = "service_5auhfs4";
const EMAILJS_TEMPLATE_ID = "template_a6keq89";

const FIRESTORE_BASE = ["https://firestore.", "googleapis.com", "/v1/projects/", FIREBASE_PROJECT_ID, "/databases/(default)/documents"].join("");
const AUTH_BASE = ["https://identitytoolkit.", "googleapis.com", "/v1/accounts"].join("");
const EMAILJS_URL = ["https://api.", "emailjs.com", "/api/v1.0/email/send"].join("");

let generatedOTP = null;
let verifiedEmailAddress = null;

function getSavedUser() {
  try { return JSON.parse(localStorage.getItem("vw_logged_user")); } catch { return null; }
}

// ==================== 2. UPDATE UI & CLIENT PROFILE CARD ====================
function updateNavbarUI() {
  const user = getSavedUser();
  const btn = document.getElementById("clientAuthBtn");
  const welcomeHeading = document.querySelector("#view-dashboard .welcome-title h2");
  const profileCard = document.getElementById("clientProfileCard");

  if (user && user.firstName) {
    if (btn) btn.textContent = "👤 " + user.firstName;
    if (welcomeHeading) welcomeHeading.textContent = "Welcome back, " + user.firstName;

    if (profileCard) {
      profileCard.style.display = "flex";
      const initials = (user.fullName || user.firstName).split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
      document.getElementById("profAvatar").textContent = initials || "VW";
      document.getElementById("profFullName").textContent = user.fullName || user.firstName;
      document.getElementById("profPanNumber").textContent = user.pan || "Verified";
      document.getElementById("profMobile").textContent = user.mobile || "Registered";
      document.getElementById("profEmail").textContent = user.email || "";
    }
  } else {
    if (btn) btn.textContent = "🔒 Client Login";
    if (welcomeHeading) welcomeHeading.textContent = "Welcome back, Investor";
    if (profileCard) profileCard.style.display = "none";
  }
}

function logoutClient() {
  if (confirm("Are you sure you want to logout from Vijora Wealth?")) {
    localStorage.removeItem("vw_logged_user");
    updateNavbarUI();
    document.getElementById("view-client-auth")?.classList.remove("active");
    alert("You have been logged out safely.");
    document.querySelector('[data-nav="dashboard"]')?.click();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateNavbarUI();
  const oldBtn = document.getElementById("clientAuthBtn");
  if (oldBtn) {
    const newBtn = oldBtn.cloneNode(true);
    oldBtn.parentNode.replaceChild(newBtn, oldBtn);
    newBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (getSavedUser()) {
        logoutClient();
      } else {
        document.querySelectorAll(".page-view").forEach(v => v.classList.remove("active"));
        document.getElementById("view-client-auth")?.classList.add("active");
        document.querySelectorAll("#mainNav a").forEach(a => a.classList.remove("active"));
      }
    });
  }
});

function switchAuthTab(mode) {
  if (getSavedUser() && mode === "signup") {
    alert("You are already logged in. New registration is not allowed while logged in.");
    document.querySelector('[data-nav="dashboard"]')?.click();
    return;
  }
  document.getElementById("login-form").style.display = mode === "login" ? "block" : "none";
  document.getElementById("signup-form").style.display = mode === "signup" ? "block" : "none";
  document.getElementById("tab-login").classList.toggle("active", mode === "login");
  document.getElementById("tab-signup").classList.toggle("active", mode === "signup");
}

// ==================== 3. FORGOT PASSWORD (EMAIL RESET LINK) ====================
async function handleForgotPassword(e) {
  e.preventDefault();
  const prefilledEmail = document.getElementById("login-id")?.value.trim() || "";
  const email = prompt("Enter your registered Email ID to receive a Password Reset link:", prefilledEmail);

  if (!email) return;
  if (!email.includes("@")) {
    alert("Please enter a valid Email Address.");
    return;
  }

  try {
    const res = await fetch(`${AUTH_BASE}:sendOobCode?key=${FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestType: "PASSWORD_RESET",
        email: email.trim().toLowerCase()
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || "Could not send password reset email.");
    }
    alert("✅ Password reset link has been sent to " + email + ". Please check your Inbox and Spam folder.");
  } catch (err) {
    alert("Reset Error: " + err.message);
  }
}

// ==================== 4. PAN CHECK + SEND EMAIL OTP ====================
async function sendEmailOTP() {
  if (getSavedUser()) return alert("You are already logged in!");

  const name = document.getElementById("signup-name").value.trim();
  const pan = document.getElementById("signup-pan").value.trim().toUpperCase();
  const email = document.getElementById("signup-email").value.trim().toLowerCase();
  const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

  if (!name) return alert("Please enter your Full Name as per PAN.");
  if (!panRegex.test(pan)) return alert("Invalid PAN Card format (e.g., ABCDE1234F).");
  if (!email || !email.includes("@")) return alert("Please enter a valid Email Address.");

  const sendBtn = document.getElementById("btn-send-otp");
  sendBtn.disabled = true;
  sendBtn.textContent = "Checking PAN...";

  try {
    const panCheckUrl = `${FIRESTORE_BASE}/pan_registry/${pan}?key=${FIREBASE_API_KEY}`;
    const panRes = await fetch(panCheckUrl);

    if (panRes.ok) {
      alert("This PAN Card (" + pan + ") is already registered! Please login using your existing account.");
      sendBtn.disabled = false;
      sendBtn.textContent = "Send OTP";
      switchAuthTab("login");
      return;
    }

    generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();
    verifiedEmailAddress = null;
    sendBtn.textContent = "Sending OTP...";

    const emailRes = await fetch(EMAILJS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: {
          to_name: name,
          to_email: email,
          otp_code: generatedOTP
        }
      })
    });

    if (!emailRes.ok) {
      const errText = await emailRes.text();
      throw new Error("EmailJS Error: " + errText);
    }

    document.getElementById("otp-verify-box").style.display = "block";
    document.getElementById("otp-status-msg").style.color = "#8A6D1B";
    document.getElementById("otp-status-msg").textContent = "OTP sent to " + email + ". Please check Inbox/Spam.";
    sendBtn.textContent = "Resend OTP";
    sendBtn.disabled = false;
  } catch (err) {
    alert("Error: " + err.message);
    sendBtn.disabled = false;
    sendBtn.textContent = "Send OTP";
  }
}

// ==================== 5. VERIFY EMAIL OTP ====================
function verifyEmailOTP() {
  const enteredOTP = document.getElementById("signup-otp").value.trim();
  const currentEmail = document.getElementById("signup-email").value.trim().toLowerCase();

  if (!generatedOTP || enteredOTP !== generatedOTP) {
    alert("Incorrect OTP! Please enter the exact 6-digit code sent to your email.");
    return;
  }

  verifiedEmailAddress = currentEmail;
  document.getElementById("otp-status-msg").style.color = "#0F766E";
  document.getElementById("otp-status-msg").textContent = "✅ Email Verified Successfully!";
  document.getElementById("signup-email").readOnly = true;
  document.getElementById("signup-pan").readOnly = true;

  const createBtn = document.getElementById("btn-create-account");
  createBtn.disabled = false;
  createBtn.style.opacity = "1";
  createBtn.style.cursor = "pointer";
  createBtn.textContent = "Complete Registration & Create Account →";
}

// ==================== 6. FINAL ACCOUNT CREATION & DATABASE SAVE ====================
async function handleFinalRegistration(e) {
  e.preventDefault();
  if (getSavedUser()) return alert("You are already logged in.");

  const name = document.getElementById("signup-name").value.trim();
  const pan = document.getElementById("signup-pan").value.trim().toUpperCase();
  const phone = document.getElementById("signup-phone").value.trim();
  const email = document.getElementById("signup-email").value.trim().toLowerCase();
  const password = document.getElementById("signup-password").value;

  if (!verifiedEmailAddress || verifiedEmailAddress !== email) {
    alert("Please verify your Email OTP before creating an account.");
    return;
  }

  const createBtn = document.getElementById("btn-create-account");
  createBtn.disabled = true;
  createBtn.textContent = "Creating Account...";

  try {
    const signUpRes = await fetch(`${AUTH_BASE}:signUp?key=${FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    });
    const signUpData = await signUpRes.json();
    if (!signUpRes.ok) throw new Error(signUpData.error?.message || "Registration failed.");

    const uid = signUpData.localId;
    const idToken = signUpData.idToken;

    await fetch(`${AUTH_BASE}:update?key=${FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, displayName: name, returnSecureToken: true })
    });

    await fetch(`${FIRESTORE_BASE}/clients?documentId=${uid}&key=${FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${idToken}` },
      body: JSON.stringify({
        fields: {
          uid: { stringValue: uid },
          fullName: { stringValue: name },
          panNumber: { stringValue: pan },
          mobile: { stringValue: phone },
          email: { stringValue: email },
          emailVerified: { booleanValue: true }
        }
      })
    });

    await fetch(`${FIRESTORE_BASE}/pan_registry?documentId=${pan}&key=${FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${idToken}` },
      body: JSON.stringify({
        fields: {
          uid: { stringValue: uid },
          email: { stringValue: email }
        }
      })
    });

    const firstName = name.split(" ")[0].charAt(0).toUpperCase() + name.split(" ")[0].slice(1).toLowerCase();
    localStorage.setItem("vw_logged_user", JSON.stringify({ uid, email, firstName, fullName: name, pan, mobile: phone }));
    updateNavbarUI();

    alert("Registration Successful! Welcome to Vijora Wealth, " + firstName + ".");
    document.querySelector('[data-nav="dashboard"]')?.click();
  } catch (err) {
    alert("Registration Failed: " + err.message);
    createBtn.disabled = false;
    createBtn.textContent = "Complete Registration & Create Account →";
  }
}

// ==================== 7. CLIENT LOGIN (FETCHES FULL PROFILE FROM FIRESTORE) ====================
async function handleClientLogin(e) {
  e.preventDefault();
  const email = document.getElementById("login-id").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const loginBtn = document.getElementById("btn-login-submit");

  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  try {
    const loginRes = await fetch(`${AUTH_BASE}:signInWithPassword?key=${FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    });
    const loginData = await loginRes.json();
    if (!loginRes.ok) throw new Error(loginData.error?.message || "Invalid email or password.");

    const uid = loginData.localId;
    const idToken = loginData.idToken;
    let fullName = loginData.displayName || email.split("@")[0];
    let pan = "Verified";
    let mobile = "Registered";

    // Firestore से क्लाइंट का असली PAN और मोबाइल नंबर लाएं
    try {
      const profileRes = await fetch(`${FIRESTORE_BASE}/clients/${uid}?key=${FIREBASE_API_KEY}`, {
        headers: { "Authorization": `Bearer ${idToken}` }
      });
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        if (profileData.fields) {
          fullName = profileData.fields.fullName?.stringValue || fullName;
          pan = profileData.fields.panNumber?.stringValue || pan;
          mobile = profileData.fields.mobile?.stringValue || mobile;
        }
      }
    } catch (_) {}

    const firstName = fullName.split(" ")[0].charAt(0).toUpperCase() + fullName.split(" ")[0].slice(1).toLowerCase();

    localStorage.setItem("vw_logged_user", JSON.stringify({
      uid: uid,
      email: email,
      firstName: firstName,
      fullName: fullName,
      pan: pan,
      mobile: mobile
    }));
    updateNavbarUI();
    document.querySelector('[data-nav="dashboard"]')?.click();
  } catch (err) {
    alert("Login Error: " + err.message);
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Login to Dashboard →";
  }
}
