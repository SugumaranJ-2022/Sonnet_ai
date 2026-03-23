const STORAGE_KEY = "sj-ai-chat-conversations";
const MODEL_KEY = "sj-ai-chat-model";
const THEME_KEY = "sj-ai-chat-theme";
const MOBILE_BREAKPOINT = 900;

const state = {
  conversations: [],
  activeId: null,
  loading: false,
  uploads: []
};

const conversationList = document.getElementById("conversationList");
const messagesEl = document.getElementById("messages");
const emptyStateEl = document.getElementById("emptyState");
const messagesScroll = document.getElementById("messagesScroll");
const messageInput = document.getElementById("messageInput");
const chatForm = document.getElementById("chatForm");
const modelSelect = document.getElementById("modelSelect");
const newChatBtn = document.getElementById("newChatBtn");
const clearChatsBtn = document.getElementById("clearChatsBtn");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const sendBtn = document.getElementById("sendBtn");
const fileInput = document.getElementById("fileInput");
const uploadPreview = document.getElementById("uploadPreview");
const mobileOverlay = document.getElementById("mobileOverlay");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const activeChatTitle = document.getElementById("activeChatTitle");

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function nowIso() {
  return new Date().toISOString();
}

function isMobile() {
  return window.innerWidth <= MOBILE_BREAKPOINT;
}

function isSidebarOpen() {
  return sidebar.classList.contains("open");
}

function syncMenuState() {
  const open = isSidebarOpen() && isMobile();
  menuBtn.classList.toggle("is-active", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  mobileOverlay.classList.toggle("show", open);
  document.body.classList.toggle("sidebar-open", open);
}

function openSidebar() {
  if (!isMobile()) return;
  sidebar.classList.add("open");
  syncMenuState();
}

function closeSidebar() {
  sidebar.classList.remove("open");
  syncMenuState();
}

function toggleSidebar() {
  if (!isMobile()) return;
  if (isSidebarOpen()) {
    closeSidebar();
  } else {
    openSidebar();
  }
}

function createConversation(model) {
  const t = nowIso();
  return {
    id: uid(),
    title: "New chat",
    model,
    createdAt: t,
    updatedAt: t,
    messages: []
  };
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.conversations));
  localStorage.setItem(MODEL_KEY, modelSelect.value);
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state.conversations = raw ? JSON.parse(raw) : [];
  } catch {
    state.conversations = [];
  }

  const savedModel = localStorage.getItem(MODEL_KEY);
  modelSelect.value = savedModel || window.APP_CONFIG.defaultModel || "openrouter/auto";

  if (state.conversations.length > 0) {
    state.activeId = state.conversations[0].id;
  }
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeButton(savedTheme);
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", nextTheme);
  localStorage.setItem(THEME_KEY, nextTheme);
  updateThemeButton(nextTheme);
}

function updateThemeButton(theme) {
  themeToggleBtn.textContent = theme === "dark" ? "🌙 Dark" : "☀ Light";
}

function activeConversation() {
  return state.conversations.find((c) => c.id === state.activeId) || null;
}

function updateConversation(id, updater) {
  state.conversations = state.conversations
    .map((item) => (item.id === id ? updater(item) : item))
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));

  save();
  render();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function autoresize() {
  messageInput.style.height = "0px";
  messageInput.style.height = Math.min(messageInput.scrollHeight, 190) + "px";
}

function usePrompt(text) {
  messageInput.value = text;
  autoresize();
  render();
  messageInput.focus();

  if (isMobile()) {
    closeSidebar();
  }
}

function renderConversationList() {
  conversationList.innerHTML = "";

  if (state.conversations.length === 0) {
    const empty = document.createElement("div");
    empty.className = "conversation-item";
    empty.textContent = "No conversations yet.";
    conversationList.appendChild(empty);
    return;
  }

  state.conversations.forEach((convo) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "conversation-item" + (convo.id === state.activeId ? " active" : "");
    btn.innerHTML = `
      <div class="conversation-title">${escapeHtml(convo.title)}</div>
      <div class="conversation-meta">${escapeHtml(convo.model)}</div>
    `;

    btn.addEventListener("click", () => {
      state.activeId = convo.id;
      render();

      if (isMobile()) {
        closeSidebar();
      }
    });

    conversationList.appendChild(btn);
  });
}

function renderUploads() {
  uploadPreview.innerHTML = "";

  state.uploads.forEach((file, index) => {
    const chip = document.createElement("div");
    chip.className = "upload-chip";
    chip.innerHTML = `
      <span>${escapeHtml(file.name)}</span>
      <small>${formatSize(file.size)}</small>
      <button type="button" data-index="${index}">✕</button>
    `;

    chip.querySelector("button").addEventListener("click", () => {
      state.uploads.splice(index, 1);
      renderUploads();
      render();
    });

    uploadPreview.appendChild(chip);
  });
}

function renderMessages() {
  const convo = activeConversation();

  if (!convo || convo.messages.length === 0) {
    emptyStateEl.style.display = "block";
    messagesEl.style.display = "none";
    messagesEl.innerHTML = "";
    return;
  }

  emptyStateEl.style.display = "none";
  messagesEl.style.display = "block";
  messagesEl.innerHTML = "";

  convo.messages.forEach((msg) => {
    const row = document.createElement("div");
    row.className = "message-row " + (msg.role === "user" ? "user" : "assistant");

    const inner = document.createElement("div");
    inner.className = "message-inner";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble " + (msg.role === "user" ? "user" : "assistant");
    bubble.textContent = msg.content;

    inner.appendChild(bubble);
    row.appendChild(inner);
    messagesEl.appendChild(row);
  });

  requestAnimationFrame(() => {
    messagesScroll.scrollTop = messagesScroll.scrollHeight;
  });
}

function render() {
  renderConversationList();
  renderMessages();
  renderUploads();

  const convo = activeConversation();
  if (activeChatTitle) {
    activeChatTitle.textContent = convo ? convo.title : "No chat selected";
  }

  sendBtn.disabled = state.loading || !messageInput.value.trim();
  syncMenuState();
}

async function uploadSelectedFiles(fileList) {
  if (!fileList.length) return;

  const formData = new FormData();
  [...fileList].forEach((file) => formData.append("files", file));

  try {
    const response = await fetch("/upload", {
      method: "POST",
      body: formData
    });

    const data = await response.json();

    if (response.ok && data.files) {
      state.uploads.push(...data.files);
      renderUploads();
      render();
    }
  } catch (err) {
    console.error("Upload error:", err);
  }
}

async function sendMessage() {
  const content = messageInput.value.trim();
  if (!content || state.loading) return;

  let convoId = state.activeId;

  if (!convoId) {
    const convo = createConversation(modelSelect.value);
    state.conversations.unshift(convo);
    state.activeId = convo.id;
    convoId = convo.id;
  }

  const uploadNames = state.uploads.length
    ? "\\n\\nAttached files: " + state.uploads.map((f) => f.name).join(", ")
    : "";

  const userMessage = {
    id: uid(),
    role: "user",
    content: content + uploadNames,
    createdAt: nowIso()
  };

  const assistantMessage = {
    id: uid(),
    role: "assistant",
    content: "",
    createdAt: nowIso()
  };

  updateConversation(convoId, (current) => ({
    ...current,
    title: current.messages.length === 0 ? content.slice(0, 40) : current.title,
    model: modelSelect.value,
    updatedAt: nowIso(),
    messages: [...current.messages, userMessage, assistantMessage]
  }));

  const existing = activeConversation()?.messages || [];

  messageInput.value = "";
  autoresize();
  state.loading = true;
  render();

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: modelSelect.value,
        messages: [...existing.filter((m) => m.id !== assistantMessage.id), userMessage]
          .map(({ role, content }) => ({ role, content }))
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Request failed");
    }

    updateConversation(convoId, (current) => ({
      ...current,
      updatedAt: nowIso(),
      messages: current.messages.map((msg) =>
        msg.id === assistantMessage.id ? { ...msg, content: data.content } : msg
      )
    }));

    state.uploads = [];
    renderUploads();
  } catch (err) {
    const text = err instanceof Error ? err.message : "Unknown error";

    updateConversation(convoId, (current) => ({
      ...current,
      updatedAt: nowIso(),
      messages: current.messages.map((msg) =>
        msg.id === assistantMessage.id ? { ...msg, content: "Error: " + text } : msg
      )
    }));
  } finally {
    state.loading = false;
    render();
  }
}

newChatBtn.addEventListener("click", () => {
  const convo = createConversation(modelSelect.value);
  state.conversations.unshift(convo);
  state.activeId = convo.id;
  state.uploads = [];

  save();
  render();

  messageInput.value = "";
  autoresize();

  if (isMobile()) {
    closeSidebar();
  }

  messageInput.focus();
});

clearChatsBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  state.conversations = [];
  state.activeId = null;
  state.uploads = [];
  render();
});

menuBtn.addEventListener("click", (e) => {
  e.preventDefault();
  toggleSidebar();
});

mobileOverlay.addEventListener("click", () => {
  closeSidebar();
});

themeToggleBtn.addEventListener("click", toggleTheme);

modelSelect.addEventListener("change", () => {
  save();
  render();
});

document.querySelectorAll("[data-prompt]").forEach((el) => {
  el.addEventListener("click", () => {
    usePrompt(el.dataset.prompt || "");
  });
});

fileInput.addEventListener("change", async (e) => {
  const files = e.target.files;
  if (files && files.length) {
    await uploadSelectedFiles(files);
    fileInput.value = "";
  }
});

messageInput.addEventListener("input", () => {
  autoresize();
  render();
});

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  await sendMessage();
});

messageInput.addEventListener("keydown", async (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    await sendMessage();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isSidebarOpen()) {
    closeSidebar();
  }
});

window.addEventListener("resize", () => {
  if (!isMobile()) {
    sidebar.classList.remove("open");
  }
  syncMenuState();
});

load();
loadTheme();
autoresize();
render();
syncMenuState();