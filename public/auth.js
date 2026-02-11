const saveUser = (user) => {
  localStorage.setItem("chatUser", JSON.stringify(user));
};

const getUser = () => {
  const raw = localStorage.getItem("chatUser");
  return raw ? JSON.parse(raw) : null;
};

$(document).ready(() => {
  const path = window.location.pathname;
  const existing = getUser();
  if ((path === "/login" || path === "/") && existing) {
    window.location.href = "/chat";
    return;
  }

  $("#signupForm").on("submit", async (e) => {
    e.preventDefault();
    $("#signupError").text("");
    const payload = {
      username: $("#username").val().trim(),
      firstname: $("#firstname").val().trim(),
      lastname: $("#lastname").val().trim(),
      password: $("#password").val()
    };
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        $("#signupError").text(data.error || "Signup failed");
        return;
      }
      window.location.href = "/login";
    } catch (err) {
      $("#signupError").text("Signup failed");
    }
  });

  $("#loginForm").on("submit", async (e) => {
    e.preventDefault();
    $("#loginError").text("");
    const payload = {
      username: $("#username").val().trim(),
      password: $("#password").val()
    };
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        $("#loginError").text(data.error || "Login failed");
        return;
      }
      saveUser(data.user);
      window.location.href = "/chat";
    } catch (err) {
      $("#loginError").text("Login failed");
    }
  });
});
