"use strict";

(function () {
  const config = window.SHIROOWS_CONFIG;
  const $ = (id) => document.getElementById(id);
  const gate = $("authGate");
  const input = $("chatInput");
  const sendButton = $("sendButton");
  const chatForm = $("chatForm");
  const messagesNode = $("chatMessages");
  const notice = $("chatNotice");
  const countNode = $("charCount");
  const statusText = $("serviceStatusText");
  const signInLink = $("signInLink");

  if (!config || !window.supabase) {
    $("authMessage").textContent = "The sign-in service could not be loaded. Refresh the page and try again.";
    statusText.textContent = "Assistant unavailable";
    return;
  }

  const supabase = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
  );

  let session = null;
  let busy = false;
  let conversation = [];

  function setStatus(label, state) {
    statusText.textContent = label;
    const dot = $("serviceStatus").querySelector(".status-dot");
    dot.style.background = state === "ready" ? "var(--good)" : state === "error" ? "var(--danger)" : "var(--warn)";
    dot.style.boxShadow = state === "ready"
      ? "0 0 0 3px rgba(128,216,179,.1)"
      : "0 0 0 3px rgba(233,199,124,.1)";
  }

  function addMessage(role, content, isError) {
    const message = document.createElement("div");
    message.className = "message " + (role === "user" ? "user" : "assistant") + (isError ? " error" : "");
    const label = document.createElement("span");
    label.className = "message-label";
    label.textContent = role === "user" ? "You" : "Shiroows AI";
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = String(content || "");
    message.append(label, bubble);
    messagesNode.append(message);
    messagesNode.scrollTop = messagesNode.scrollHeight;
    return message;
  }

  function showSignedOut() {
    session = null;
    gate.hidden = false;
    input.disabled = true;
    sendButton.disabled = true;
    notice.textContent = "Sign in with Discord to use the assistant.";
    setStatus("Sign-in required", "pending");
  }

  async function showSignedIn(currentSession) {
    session = currentSession;
    gate.hidden = true;
    input.disabled = true;
    sendButton.disabled = true;
    notice.textContent = "Checking the AI service configuration…";
    setStatus("Checking AI service", "pending");
    try {
      const { data, error } = await supabase.functions.invoke("shiroows-ai", { method: "GET" });
      if (error) throw error;
      if (!data || data.ready !== true) throw new Error("AI provider is not ready.");
      setStatus("AI service ready", "ready");
      notice.textContent = "Replies are AI-generated and may be inaccurate.";
      input.disabled = false;
      sendButton.disabled = false;
      input.focus();
    } catch (error) {
      const status = error && error.context && error.context.status;
      setStatus(status === 503 ? "Provider setup needed" : "AI service unavailable", "error");
      notice.textContent = status === 503
        ? "The chat page is ready, but the AI provider still needs server-side setup."
        : "The AI service could not be checked. Try refreshing the page.";
      input.disabled = true;
      sendButton.disabled = true;
    }
  }

  function clearConversation() {
    conversation = [];
    messagesNode.replaceChildren();
    addMessage("assistant",
      "New chat started. Ask me about Shiroows projects, planned dashboard functions, chess rules, tactics, openings, or endgames. I will say when a detail is not in the approved knowledge.");
    notice.textContent = "Chat context is temporary and stays in this tab.";
    input.value = "";
    countNode.textContent = "0 / 1200";
  }

  function friendlyError(error) {
    const status = error && error.context && error.context.status;
    if (status === 401) return "Your Discord session has expired. Sign in again and retry.";
    if (status === 429) return "The AI has reached its current usage limit. Please try again later.";
    if (status === 503) return "The AI provider has not been configured yet. The chat interface is ready, but the service still needs its server-side provider settings.";
    if (status === 502 || status === 504) return "The AI provider could not complete the request. Try again in a moment.";
    return "The assistant could not reply. Check your connection and try again.";
  }

  async function sendMessage(text) {
    const question = String(text || "").trim();
    if (!question || busy || !session) return;
    if (question.length > 1200) {
      notice.textContent = "Please keep a message under 1,200 characters.";
      return;
    }

    addMessage("user", question);
    conversation.push({ role: "user", content: question });
    conversation = conversation.slice(-8);
    input.value = "";
    countNode.textContent = "0 / 1200";
    busy = true;
    sendButton.disabled = true;
    input.disabled = true;
    notice.textContent = "Shiroows AI is thinking…";
    const waiting = addMessage("assistant", "Thinking…");
    waiting.querySelector(".bubble").classList.add("thinking");

    try {
      const { data, error } = await supabase.functions.invoke("shiroows-ai", {
        body: { messages: conversation }
      });
      waiting.remove();
      if (error) throw error;
      const reply = String(data && data.reply || "").trim();
      if (!reply) throw new Error("The assistant returned an empty response.");
      addMessage("assistant", reply);
      conversation.push({ role: "assistant", content: reply });
      conversation = conversation.slice(-8);
      notice.textContent = "Chat context is temporary and stays in this tab.";
    } catch (error) {
      waiting.remove();
      addMessage("assistant", friendlyError(error), true);
      notice.textContent = "The message was not saved to a chat history.";
      if (error && error.context && error.context.status === 401) showSignedOut();
    } finally {
      busy = false;
      if (session) {
        sendButton.disabled = false;
        input.disabled = false;
        input.focus();
      }
    }
  }

  chatForm.addEventListener("submit", function (event) {
    event.preventDefault();
    sendMessage(input.value);
  });

  input.addEventListener("input", function () {
    countNode.textContent = input.value.length + " / 1200";
  });

  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });

  document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", function () {
      input.value = button.dataset.prompt || "";
      countNode.textContent = input.value.length + " / 1200";
      input.focus();
    });
  });

  $("clearChatButton").addEventListener("click", clearConversation);

  signInLink.addEventListener("click", async function (event) {
    event.preventDefault();
    $("authMessage").textContent = "Opening Discord sign-in…";
    try {
      const redirectTo = new URL("./", window.location.href).toString();
      const result = await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: { scopes: "identify", redirectTo }
      });
      if (result.error) throw result.error;
    } catch (error) {
      $("authMessage").textContent = "Discord sign-in failed: " + (error.message || "Unknown error");
    }
  });

  supabase.auth.onAuthStateChange(function (_event, currentSession) {
    // Defer Supabase calls until the auth callback releases its internal lock.
    Promise.resolve().then(function () {
      if (currentSession && currentSession.user) showSignedIn(currentSession);
      else showSignedOut();
    });
  });

  supabase.auth.getSession().then(function (result) {
    if (result.error) throw result.error;
    if (result.data.session && result.data.session.user) showSignedIn(result.data.session);
    else showSignedOut();
  }).catch(function () {
    showSignedOut();
    $("authMessage").textContent = "Could not check your Discord session. Refresh the page and retry.";
  });

  setStatus("Checking sign-in", "pending");
})();
