import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {
  getDatabase,
  ref,
  push
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';

// ==========================================
// 1. FIREBASE INITIALIZATION
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyAO2wQwrEGcj1PJ_aKYrU3BFXY-QG6Oi5Y",
  authDomain: "bantahay-1f719.firebaseapp.com",
  databaseURL: "https://bantahay-1f719-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "bantahay-1f719",
  storageBucket: "bantahay-1f719.firebasestorage.app",
  messagingSenderId: "628148127965",
  appId: "1:628148127965:web:a19039cb1c55ff3b55b334",
  measurementId: "G-K9QLBX8JB1"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// Redirect immediately if an operator is already authenticated
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.replace('index.html');
  }
});

// ==========================================
// 2. DOM ELEMENTS & STATE
// ==========================================
const authForm = document.getElementById('auth-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmGroup = document.getElementById('confirm-group');
const confirmInput = document.getElementById('confirm-password');
const submitBtn = document.getElementById('submit-btn');
const toggleModeBtn = document.getElementById('toggle-mode-btn');
const togglePrompt = document.getElementById('toggle-prompt');
const formTitle = document.getElementById('form-title');
const formSubtitle = document.getElementById('form-subtitle');
const forgotPasswordBtn = document.getElementById('forgot-password-btn');
const togglePwBtn = document.getElementById('toggle-pw-btn');
const authAlert = document.getElementById('auth-alert');

let isRegisterMode = false;

function showAlert(message, type = 'error') {
  authAlert.textContent = message;
  authAlert.className = `auth-alert ${type}`;
}

function clearAlert() {
  authAlert.textContent = '';
  authAlert.className = 'auth-alert hidden';
}

function formatAuthError(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid operator email or password.';
    case 'auth/email-already-in-use':
      return 'An operator account already exists with this email.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Try again later.';
    default:
      return 'Authentication failed. Check your connection and Firebase Auth settings.';
  }
}

async function logAuthEvent(email, actionText) {
  try {
    await push(ref(db, 'logs'), {
      badge: 'AUTH',
      message: `${actionText}: ${email}`,
      type: 'sys',
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }),
      timestamp: Date.now()
    });
  } catch (err) {
    console.warn('Could not log auth event:', err);
  }
}

// ==========================================
// 3. UI INTERACTIONS
// ==========================================
togglePwBtn.addEventListener('click', () => {
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  confirmInput.type = isHidden ? 'text' : 'password';
  togglePwBtn.textContent = isHidden ? 'Hide' : 'Show';
});

toggleModeBtn.addEventListener('click', () => {
  isRegisterMode = !isRegisterMode;
  clearAlert();

  if (isRegisterMode) {
    formTitle.textContent = 'Register Operator';
    formSubtitle.textContent = 'Create credentials to monitor Zone 01 sensors.';
    confirmGroup.classList.remove('hidden');
    confirmInput.required = true;
    forgotPasswordBtn.classList.add('hidden');
    submitBtn.textContent = 'Create Account';
    togglePrompt.textContent = 'Already have credentials?';
    toggleModeBtn.textContent = 'Sign In';
  } else {
    formTitle.textContent = 'Operator Sign In';
    formSubtitle.textContent = 'Authenticate to access Zone 01 telemetry & controls.';
    confirmGroup.classList.add('hidden');
    confirmInput.required = false;
    forgotPasswordBtn.classList.remove('hidden');
    submitBtn.textContent = 'Access Monitor';
    togglePrompt.textContent = 'Need operator credentials?';
    toggleModeBtn.textContent = 'Register Node Access';
  }
});

forgotPasswordBtn.addEventListener('click', async () => {
  clearAlert();
  const email = emailInput.value.trim();

  if (!email) {
    showAlert('Enter your operator email above to receive a reset link.', 'error');
    emailInput.focus();
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showAlert(`Password reset link sent to ${email}.`, 'success');
  } catch (err) {
    showAlert(formatAuthError(err.code), 'error');
  }
});

// ==========================================
// 4. FORM SUBMISSION (SIGN IN / REGISTER)
// ==========================================
authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearAlert();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showAlert('Please fill in both email and password.', 'error');
    return;
  }

  if (isRegisterMode && password !== confirmInput.value) {
    showAlert('Passwords do not match.', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = isRegisterMode ? 'Creating Account...' : 'Authenticating...';

  try {
    if (isRegisterMode) {
      await createUserWithEmailAndPassword(auth, email, password);
      await logAuthEvent(email, 'New operator registered');
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      await logAuthEvent(email, 'Operator signed in');
    }
    window.location.replace('index.html');
  } catch (err) {
    showAlert(formatAuthError(err.code), 'error');
    submitBtn.disabled = false;
    submitBtn.textContent = isRegisterMode ? 'Create Account' : 'Access Monitor';
  }
});