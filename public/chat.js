let socket = null;
let currentRoom = "";
let currentPrivateUser = "";
let typingTimeout = null;

const getUser = () => {
  const raw = localStorage.getItem("chatUser");
  return raw ? JSON.parse(raw) : null;
};

const appendMessage = (msg, isSystem = false) => {
  const container = $("#chatWindow");
  const safeMessage = $("<div>").text(msg.message || msg).html();
  const safeUser = msg.from_user ? $("<div>").text(msg.from_user).html() : "";
  const date = msg.date_sent ? msg.date_sent : "";

  const html = `
    <div class="message ${isSystem ? "system" : ""}">
      ${isSystem ? "" : `<div><strong>${safeUser}</strong></div>`}
      <div>${safeMessage}</div>
      ${date ? `<div class="meta">${date}</div>` : ""}
    </div>
  `;
  container.append(html);
  container.scrollTop(container[0].scrollHeight);
};

const clearChat = () => {
  $("#chatWindow").html("");
};

const setRoomLabel = (label) => {
  $("#activeRoomLabel").text(label);
};

const setTypingIndicator = (text) => {
  $("#typingIndicator").text(text || "");
};

const setMemberList = (members) => {
  const list = $("#memberList");
  list.html("");
  if (!members || members.length === 0) {
    list.append(`<li class="list-group-item">No members</li>`);
    return;
  }
  members.forEach((member) => {
    list.append(`<li class="list-group-item">${member}</li>`);
  });
};

const loadRooms = async () => {
  const res = await fetch("/api/rooms");
  const data = await res.json();
  const list = $("#roomList");
  list.html("");
  data.rooms.forEach((room) => {
    const item = $(
      `<li class="list-group-item d-flex justify-content-between align-items-center">
        <span>${room}</span>
        <button class="btn btn-sm btn-primary">Join</button>
      </li>`
    );
    item.find("button").on("click", () => joinRoom(room));
    list.append(item);
  });
};

const loadUsers = async (selfUser) => {
  const res = await fetch("/api/users");
  const data = await res.json();
  const select = $("#privateUser");
  select.html(`<option value="">Select user</option>`);
  data.users
    .filter((u) => u.username !== selfUser.username)
    .forEach((user) => {
      select.append(`<option value="${user.username}">${user.username}</option>`);
    });
};

const loadGroupMessages = async (room) => {
  const res = await fetch(`/api/messages/group?room=${encodeURIComponent(room)}`);
  const data = await res.json();
  clearChat();
  data.messages.forEach((msg) => appendMessage(msg));
};

const loadPrivateMessages = async (selfUser, otherUser) => {
  const url = `/api/messages/private?userA=${encodeURIComponent(
    selfUser.username
  )}&userB=${encodeURIComponent(otherUser)}`;
  const res = await fetch(url);
  const data = await res.json();
  clearChat();
  data.messages.forEach((msg) => appendMessage(msg));
};

const joinRoom = async (room) => {
  if (currentRoom) {
    socket.emit("leaveRoom", { username: getUser().username, room: currentRoom });
  }
  currentRoom = room;
  currentPrivateUser = "";
  setRoomLabel(`Room: ${room}`);
  await loadGroupMessages(room);
  socket.emit("joinRoom", { username: getUser().username, room });
};

const leaveRoom = () => {
  if (!currentRoom) {
    return;
  }
  socket.emit("leaveRoom", { username: getUser().username, room: currentRoom });
  currentRoom = "";
  setRoomLabel("Select a room");
  clearChat();
  setMemberList([]);
};

const joinPrivateChat = async (user) => {
  if (!user) {
    return;
  }
  currentPrivateUser = user;
  currentRoom = "";
  setRoomLabel(`Private: ${user}`);
  await loadPrivateMessages(getUser(), user);
  setMemberList([]);
};

$(document).ready(async () => {
  const user = getUser();
  if (!user) {
    window.location.href = "/login";
    return;
  }

  $("#userLabel").text(`${user.firstname} ${user.lastname} (@${user.username})`);

  socket = io();
  socket.emit("registerUser", { username: user.username });

  socket.on("groupMessage", (msg) => {
    if (msg.room === currentRoom) {
      appendMessage(msg);
    }
  });

  socket.on("privateMessage", (msg) => {
    const other =
      msg.from_user === user.username ? msg.to_user : msg.from_user;
    if (currentPrivateUser && other === currentPrivateUser) {
      appendMessage(msg);
    }
  });

  socket.on("systemMessage", (msg) => {
    if (currentRoom) {
      appendMessage(msg, true);
    }
  });

  socket.on("roomMembers", ({ room, members }) => {
    if (room === currentRoom) {
      setMemberList(members);
    }
  });

  socket.on("typing", ({ username, isTyping }) => {
    if (!currentRoom) {
      return;
    }
    if (isTyping) {
      setTypingIndicator(`${username} is typing...`);
    } else {
      setTypingIndicator("");
    }
  });

  $("#logoutBtn").on("click", () => {
    localStorage.removeItem("chatUser");
    window.location.href = "/login";
  });

  $("#leaveRoomBtn").on("click", () => leaveRoom());

  $("#loadPrivateBtn").on("click", () => {
    const selected = $("#privateUser").val();
    if (!selected) {
      return;
    }
    joinPrivateChat(selected);
  });

  $("#messageForm").on("submit", (e) => {
    e.preventDefault();
    const message = $("#messageInput").val().trim();
    if (!message) {
      return;
    }
    if (currentPrivateUser) {
      socket.emit("sendMessage", {
        from_user: user.username,
        to_user: currentPrivateUser,
        message
      });
    } else if (currentRoom) {
      socket.emit("sendMessage", {
        from_user: user.username,
        room: currentRoom,
        message
      });
    }
    $("#messageInput").val("");
    setTypingIndicator("");
  });

  $("#messageInput").on("input", () => {
    if (!currentRoom) {
      return;
    }
    socket.emit("typing", {
      username: user.username,
      room: currentRoom,
      isTyping: true
    });
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }
    typingTimeout = setTimeout(() => {
      socket.emit("typing", {
        username: user.username,
        room: currentRoom,
        isTyping: false
      });
    }, 800);
  });

  await loadRooms();
  await loadUsers(user);
  setMemberList([]);
});
