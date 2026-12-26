import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./App.css";

function App() {
  const [stackTrace, setStackTrace] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("errorHistory")) || [];
    } catch {
      return [];
    }
  });

  // Save History
  const saveHistory = (updatedHistory) => {
    setHistory(updatedHistory);
    localStorage.setItem(
      "errorHistory",
      JSON.stringify(updatedHistory)
    );
  };

  // Delete Individual History
  const deleteHistory = (id) => {
    const updatedHistory = history.filter(
      (item) => item.id !== id
    );
    saveHistory(updatedHistory);
  };

  // Clear All History
  const clearAllHistory = () => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete all error history?"
    );

    if (confirmDelete) {
      saveHistory([]);
    }
  };

  // Copy Explanation
  const copyExplanation = async () => {
    try {
      await navigator.clipboard.writeText(result);
      alert("Explanation copied successfully!");
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = result;
      document.body.appendChild(textArea);
      textArea.select();

      const copied = document.execCommand("copy");
      document.body.removeChild(textArea);

      alert(
        copied
          ? "Explanation copied successfully!"
          : "Unable to copy explanation."
      );
    }
  };

  // Download Explanation
  const downloadExplanation = () => {
    const blob = new Blob([result], {
      type: "text/plain",
    });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Java-Error-Explanation.txt";
    link.click();

    window.URL.revokeObjectURL(url);
  };

  // Explain Java Error with Input Validation and Error Handling
const explainError = async () => {
  // 1. Check empty input
  if (!stackTrace.trim()) {
    alert("Please paste a Java error first!");
    return;
  }

  // 2. Check minimum input length
  if (stackTrace.trim().length < 10) {
    alert("Please enter a valid Java error or stack trace.");
    return;
  }

  setLoading(true);
  setResult("");

  try {
    // 3. Connect to backend
    const response = await fetch(
      "https://stacktrace-helper-backend-service.onrender.com/api/explain",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          stackTrace: stackTrace.trim(),
        }),
      }
    );

    // 4. Check backend response
    if (!response.ok) {
      throw new Error(
        `Server error: ${response.status}. Please try again.`
      );
    }

    // 5. Read AI response
    const data = await response.json();

    const explanation =
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("\n")
        .trim();

    // 6. Check AI response
    if (!explanation) {
      throw new Error(
        "No explanation received from AI. Please try again."
      );
    }

    // 7. Display explanation
    setResult(explanation);

    // 8. Save history
    const newHistory = [
      {
        id: Date.now(),
        error: stackTrace.trim(),
        explanation,
        date: new Date().toLocaleString(),
      },
      ...history,
    ];

    saveHistory(newHistory);

  } catch (error) {
    console.error("Error:", error);

    if (error instanceof TypeError) {
      setResult(
        "Unable to connect to the backend. Please make sure your Spring Boot server is running on port 8082."
      );
    } else {
      setResult(
        error.message || "Something went wrong. Please try again."
      );
    }

  } finally {
    setLoading(false);
  }
};

  

  return (
    <div className="app">

      {/* Navbar */}
      <header className="navbar">
        <h2>⚡ StackTrace Helper</h2>
        <span>AI-Powered Java Error Analyzer</span>
      </header>

      <main className="container">

        {/* Hero */}
        <section className="hero">
          <h1>Debug Smarter. Code Better.</h1>
          <p>
            Understand Java errors easily with AI-powered
            explanations and solutions.
          </p>
        </section>

        {/* Input */}
        <section className="input-card">
          <h2>Paste Your Java Stack Trace</h2>

          <textarea
            placeholder="Paste your Java error or stack trace here..."
            value={stackTrace}
            onChange={(e) => setStackTrace(e.target.value)}
          />

          <div className="buttons">
            <button
              onClick={explainError}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "✨ Explain Error"}
            </button>

            <button
              className="clear-btn"
              onClick={() => {
                setStackTrace("");
                setResult("");
              }}
            >
              Clear
            </button>
          </div>
        </section>

        {/* AI Explanation */}
        {result && (
          <section className="result-card">
            <h2>🤖 AI Explanation</h2>

            <div className="result-text">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {result}
              </ReactMarkdown>
            </div>

            <div className="result-buttons">
              <button onClick={copyExplanation}>
                📋 Copy Explanation
              </button>

              <button onClick={downloadExplanation}>
                ⬇ Download Explanation
              </button>
            </div>
          </section>
        )}

        {/* History */}
        <section className="history-card">

          <div className="history-header">
            <h2>📚 Previous Error History</h2>

            {history.length > 0 && (
              <button
                className="clear-history-btn"
                onClick={clearAllHistory}
              >
                🗑 Clear All History
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p>No previous errors found.</p>
          ) : (
            history.map((item) => (
              <div className="history-item" key={item.id}>
                <p>
                  <strong>Date:</strong> {item.date}
                </p>

                <p className="history-error">
                  {item.error.substring(0, 120)}...
                </p>

                <button
                  onClick={() => {
                    setStackTrace(item.error);
                    setResult(item.explanation);
                  }}
                >
                  View Explanation
                </button>

                <button
                  className="delete-btn"
                  onClick={() => deleteHistory(item.id)}
                >
                  🗑 Delete
                </button>
              </div>
            ))
          )}
        </section>

      </main>

      {/* Footer */}
      <footer>
        Built with React | Spring Boot | Gemini AI
      </footer>

    </div>
  );
}

export default App;
