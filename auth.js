// ==================== 1. LIVE CONFIGURATION (VIJORA WEALTH) ====================
const firebaseConfig = {
  apiKey: "AIzaSyAHH9NQBYcX2LfKvvakiAIymnm4lCQ_cLo",
  authDomain: "firebaseapp.com",
  projectId: "vijora-wealth",
  storageBucket: "vijora-wealth.firebasestorage.app",
  messagingSenderId: "629158204422",
  appId: "1:629158204422:web:f740b645eefd8538641f87",
  measurementId: "G-K3HLEDZMP5"
};

const EMAILJS_PUBLIC_KEY = "Kpzlz2RVXgQE3A501";
const EMAILJS_SERVICE_ID = "service_5auhfs4";
const EMAILJS_TEMPLATE_ID = "template_a6keq89";

if (typeof firebase !== "undefined" && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = typeof firebase !== "undefined" ? firebase.auth() : null;
const db = typeof firebase !== "undefined" ? firebase.firestore() : null;
if (typeof emailjs !== "undefined") {
  emailjs.init(EMAILJS_PUBLIC_KEY);
}

let generatedOTP = null;
let verifiedEmailAddress = null;

// ==================== 2. SESSION & DUPLICATE LOGIN GUARD ====================
document.addEventListener("DOMContentLoaded", () => {
  const oldBtn = document.getElementById("clientAuthBtn");
  if (oldBtn) {
    const newBtn = oldBtn.cloneNode(true);
    oldBtn.parentNode.replaceChild(newBtn, oldBtn);
    newBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (auth && auth.currentUser) {
        if (confirm("You are already logged in. Do you want to Logout?")) {
          auth.signOut();
        }
      } else {
        document.querySelectorAll(".page-view").forEach(v => v.classList.remove("active"));
        document.getElementById("view-client-auth")?.classList.add("active");
        document.querySelectorAll("#mainNav a").forEach(a => a.classList.remove("active"));
      }
    });
  }
});

if (auth) {
  auth.onAuthStateChanged((user) => {
    const btn = document.getElementById("clientAuthBtn");
    const welcomeHeading = document.querySelector("#view-dashboard .welcome-title h2");

    if (user) {
      let firstName = user.displayName ? user.displayName.trim().split(" ")[0] : user.email.split("@")[0];
      firstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();

      if (btn) btn.textContent = "👤 " + firstName;
      if (welcomeHeading) welcomeHeading.textContent = "Welcome back, " + firstName;

      if (document.getElementById("view-client-auth")?.classList.contains("active")) {
        document.querySelector('[data-nav="dashboard"]')?.click();
      }
    } else {
      if (btn) btn.textContent = "🔒 Client Login";
      if (welcomeHeading) welcomeHeading.textContent = "Welcome back, Investor";
    }
  });
}

function switchAuthTab(mode) {
  if (auth && auth.currentUser && mode === "signup") {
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
  if (!db || typeof emailjs === "undefined") {
    alert("Please wait 2 seconds for secure services to finish loading, then try again.");
    return;
  }
  if (auth && auth.currentUser) {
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
    const panDoc = await db.collection("pan_registry").doc(pan).get();
    if (panDoc.exists) {
      alert("This PAN Card (" + pan + ") is already registered! Please login using your existing account.");
      sendBtn.disabled = false;
      sendBtn.textContent = "Send OTP";
      switchAuthTab("login");
      return;
    }

    generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();
    verifiedEmailAddress = null;

    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      to_name: name,
      to_email: email,
      otp_code: generatedOTP
    });

    document.getElementById("otp-verify-box").style.display = "block";
    document.getElementById("otp-status-msg").style.color = "#8A6D1B";
    document.getElementById("otp-status-msg").textContent = "OTP sent to " + email + ". Please check Inbox/Spam.";
    sendBtn.textContent = "Resend OTP";
    sendBtn.disabled = false;
  } catch (err) {
    alert("Error: " + (err.text || err.message));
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

  if (!auth || !db) {
    alert("Database service not loaded yet. Please refresh the page.");
    return;
  }
  if (auth.currentUser) {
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
  createBtn.textContent = "Saving Profile...";

  try {
    const panRef = db.collection("pan_registry").doc(pan);
    const panCheck = await panRef.get();
    if (panCheck.exists) {
      throw new Error("This PAN Card is already registered.");
    }

    const userCred = await auth.createUserWithEmailAndPassword(email, password);
    const uid = userCred.user.uid;
    await userCred.user.updateProfile({ displayName: name });

    await db.collection("clients").doc(uid).set({
      uid: uid,
      fullName: name,
      panNumber: pan,
      mobile: phone,
      email: email,
      emailVerified: true,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    await panRef.set({
      uid: uid,
      email: email,
      registeredAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    alert("Registration Successful! Welcome to Vijora Wealth, " + name + ".");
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
  if (!auth) {
    alert("Authentication service is loading. Please try again in a second.");
    return;
  }

  const email = document.getElementById("login-id").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;
  const loginBtn = document.getElementById("btn-login-submit");

  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  try {
    await auth.signInWithEmailAndPassword(email, password);
    document.querySelector('[data-nav="dashboard"]')?.click();
  } catch (err) {
    alert("Login Error: " + err.message);
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Login to Dashboard →";
  }
}
