
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  X,
  Send,
  Sparkles,
  MessageCircle,
  Trash2,
  Plus,
  User,
  ArrowDown,
  LoaderCircle,
} from "lucide-react";

import "./PersonalAssistant.css";

const API_URL = `${import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"}/assistant/chat`;

const suggestions = [
  {
    title: "About Ankit",
    prompt: "Tell me about Ankit Singh.",
    icon: User,
  },
  {
    title: "Technical skills",
    prompt: "What are Ankit's technical skills?",
    icon: Sparkles,
  },
  {
    title: "Projects",
    prompt: "Explain Ankit's projects.",
    icon: Bot,
  },
  {
    title: "Career goals",
    prompt: "What kind of software engineering roles is Ankit preparing for?",
    icon: MessageCircle,
  },
];

function PersonalAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => textareaRef.current?.focus(), 150);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const startNewChat = () => {
    abortControllerRef.current?.abort();
    setMessages([]);
    setInput("");
    setError("");
    setLoading(false);

    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const sendMessage = async (messageText) => {
    const text = messageText.trim();

    if (!text || loading) return;

    setError("");
    setInput("");

    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: text,
      },
    ];

    setMessages([
      ...updatedMessages,
      {
        role: "assistant",
        content: "",
      },
    ]);

    setLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Unable to connect to the AI assistant.");
      }

      if (!response.body) {
        throw new Error("Streaming is not supported by this response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      let assistantResponse = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        assistantResponse += decoder.decode(value, {
          stream: true,
        });

        setMessages((previous) => {
          const updated = [...previous];

          updated[updated.length - 1] = {
            role: "assistant",
            content: assistantResponse,
          };

          return updated;
        });
      }

      const remaining = decoder.decode();

      if (remaining) {
        assistantResponse += remaining;

        setMessages((previous) => {
          const updated = [...previous];

          updated[updated.length - 1] = {
            role: "assistant",
            content: assistantResponse,
          };

          return updated;
        });
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(
          "Something went wrong. Please check that the backend is running and try again."
        );

        setMessages((previous) => {
          const updated = [...previous];

          if (
            updated.length &&
            updated[updated.length - 1].role === "assistant" &&
            !updated[updated.length - 1].content
          ) {
            updated.pop();
          }

          return updated;
        });
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          className="assistant-launcher"
          onClick={() => setIsOpen(true)}
          aria-label="Open personal AI assistant"
        >
          <MessageCircle size={22} />
          <span>Ask Ankit AI</span>
        </button>
      )}

      {isOpen && (
        <section className="chatgpt-window">
          <header className="chatgpt-header">
            <div className="chatgpt-brand">
              <div className="chatgpt-logo">
                <Sparkles size={19} />
              </div>

              <div>
                <h3>Ankit AI</h3>
                <span>Personal AI Assistant</span>
              </div>
            </div>

            <div className="chatgpt-header-actions">
              <button
                onClick={startNewChat}
                title="New chat"
                aria-label="New chat"
              >
                <Plus size={19} />
              </button>

              <button
                onClick={() => setMessages([])}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 size={17} />
              </button>

              <button
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <main className="chatgpt-messages">
            {messages.length === 0 ? (
              <div className="chatgpt-welcome">
                <div className="welcome-icon">
                  <Sparkles size={30} />
                </div>

                <h1>How can I help you?</h1>

                <p>
                  I'm Ankit's personal AI assistant. Ask me about his
                  background, technical skills, projects, and career goals.
                </p>

                <div className="suggestion-grid">
                  {suggestions.map((item) => {
                    const Icon = item.icon;

                    return (
                      <button
                        key={item.title}
                        className="suggestion-card"
                        onClick={() => sendMessage(item.prompt)}
                        disabled={loading}
                      >
                        <Icon size={18} />
                        <span>{item.title}</span>
                        <small>{item.prompt}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="conversation">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`chat-message ${
                      message.role === "user" ? "user-message" : "ai-message"
                    }`}
                  >
                    <div className="message-avatar">
                      {message.role === "user" ? (
                        <User size={17} />
                      ) : (
                        <Sparkles size={17} />
                      )}
                    </div>

                    <div className="message-content">
                      <div className="message-name">
                        {message.role === "user" ? "You" : "Ankit AI"}
                      </div>

                      <div className="message-text">
                        {message.content ||
                        (message.role === "assistant" && loading) ? (
                          message.content || (
                            <span className="typing-indicator">
                              <i />
                              <i />
                              <i />
                            </span>
                          )
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}

                <div ref={messagesEndRef} />
              </div>
            )}

            {error && <div className="chat-error">{error}</div>}
          </main>

          <footer className="chatgpt-footer">
            <form className="chatgpt-input-area" onSubmit={handleSubmit}>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message Ankit AI..."
                rows={1}
                disabled={loading}
              />

              <button
                type="submit"
                className="send-button"
                disabled={!input.trim() || loading}
                aria-label="Send message"
              >
                {loading ? (
                  <LoaderCircle size={19} className="spin" />
                ) : (
                  <Send size={19} />
                )}
              </button>
            </form>

            <p className="chatgpt-disclaimer">
              <Sparkles size={12} />
              AI can make mistakes. Verify important information.
            </p>
          </footer>
        </section>
      )}
    </>
  );
}

export default PersonalAssistant;
