// Whisker AI - Frontend

const STORAGE_KEY = "whiskerAI_chats";
const WORKER_URL = "https://whiskerai.whiskerhub.workers.dev";

let chats = [];
let currentChatId = null;
let isGenerating = false;
let generatingChatId = null;

// DOM
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const closeSidebarButton = document.getElementById("closeSidebar");
const menuButton = document.getElementById("menuButton");

const chatList = document.getElementById("chatList");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

const newChatButton = document.getElementById("newChat");
const headerNewChatButton = document.getElementById("headerNewChat");

// Fare ve fiziksel klavye olan cihaz mı? (Telefonda klavye kendiliğinden açılmasın.)
const isDesktop = window.matchMedia("(hover: hover) and (pointer: fine)");

// Ana sayfadaki baloncuk penceresinde mi açıldı?
if (window.self !== window.top) {
  document.documentElement.classList.add("embedded");
}

function focusInput() {
  if (isDesktop.matches) messageInput.focus({ preventScroll: true });
}

// Başlat
document.addEventListener("DOMContentLoaded", () => {
  loadChats();
  setupEvents();

  if (chats.length > 0) {
    const latest = [...chats].sort((a, b) => b.updatedAt - a.updatedAt)[0];
    openChat(latest.id);
  } else {
    createNewChat();
  }
});

// Sohbetleri yükle
function loadChats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (Array.isArray(saved)) {
      chats = saved.filter(chat =>
        chat &&
        typeof chat.id === "string" &&
        Array.isArray(chat.messages)
      );
    }
  } catch (error) {
    console.error("Sohbet geçmişi yüklenemedi:", error);
    chats = [];
  }
}

// Sohbetleri kaydet
function saveChats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  } catch (error) {
    console.error("Sohbetler kaydedilemedi:", error);
  }
}

// Yeni sohbet
function createNewChat() {
  const chat = {
    id: createId(),
    title: "Yeni sohbet",
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  chats.push(chat);
  currentChatId = chat.id;

  saveChats();
  renderChatList();
  renderCurrentChat();
  closeSidebar();

  messageInput.value = "";
  updateComposer();
  focusInput();
}

// ID oluştur
function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

// Aktif sohbeti bul
function getCurrentChat() {
  return chats.find(chat => chat.id === currentChatId);
}

// Sohbet aç
function openChat(id) {
  const chat = chats.find(item => item.id === id);
  if (!chat) return;

  currentChatId = id;
  renderChatList();
  renderCurrentChat();
  closeSidebar();

  messageInput.value = "";
  updateComposer();
  focusInput();
}

// Sohbeti sil
function deleteChat(id) {
  chats = chats.filter(chat => chat.id !== id);

  if (currentChatId === id) {
    const latest = [...chats].sort((a, b) => b.updatedAt - a.updatedAt)[0];

    if (latest) {
      currentChatId = latest.id;
    } else {
      currentChatId = null;
    }
  }

  saveChats();

  if (!currentChatId) {
    createNewChat();
  } else {
    renderChatList();
    renderCurrentChat();
  }
}

// Sohbet listesini çiz
function renderChatList() {
  chatList.innerHTML = "";

  const sortedChats = [...chats].sort(
    (a, b) => b.updatedAt - a.updatedAt
  );

  sortedChats.forEach(chat => {
    const item = document.createElement("div");
    item.className = "chat-item";

    if (chat.id === currentChatId) {
      item.classList.add("active");
    }

    const title = document.createElement("span");
    title.className = "chat-item-title";
    title.textContent = chat.title || "Yeni sohbet";

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-chat";
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", "Sohbeti sil");

    deleteButton.innerHTML = `
      <svg viewBox="0 0 24 24">
        <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3"/>
      </svg>
    `;

    item.addEventListener("click", () => {
      openChat(chat.id);
    });

    deleteButton.addEventListener("click", event => {
      event.stopPropagation();
      deleteChat(chat.id);
    });

    item.append(title, deleteButton);
    chatList.appendChild(item);
  });
}

// Aktif sohbeti çiz
function renderCurrentChat() {
  const chat = getCurrentChat();

  messages.innerHTML = "";

  if (!chat || chat.messages.length === 0) {
    welcome.style.display = "block";
    return;
  }

  welcome.style.display = "none";

  chat.messages.forEach(message => {
    appendMessage(message.role, message.content);
  });

  if (isGenerating && generatingChatId === currentChatId) {
    showTypingIndicator();
  }

  scrollToBottom();
}

// Mesaj ekle
function appendMessage(role, content) {
  const message = document.createElement("div");
  message.className = `message ${role}`;

  if (role === "user") {
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = content;

    message.appendChild(bubble);
  } else {
    const label = document.createElement("div");
    label.className = "message-label";

    const avatar = document.createElement("img");
    avatar.className = "message-avatar";
    avatar.src = "logo.png";
    avatar.alt = "";

    const name = document.createElement("span");
    name.textContent = "Whisker AI";

    label.append(avatar, name);

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    const contentElement = document.createElement("div");
    contentElement.className = "message-content";
    contentElement.innerHTML = formatAIText(content);

    bubble.appendChild(contentElement);

    const actions = document.createElement("div");
    actions.className = "message-actions";

    const copyButton = document.createElement("button");
    copyButton.className = "message-action";
    copyButton.type = "button";
    copyButton.setAttribute("aria-label", "Yanıtı kopyala");
    copyButton.title = "Kopyala";

    copyButton.innerHTML = `
      <svg viewBox="0 0 24 24">
        <rect x="8" y="8" width="12" height="12" rx="2"/>
        <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>
      </svg>
    `;

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(content);
        copyButton.title = "Kopyalandı";
        copyButton.innerHTML = "✓";

        setTimeout(() => {
          copyButton.title = "Kopyala";
          copyButton.innerHTML = `
            <svg viewBox="0 0 24 24">
              <rect x="8" y="8" width="12" height="12" rx="2"/>
              <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>
            </svg>
          `;
        }, 1500);
      } catch {
        copyButton.title = "Kopyalanamadı";
      }
    });

    actions.appendChild(copyButton);
    message.append(label, bubble, actions);
  }

  messages.appendChild(message);
}

// HTML güvenliği
function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

// Basit metin biçimlendirme
function formatAIText(text) {
  let safe = escapeHTML(text);

  // Kod blokları
  const codeBlocks = [];

  safe = safe.replace(/```([\w-]*)\n?([\s\S]*?)```/g, (_, language, code) => {
    const index = codeBlocks.length;
    codeBlocks.push(
      `<pre><code>${code.trim()}</code></pre>`
    );
    return `%%CODE_BLOCK_${index}%%`;
  });

  // Satır içi kod
  safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Kalın yazı
  safe = safe.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

  // İtalik yazı
  safe = safe.replace(/\*(.*?)\*/g, "<em>$1</em>");

  // Başlıklar
  safe = safe.replace(/^### (.+)$/gm, "<h3>$1</h3>");
  safe = safe.replace(/^## (.+)$/gm, "<h2>$1</h2>");
  safe = safe.replace(/^# (.+)$/gm, "<h2>$1</h2>");

  // Listeler
  safe = safe.replace(/^\s*[-•] (.+)$/gm, "<li>$1</li>");
  safe = safe.replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>");
  safe = safe.replace(/<\/ul>\s*<ul>/g, "");

  // Linkler
  safe = safe.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  );

  safe = safe.replace(
    /(^|[\s>])(https?:\/\/[^\s<]+)/g,
    '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>'
  );

  // Tablolar
  const tables = [];

  safe = replaceTables(safe, tables);

  // Paragraflar
  const lines = safe.split("\n");
  let result = "";
  let paragraph = [];

  function flushParagraph() {
    if (paragraph.length) {
      result += `<p>${paragraph.join("<br>")}</p>`;
      paragraph = [];
    }
  }

  for (const line of lines) {
    if (!line.trim()) {
      flushParagraph();
      continue;
    }

    if (
      line.startsWith("<h2>") ||
      line.startsWith("<h3>") ||
      line.startsWith("<ul>") ||
      line.startsWith("<li>") ||
      line.startsWith("%%CODE_BLOCK_") ||
      line.startsWith("%%TABLE_")
    ) {
      flushParagraph();
      result += line;
    } else {
      paragraph.push(line);
    }
  }

  flushParagraph();

  // Tabloları geri koy
  result = result.replace(/%%TABLE_(\d+)%%/g, (_, index) => {
    return tables[Number(index)] || "";
  });

  // Kod bloklarını geri koy
  result = result.replace(/%%CODE_BLOCK_(\d+)%%/g, (_, index) => {
    return codeBlocks[Number(index)] || "";
  });

  return result;
}

// Markdown tablolarını gerçek tabloya çevir
function replaceTables(text, tables) {
  const lines = text.split("\n");
  const output = [];
  const splitRow = line =>
    line.trim().replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
  const isRow = line => line !== undefined && line.trim().startsWith("|");
  const isDivider = line =>
    isRow(line) && splitRow(line).every(cell => /^:?-+:?$/.test(cell));
  const toCells = (cells, tag) =>
    cells
      .map(cell => `<${tag}>${cell.replace(/&lt;br\s*\/?&gt;/gi, "<br>")}</${tag}>`)
      .join("");

  for (let i = 0; i < lines.length; i++) {
    // Tablo: başlık satırı + hemen altında |---|---| çizgisi
    if (!isRow(lines[i]) || !isDivider(lines[i + 1])) {
      output.push(lines[i]);
      continue;
    }

    const head = splitRow(lines[i]);
    let body = "";

    for (i += 2; isRow(lines[i]); i++) {
      const cells = splitRow(lines[i]);
      body += `<tr>${toCells(head.map((_, n) => cells[n] || ""), "td")}</tr>`;
    }
    i--;

    output.push(`%%TABLE_${tables.length}%%`);
    tables.push(
      `<div class="table-wrap"><table><thead><tr>${toCells(head, "th")}</tr></thead><tbody>${body}</tbody></table></div>`
    );
  }

  return output.join("\n");
}

// Yazıyor göstergesi
function showTypingIndicator() {
  removeTypingIndicator();

  const container = document.createElement("div");
  container.className = "message assistant";
  container.id = "typingIndicator";

  const label = document.createElement("div");
  label.className = "message-label";

  const avatar = document.createElement("img");
  avatar.className = "message-avatar";
  avatar.src = "logo.png";
  avatar.alt = "";

  const name = document.createElement("span");
  name.textContent = "Whisker AI";

  label.append(avatar, name);

  const indicator = document.createElement("div");
  indicator.className = "typing-indicator";
  indicator.innerHTML = "<span></span><span></span><span></span>";

  container.append(label, indicator);
  messages.appendChild(container);

  scrollToBottom();
}

function removeTypingIndicator() {
  document.getElementById("typingIndicator")?.remove();
}

// Mesaj gönder
async function sendMessage(customMessage = null) {
  if (isGenerating) return;

  const text = (customMessage ?? messageInput.value).trim();
  if (!text) return;

  let chat = getCurrentChat();

  if (!chat) {
    createNewChat();
    chat = getCurrentChat();
  }

  if (!chat) return;

  const targetChatId = chat.id;

  chat.messages.push({
    role: "user",
    content: text
  });

  if (chat.messages.length === 1) {
    chat.title = createTitle(text);
  }

  chat.updatedAt = Date.now();

  saveChats();
  renderChatList();

  welcome.style.display = "none";

  if (targetChatId === currentChatId) {
    appendMessage("user", text);
    scrollToBottom();
  }

  // Hazır soruya basıldıysa kutuda yarım kalan yazı silinmesin
  if (customMessage === null) messageInput.value = "";
  updateComposer();
  focusInput();

  isGenerating = true;
  generatingChatId = targetChatId;
  updateSendButton();

  if (targetChatId === currentChatId) {
    showTypingIndicator();
  }

  try {
    const answer = await getAIResponse(chat);

    chat.messages.push({
      role: "assistant",
      content: answer
    });

    chat.updatedAt = Date.now();
    saveChats();
  } catch (error) {
    console.error("Whisker AI hatası:", error);

    chat.messages.push({
      role: "assistant",
      content: "Şu anda yanıt oluştururken bir sorun oluştu. Biraz sonra tekrar deneyebilir misin?"
    });

    chat.updatedAt = Date.now();
    saveChats();
  } finally {
    isGenerating = false;
    generatingChatId = null;
    updateSendButton();

    if (currentChatId === targetChatId) {
      removeTypingIndicator();
      renderCurrentChat();
    }

    renderChatList();
  }
}

// Cloudflare Worker isteği
async function getAIResponse(chat) {
  const mesajlar = chat.messages
    .slice(-6)
    .map(message => ({
      role: message.role,
      content: message.content
    }));

  const response = await fetch(WORKER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ mesajlar })
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Sunucudan geçersiz yanıt alındı.");
  }

  if (!response.ok) {
    throw new Error(data?.hata || "Sunucu isteği başarısız.");
  }

  if (!data.cevap || typeof data.cevap !== "string") {
    throw new Error("Model boş yanıt döndürdü.");
  }

  return data.cevap.trim();
}

// Sohbet başlığı
function createTitle(text) {
  const cleaned = text.replace(/\s+/g, " ").trim();

  if (cleaned.length <= 30) {
    return cleaned;
  }

  return cleaned.slice(0, 30).trim() + "...";
}

// Mesaj alanını düzenle
function updateComposer() {
  messageInput.style.height = "auto";
  messageInput.style.height = Math.min(messageInput.scrollHeight, 180) + "px";

  sendButton.disabled = !messageInput.value.trim() || isGenerating;
}

// Gönderme düğmesi
function updateSendButton() {
  sendButton.disabled = !messageInput.value.trim() || isGenerating;
}

// En alta kaydır
function scrollToBottom() {
  requestAnimationFrame(() => {
    const chatArea = document.getElementById("chatArea");
    chatArea.scrollTop = chatArea.scrollHeight;
  });
}

// Mobil menüyü aç
function openSidebar() {
  sidebar.classList.add("open");
  sidebarOverlay.classList.add("visible");
}

// Mobil menüyü kapat
function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("visible");
}

// Olaylar
function setupEvents() {
  sendButton.addEventListener("click", () => {
    sendMessage();
  });

  messageInput.addEventListener("input", updateComposer);

  messageInput.addEventListener("keydown", event => {
    // Telefonda Enter yeni satır açar, gönderme düğmeyle yapılır
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && isDesktop.matches) {
      event.preventDefault();
      sendMessage();
    }
  });

  newChatButton.addEventListener("click", createNewChat);
  headerNewChatButton.addEventListener("click", createNewChat);

  menuButton.addEventListener("click", openSidebar);
  closeSidebarButton.addEventListener("click", closeSidebar);
  sidebarOverlay.addEventListener("click", closeSidebar);

  document.querySelectorAll(".suggestion").forEach(button => {
    button.addEventListener("click", () => {
      const message = button.dataset.message;
      if (message) sendMessage(message);
    });
  });

  // Göndere basınca telefonda klavye kapanmasın
  sendButton.addEventListener("pointerdown", event => event.preventDefault());

  setupTypeAnywhere();
  setupKeyboardHeight();

  updateComposer();
}

// Kutuya tıklamadan yazmaya başlayınca yazı doğrudan mesaj kutusuna gider
function setupTypeAnywhere() {
  const isEditable = element =>
    element && (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName));

  document.addEventListener("keydown", event => {
    if (isEditable(document.activeElement)) return;

    const altGr = event.getModifierState("AltGraph");
    const shortcut = (event.ctrlKey || event.metaKey || event.altKey) && !altGr;
    const paste = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v";
    const typing = !shortcut && (event.key.length === 1 || event.key === "Dead");

    // Boşluk tuşu, seçili bir düğmeyi çalıştırmaya devam etsin
    if (event.key === " " && document.activeElement?.closest("button, a")) return;

    // Odak tuş basılırken taşındığı için ilk harf de kutuya yazılır
    if (typing || paste) messageInput.focus({ preventScroll: true });
  });

  window.addEventListener("focus", () => {
    if (!isEditable(document.activeElement)) focusInput();
  });

  focusInput();
}

// iPhone'da klavye açılınca yazı kutusu klavyenin altında kalmasın
function setupKeyboardHeight() {
  const viewport = window.visualViewport;
  if (!viewport || window.self !== window.top) return;

  const app = document.querySelector(".app");

  const resize = () => {
    // Parmakla yakınlaştırma yapılmışsa karışma
    if (viewport.scale > 1.01) return;

    app.style.height = `${viewport.height}px`;
    window.scrollTo(0, 0);
    if (document.activeElement === messageInput) scrollToBottom();
  };

  viewport.addEventListener("resize", resize);
}
