const API_BASE = "";

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const messageEl = document.getElementById("message");

function showMessage(text, type = "error") {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.className = type;
}

async function handleAuth(endpoint, payload) {
  const response = await fetch(`${API_BASE}/api/auth/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  localStorage.setItem("ast_token", data.token);
  localStorage.setItem("ast_user_name", data.user.name);
  window.location.href = "/dashboard.html";
}

if (signupForm) {
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(signupForm);
    const payload = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password")
    };

    try {
      showMessage("Creating account...", "info");
      await handleAuth("signup", payload);
    } catch (error) {
      showMessage(error.message);
    }
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const payload = {
      email: formData.get("email"),
      password: formData.get("password")
    };

    try {
      showMessage("Logging in...", "info");
      await handleAuth("login", payload);
    } catch (error) {
      showMessage(error.message);
    }
  });
}