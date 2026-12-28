// ==================== 1. ULTRA-FAST REST API CONFIG (ZERO EXTERNAL SCRIPTS) ====================
const FIREBASE_API_KEY = "AIzaSyAHH9NQBYcX2LfKvvakiAIymnm4lCQ_cLo";
const FIREBASE_PROJECT_ID = "vijora-wealth";

const EMAILJS_PUBLIC_KEY = "Kpzlz2RVXgQE3A501";
const EMAILJS_SERVICE_ID = "service_5auhfs4";
const EMAILJS_TEMPLATE_ID = "template_a6keq89";

let generatedOTP = null;
let verifiedEmailAddress = null;

// ==================== 2. SESSION & DUPLICATE LOGIN GUARD ====================
function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem("vw_logged_user"));
  } catch {
    return null;
  }
}

function updateNavbarUI() {
  const user = getSavedUser();
  const btn = document.getElementById("clientAuthBtn");
  const welcomeHeading = document.querySelector("#view-dashboard .welcome-title h2");

  if (user && user.firstName) {
    if (btn) btn.textContent = "👤 " + user.firstName;
    if (welcomeHeading) welcomeHeading.textContent = "Welcome back, " + user.firstName;
  } else {
    if (btn) btn.textContent = "🔒 Client Login";
    if (welcomeHeading) welcomeHeading.textContent = "Welcome back, Investor";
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
        if (confirm("You are already logged in. Do you want to Logout?")) {
          localStorage.removeItem("vw_logged_user");
          updateNavbarUI();
          alert("Logged out successfully.");
        }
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

// ==================== 3. PAN DUPLICATE CHECK + SEND EMAIL OTP ====================
async function sendEmailOTP() {
  if (getSavedUser()) {
    alert("You are already logged in!");
    return;
  }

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
    // 1. Firestore REST API से जांचें कि PAN पहले से रजिस्टर तो नहीं है
    const panCheckUrl = `https://googleapis.com{FIREBASE_PROJECT_ID}/databases/(default)/documents/pan_registry/${pan}?key=${FIREBASE_API_KEY}`;
    const panRes = await fetch(panCheckUrl);

    if (panRes.ok) {
      alert("This PAN Card (" + pan + ") is already registered! Please login using your existing account.");
      sendBtn.disabled = false;
      sendBtn.textContent = "Send OTP";
      switchAuthTab("login");
      return;
    }

    // 2. 6-अंकों का OTP बनाएं और EmailJS REST API से तुरंत भेजें
    generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();
    verifiedEmailAddress = null;
    sendBtn.textContent = "Sending OTP...";

    const emailRes = await fetch("https://emailjs.com", {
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

// ==================== 4. VERIFY EMAIL OTP ====================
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

// ==================== 5. FINAL ACCOUNT CREATION & DATABASE SAVE ====================
async function handleFinalRegistration(e) {
  e.preventDefault();

  if (getSavedUser()) {
    alert("You are already logged in.");
    return;
  }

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
    // 1. Firebase Auth REST API से यूज़र बनाएं
    const signUpRes = await fetch(`https://googleapis.com{FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    });
    const signUpData = await signUpRes.json();
    if (!signUpRes.ok) {
      throw new Error(signUpData.error?.message || "Registration failed.");
    }

    const uid = signUpData.localId;
    const idToken = signUpData.idToken;

    // 2. Display Name अपडेट करें
    await fetch(`https://googleapis.com{FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, displayName: name, returnSecureToken: true })
    });

    // 3. Firestore में पूरा क्लाइंट प्रोफाइल सेव करें
    await fetch(`https://googleapis.com{FIREBASE_PROJECT_ID}/databases/(default)/documents/clients?documentId=${uid}&key=${FIREBASE_API_KEY}`, {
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

    // 4. PAN Registry में PAN लॉक करें ताकि दोबारा रजिस्ट्रेशन न हो सके
    await fetch(`https://googleapis.com{FIREBASE_PROJECT_ID}/databases/(default)/documents/pan_registry?documentId=${pan}&key=${FIREBASE_API_KEY}`, {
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
    localStorage.setItem("vw_logged_user", JSON.stringify({ uid, email, firstName, fullName: name, pan }));
    updateNavbarUI();

    alert("Registration Successful! Welcome to Vijora Wealth, " + firstName + ".");
    document.querySelector('[data-nav="dashboard"]')?.click();
  } catch (err) {
    alert("Registration Failed: " + err.message);
    createBtn.disabled = false;
    createBtn.textContent = "Complete Registration & Create Account →";
  }
}

// ==================== 6. CLIENT LOGIN ====================
async function handleClientLogin(e) {
  e.preventDefault();
  const email = document.getElementById("login-id").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const loginBtn = document.getElementById("btn-login-submit");

  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  try {
    const loginRes = await fetch(`https://googleapis.com{FIREBASE_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    });
    const loginData = await loginRes.json();
    if (!loginRes.ok) {
      throw new Error(loginData.error?.message || "Invalid email or password.");
    }

    const rawName = loginData.displayName || email.split("@")[0];
    const firstName = rawName.split(" ")[0].charAt(0).toUpperCase() + rawName.split(" ")[0].slice(1).toLowerCase();

    localStorage.setItem("vw_logged_user", JSON.stringify({
      uid: loginData.localId,
      email: email,
      firstName: firstName,
      fullName: rawName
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
