/* =========================================================
   WHISKER AI
   ========================================================= */

const STORAGE_KEY = "whiskerAI_chats";

let chats = [];
let currentChatId = null;
let isGenerating = false;


/* =========================================================
   ELEMENTLER
   ========================================================= */

const chatArea =
    document.getElementById("chatArea");

const messagesElement =
    document.getElementById("messages");

const welcomeElement =
    document.getElementById("welcome");

const messageInput =
    document.getElementById("messageInput");

const sendButton =
    document.getElementById("sendButton");

const chatList =
    document.getElementById("chatList");

const newChatButton =
    document.getElementById("newChat");

const headerNewChat =
    document.getElementById("headerNewChat");

const menuButton =
    document.getElementById("menuButton");

const closeSidebar =
    document.getElementById("closeSidebar");

const sidebar =
    document.getElementById("sidebar");

const sidebarOverlay =
    document.getElementById("sidebarOverlay");


/* =========================================================
   BAŞLAT
   ========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        loadChats();

        if (chats.length === 0) {

            createNewChat();

        } else {

            currentChatId =
                chats[0].id;

            renderChatList();

            renderCurrentChat();
        }

        setupEvents();
    }
);


/* =========================================================
   STORAGE
   ========================================================= */

function loadChats() {

    try {

        const saved =
            localStorage.getItem(
                STORAGE_KEY
            );

        if (saved) {

            chats =
                JSON.parse(saved);

        }

    } catch (error) {

        console.error(
            "Sohbetler yüklenemedi:",
            error
        );

        chats = [];
    }
}


function saveChats() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(chats)
        );

    } catch (error) {

        console.error(
            "Sohbetler kaydedilemedi:",
            error
        );
    }
}


/* =========================================================
   YENİ SOHBET
   ========================================================= */

function createNewChat() {

    const chat = {

        id:
            Date.now() +
            "_" +
            Math.random()
                .toString(36)
                .slice(2),

        title:
            "Yeni sohbet",

        messages: [],

        createdAt:
            Date.now(),

        updatedAt:
            Date.now()
    };

    chats.unshift(chat);

    currentChatId =
        chat.id;

    saveChats();

    renderChatList();

    renderCurrentChat();

    closeMobileSidebar();

    setTimeout(
        () => messageInput.focus(),
        100
    );
}


/* =========================================================
   AKTİF SOHBET
   ========================================================= */

function getCurrentChat() {

    return chats.find(
        chat =>
            chat.id ===
            currentChatId
    );
}


/* =========================================================
   SOHBET LİSTESİ
   ========================================================= */

function renderChatList() {

    chatList.innerHTML = "";

    chats.forEach(chat => {

        const item =
            document.createElement("div");

        item.className =
            "chat-item" +
            (
                chat.id === currentChatId
                    ? " active"
                    : ""
            );

        item.innerHTML = `

            <span class="chat-item-title">
                ${escapeHTML(chat.title)}
            </span>

            <button
                class="delete-chat"
                data-delete="${chat.id}"
                aria-label="Sohbeti sil"
            >
                ×
            </button>
        `;


        item.addEventListener(
            "click",
            event => {

                if (
                    event.target.closest(
                        ".delete-chat"
                    )
                ) {
                    return;
                }

                currentChatId =
                    chat.id;

                saveChats();

                renderChatList();

                renderCurrentChat();

                closeMobileSidebar();
            }
        );


        const deleteButton =
            item.querySelector(
                ".delete-chat"
            );

        deleteButton.addEventListener(
            "click",
            event => {

                event.stopPropagation();

                deleteChat(chat.id);
            }
        );


        chatList.appendChild(item);
    });
}


/* =========================================================
   SOHBET SİL
   ========================================================= */

function deleteChat(id) {

    chats =
        chats.filter(
            chat =>
                chat.id !== id
        );


    if (
        currentChatId === id
    ) {

        if (chats.length > 0) {

            currentChatId =
                chats[0].id;

        } else {

            createNewChat();

            return;
        }
    }


    saveChats();

    renderChatList();

    renderCurrentChat();
}


/* =========================================================
   SOHBETİ GÖSTER
   ========================================================= */

function renderCurrentChat() {

    const chat =
        getCurrentChat();

    if (!chat) {
        return;
    }


    messagesElement.innerHTML = "";


    if (
        chat.messages.length === 0
    ) {

        welcomeElement.style.display =
            "block";

    } else {

        welcomeElement.style.display =
            "none";


        chat.messages.forEach(
            message => {

                renderMessage(
                    message.role,
                    message.content,
                    false
                );
            }
        );
    }


    scrollToBottom();
}


/* =========================================================
   MESAJ GÖSTER
   ========================================================= */

function renderMessage(
    role,
    content,
    animate = true
) {

    const message =
        document.createElement("div");

    message.className =
        "message " +
        (
            role === "user"
                ? "user"
                : "ai"
        );


    if (role === "user") {

        message.innerHTML = `

            <div class="message-content">

                <div>

                    <div class="message-bubble">${escapeHTML(content)}</div>

                </div>

            </div>
        `;

    } else {

        message.innerHTML = `

            <div class="message-content">

                <div class="ai-avatar">

                    <img
                        src="1.png"
                        alt="Whisker AI"
                    >

                </div>


                <div>

                    <div class="message-bubble">${formatAIText(content)}</div>


                    <div class="message-actions">

                        <button class="copy-button">
                            Kopyala
                        </button>

                    </div>

                </div>

            </div>
        `;


        const copyButton =
            message.querySelector(
                ".copy-button"
            );


        copyButton.addEventListener(
            "click",
            async () => {

                try {

                    await navigator.clipboard
                        .writeText(content);

                    copyButton.textContent =
                        "Kopyalandı";

                    setTimeout(
                        () => {
                            copyButton.textContent =
                                "Kopyala";
                        },
                        1500
                    );

                } catch {

                    copyButton.textContent =
                        "Kopyalanamadı";
                }
            }
        );
    }


    messagesElement.appendChild(
        message
    );


    if (!animate) {

        message.style.animation =
            "none";
    }
}


/* =========================================================
   MESAJ GÖNDER
   ========================================================= */

async function sendMessage(
    customText = null
) {

    if (isGenerating) {
        return;
    }


    const message =
        customText !== null
            ? customText.trim()
            : messageInput.value.trim();


    if (!message) {
        return;
    }


    const chat =
        getCurrentChat();


    if (!chat) {
        return;
    }


    isGenerating = true;


    welcomeElement.style.display =
        "none";


    /* USER */

    chat.messages.push({

        role:
            "user",

        content:
            message,

        time:
            Date.now()
    });


    if (
        chat.title ===
        "Yeni sohbet"
    ) {

        chat.title =
            createChatTitle(message);
    }


    chat.updatedAt =
        Date.now();


    saveChats();


    renderMessage(
        "user",
        message
    );


    messageInput.value =
        "";

    autoResize();

    renderChatList();

    scrollToBottom();


    /* TYPING */

    const typing =
        createTypingIndicator();

    messagesElement.appendChild(
        typing
    );

    scrollToBottom();


    /* CEVAP */

    let answer;
    let hata = false;

    try {

        answer =
            await getAIResponse(chat);

    } catch (error) {

        console.error(error);

        hata = true;

        answer =
            "Şu an cevap veremiyorum, biraz sonra yine dene.";
    }


    typing.remove();


    /* Beklerken başka sohbete geçildiyse ekrana yazma */
    if (chat.id === currentChatId) {

        renderMessage(
            "ai",
            answer
        );
    }


    chat.messages.push({

        role:
            "assistant",

        content:
            answer,

        hata,

        time:
            Date.now()
    });


    chat.updatedAt =
        Date.now();


    saveChats();


    isGenerating = false;

    scrollToBottom();
}


/* =========================================================
   AI CEVABI (Cloudflare Worker)
   ========================================================= */

const WORKER_ADRESI =
    "https://whiskerai.whiskerhub.workers.dev";


async function getAIResponse(chat) {

    const mesajlar =
        chat.messages
            .filter(m => !m.hata)
            .slice(-6)
            .map(m => ({ role: m.role, content: m.content }));

    const r =
        await fetch(WORKER_ADRESI, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mesajlar })
        });

    const veri =
        await r.json();

    if (!r.ok) {
        throw new Error(veri.hata);
    }

    return veri.cevap;
}


/* =========================================================
   TYPING
   ========================================================= */

function createTypingIndicator() {

    const message =
        document.createElement(
            "div"
        );

    message.className =
        "message ai";


    message.innerHTML = `

        <div class="message-content">

            <div class="ai-avatar">

                <img
                    src="1.png"
                    alt="Whisker AI"
                >

            </div>


            <div>

                <div class="message-bubble">

                    <div class="typing">

                        <span></span>
                        <span></span>
                        <span></span>

                    </div>

                </div>

            </div>

        </div>
    `;


    return message;
}


/* =========================================================
   SOHBET BAŞLIĞI
   ========================================================= */

function createChatTitle(
    message
) {

    let title =
        message
            .replace(
                /\s+/g,
                " "
            )
            .trim();


    if (
        title.length > 30
    ) {

        title =
            title.substring(
                0,
                30
            ) +
            "...";
    }


    return (
        title ||
        "Yeni sohbet"
    );
}


/* =========================================================
   NORMALIZE
   ========================================================= */

function normalizeText(
    text
) {

    return text
        .toLocaleLowerCase(
            "tr-TR"
        )
        .replace(
            /[.,!?;:()[\]{}"'“”‘’]/g,
            " "
        )
        .replace(
            /\s+/g,
            " "
        )
        .trim();
}


/* =========================================================
   ANLAMSIZ KELİMELER
   ========================================================= */

function getMeaningfulWords(
    text
) {

    const stopWords =
        new Set([

            "bir",
            "bu",
            "şu",
            "ne",
            "nedir",
            "nasıl",
            "nasil",
            "mi",
            "mı",
            "mu",
            "mü",
            "ve",
            "ile",
            "için",
            "icin",
            "de",
            "da",
            "ben",
            "sen",
            "bana",
            "bunu",
            "hakkında",
            "hakkinda",
            "olan",
            "olarak",
            "şey",
            "şeyi",
            "şeyler"
        ]);


    return text
        .split(" ")
        .filter(
            word =>
                word.length > 1 &&
                !stopWords.has(
                    word
                )
        );
}


/* =========================================================
   PHRASE
   ========================================================= */

function containsPhrase(
    text,
    phrases
) {

    return phrases.some(
        phrase => {

            return (
                text === phrase ||

                text.includes(
                    " " + phrase
                ) ||

                text.startsWith(
                    phrase + " "
                )
            );
        }
    );
}


/* =========================================================
   HTML FORMAT
   ========================================================= */


function formatAIText(text) {

    let safeText = escapeHTML(text);

    const links = {
        "https://whiskerhub.github.io": "WhiskerHub",
        "https://whiskerhub.github.io/WhiskerSearch": "WhiskerSearch",
        "https://whiskerhub.github.io/WhiskerShop": "WhiskerShop",
        "https://whiskerhub.github.io/WhiskerAI": "WhiskerAI"
    };

    const savedLinks = [];

    function saveLink(html) {
        const token = `WHISKERLINKPLACEHOLDER${savedLinks.length}END`;
        savedLinks.push(html);
        return token;
    }

    function createLink(url, label = url) {
        const safeUrl = url.startsWith("www.") ? "https://" + url : url;

        return '<a class="ai-link" href="' +
            safeUrl +
            '" target="_blank" rel="noopener noreferrer">' +
            label +
            '</a>';
    }

    // Özel WhiskerHub bağlantıları
    Object.keys(links).forEach(url => {
        const escapedUrl = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        safeText = safeText.replace(
            new RegExp(escapedUrl, "g"),
            () => saveLink(createLink(url, links[url]))
        );
    });

    // Markdown bağlantıları
    safeText = safeText.replace(
        /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
        (match, label, url) => saveLink(createLink(url, label))
    );

    // Normal URL bağlantıları
    safeText = safeText.replace(
        /https?:\/\/[^\s<]+|www\.[^\s<]+/g,
        match => {
            const url = match.replace(/[.,!?;:)\]}]+$/g, "");
            const punctuation = match.slice(url.length);

            if (!url) return match;

            return saveLink(createLink(url)) + punctuation;
        }
    );

    // Satır atlamaları
    safeText = safeText.replace(/\n/g, "<br>");

    // Bağlantıları yerine yerleştir
    savedLinks.forEach((html, index) => {
        safeText = safeText.replace(
            `WHISKERLINKPLACEHOLDER${index}END`,
            html
        );
    });

    return safeText;
}



/* =========================================================
   HTML ESCAPE
   ========================================================= */

function escapeHTML(
    text
) {

    const div =
        document.createElement(
            "div"
        );

    div.textContent =
        text;

    return div.innerHTML;
}


/* =========================================================
   SCROLL
   ========================================================= */

function scrollToBottom() {

    requestAnimationFrame(
        () => {

            chatArea.scrollTo({

                top:
                    chatArea.scrollHeight,

                behavior:
                    "smooth"
            });
        }
    );
}


/* =========================================================
   BEKLE
   ========================================================= */

function sleep(ms) {

    return new Promise(
        resolve =>
            setTimeout(
                resolve,
                ms
            )
    );
}


/* =========================================================
   TEXTAREA BOYUTU
   ========================================================= */

function autoResize() {

    messageInput.style.height =
        "auto";

    messageInput.style.height =
        Math.min(
            messageInput.scrollHeight,
            140
        ) +
        "px";
}


/* =========================================================
   EVENTLER
   ========================================================= */

function setupEvents() {


    /* GÖNDER */

    sendButton.addEventListener(
        "click",
        () =>
            sendMessage()
    );


    /* ENTER */

    messageInput.addEventListener(
        "keydown",
        event => {

            if (
                event.key ===
                    "Enter" &&
                !event.shiftKey
            ) {

                event.preventDefault();

                sendMessage();
            }
        }
    );


    /* RESIZE */

    messageInput.addEventListener(
        "input",
        autoResize
    );


    /* YENİ SOHBET */

    newChatButton.addEventListener(
        "click",
        createNewChat
    );


    headerNewChat.addEventListener(
        "click",
        createNewChat
    );


    /* ÖNERİLER */

    document
        .querySelectorAll(
            ".suggestion"
        )
        .forEach(
            button => {

                button.addEventListener(
                    "click",
                    () => {

                        sendMessage(
                            button.dataset
                                .message
                        );
                    }
                );
            }
        );


    /* MOBİL MENÜ */

    menuButton.addEventListener(
        "click",
        openMobileSidebar
    );


    closeSidebar.addEventListener(
        "click",
        closeMobileSidebar
    );


    sidebarOverlay.addEventListener(
        "click",
        closeMobileSidebar
    );


    /* MOBİL KLAVYE */

    messageInput.addEventListener(
        "focus",
        () => {

            setTimeout(
                scrollToBottom,
                250
            );
        }
    );
}


/* =========================================================
   MOBİL SIDEBAR
   ========================================================= */

function openMobileSidebar() {

    sidebar.classList.add(
        "open"
    );

    sidebarOverlay.classList.add(
        "visible"
    );
}


function closeMobileSidebar() {

    sidebar.classList.remove(
        "open"
    );

    sidebarOverlay.classList.remove(
        "visible"
    );
}
