const token = localStorage.getItem("ast_token");

if (!token) {
  window.location.href = "/login.html";
}

const headers = {
  Authorization: `Bearer ${token}`
};

async function fetchJSON(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...headers,
      "Content-Type": "application/json"
    }
  });

  if (response.status === 401) {
    localStorage.clear();
    window.location.href = "/login.html";
    return;
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Failed request");
  }

  return data;
}

function renderLinks(containerId, links) {
  const root = document.getElementById(containerId);
  if (!root) return;

  root.innerHTML = "";
  links.forEach((link) => {
    const a = document.createElement("a");
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.className = "link-card";
    a.textContent = link.name;
    root.appendChild(a);
  });
}

async function loadDashboard() {
  try {
    const [me, quote, resources, streak] = await Promise.all([
      fetchJSON("/api/me"),
      fetchJSON("/api/quote"),
      fetchJSON("/api/resources"),
      fetchJSON("/api/streak/checkin", { method: "POST" })
    ]);

    const welcomeText = document.getElementById("welcomeText");
    const quoteText = document.getElementById("quoteText");
    const currentStreak = document.getElementById("currentStreak");
    const bestStreak = document.getElementById("bestStreak");
    const totalDays = document.getElementById("totalDays");

    welcomeText.textContent = `Hi ${me.user.name}, keep pushing towards your dream offer!`;
    quoteText.textContent = `\"${quote.quote}\"`;

    currentStreak.textContent = `${streak.currentStreak} days`;
    bestStreak.textContent = `${streak.bestStreak} days`;
    totalDays.textContent = `${streak.totalDays} days`;

    renderLinks("aptitudeLinks", resources.aptitude);
    renderLinks("codingLinks", resources.coding);
    renderLinks("communicationLinks", resources.communication);
    renderLinks("networkLinks", resources.networkAndJobs);
  } catch (error) {
    alert(error.message);
  }
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.clear();
  window.location.href = "/login.html";
});

loadDashboard();