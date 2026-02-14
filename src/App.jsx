import { useEffect, useRef, useState } from "react";

const styles = {
  container: {
    display: "flex",
    height: "100vh",
    background: "#1e1e1e",
    color: "#d4d4d4",
    fontFamily: "Consolas, Monaco, monospace",
    padding: "8px",
    boxSizing: "border-box",
  },
  editorWrapper: {
    width: "70%",
    display: "flex",
    background: "#1e1e1e",
    height: "100%",
    borderRadius: "6px",
    overflow: "hidden",
  },
  lineNumbers: {
    width: "50px",
    background: "#252526",
    color: "#858585",
    padding: "10px 5px",
    textAlign: "right",
    userSelect: "none",
    fontSize: "14px",
    lineHeight: "20px",
  },
  textarea: {
    width: "100%",
    height: "100%",
    padding: "10px",
    background: "#1e1e1e",
    color: "#d4d4d4",
    border: "none",
    outline: "none",
    resize: "none",
    fontSize: "14px",
    lineHeight: "20px",
    boxSizing: "border-box",
  },
  dashboard: {
    width: "30%",
    borderLeft: "1px solid #333",
    background: "#1e1e1e",
  },
  logList: {
    height: "100%",
    overflow: "auto",
    padding: "10px",
    fontSize: "13px",
  },
};

const isMac = navigator.platform.toUpperCase().includes("MAC");

export default function App() {
  const editorRef = useRef(null);

  // ================= STATE =================
  const [content, setContent] = useState("");
  const [undoStack, setUndoStack] = useState([""]);
  const [redoStack, setRedoStack] = useState([]);
  const [logs, setLogs] = useState([]);

  const lineCount = content.split("\n").length;

  const highlightCountRef = useRef(0);
  const debounceTimer = useRef(null);
  const chordState = useRef(null);
  const chordTimer = useRef(null);

  // ================= LOGGING =================
  const logEndRef = useRef(null);

  const addLog = (msg) => {
    setLogs((prev) => [...prev, msg]);

    setTimeout(() => {
      logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 0);
  };

  // ================= DEBOUNCED HIGHLIGHT =================
  const runHighlight = () => {
    highlightCountRef.current += 1;
  };

  const debouncedHighlight = () => {
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(runHighlight, 200);
  };

  // ================= HISTORY =================
  const pushHistory = (newContent) => {
    setUndoStack((prev) => [...prev, newContent]);
    setRedoStack([]);
  };

  // ================= INPUT HANDLER =================
  const handleInput = (e) => {
    const value = e.target.value;
    setContent(value);
    pushHistory(value);
    debouncedHighlight();
    addLog(`input`);
  };

  // ================= UNDO =================
  const undo = () => {
    setUndoStack((prev) => {
      if (prev.length <= 1) return prev;

      const newUndo = [...prev];
      const current = newUndo.pop();

      setRedoStack((r) => [...r, current]);
      const previous = newUndo[newUndo.length - 1];
      setContent(previous);
      editorRef.current.value = previous;

      return newUndo;
    });
  };

  // ================= REDO =================
  const redo = () => {
    setRedoStack((prev) => {
      if (!prev.length) return prev;

      const newRedo = [...prev];
      const next = newRedo.pop();

      setUndoStack((u) => [...u, next]);
      setContent(next);
      editorRef.current.value = next;

      return newRedo;
    });
  };

  // ================= INDENT =================
  const indentLine = (shift = false) => {
    const textarea = editorRef.current;
    const start = textarea.selectionStart;
    const value = textarea.value;

    const lineStart = value.lastIndexOf("\n", start - 1) + 1;

    if (shift) {
      if (value.slice(lineStart, lineStart + 2) === "  ") {
        const newVal =
          value.slice(0, lineStart) + value.slice(lineStart + 2);
        textarea.value = newVal;
        setContent(newVal);
      }
    } else {
      const newVal =
        value.slice(0, lineStart) + "  " + value.slice(lineStart);
      textarea.value = newVal;
      setContent(newVal);
    }

    pushHistory(textarea.value);
    textarea.focus();
  };

  // ================= ENTER INDENT =================
  const handleEnterIndent = (e) => {
    const textarea = editorRef.current;
    const start = textarea.selectionStart;
    const value = textarea.value;

    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const currentLine = value.slice(lineStart, start);
    const indentMatch = currentLine.match(/^(\s+)/);
    const indent = indentMatch ? indentMatch[1] : "";

    e.preventDefault();

    const newVal =
      value.slice(0, start) + "\n" + indent + value.slice(start);

    textarea.value = newVal;
    setContent(newVal);
    pushHistory(newVal);

    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd =
        start + 1 + indent.length;
    });
  };

  // ================= COMMENT TOGGLE =================
  const toggleComment = () => {
    const textarea = editorRef.current;
    const value = textarea.value;

    if (value.startsWith("// ")) {
      const newVal = value.replace(/^\/\/ /, "");
      textarea.value = newVal;
      setContent(newVal);
      pushHistory(newVal);
    } else {
      const newVal = "// " + value;
      textarea.value = newVal;
      setContent(newVal);
      pushHistory(newVal);
    }
  };

  // ================= KEYDOWN =================
  const handleKeyDown = (e) => {
    const modifier = isMac ? e.metaKey : e.ctrlKey;

    addLog(`keydown ${e.key}`);

    // ===== SAVE =====
    if (modifier && e.key === "s") {
      e.preventDefault();
      addLog("Action: Save");
      return;
    }

    // ===== UNDO =====
    if (modifier && e.key === "z" && !e.shiftKey) {
      e.preventDefault();
      undo();
      return;
    }

    // ===== REDO =====
    if (modifier && e.key === "z" && e.shiftKey) {
      e.preventDefault();
      redo();
      return;
    }

    // ===== TAB =====
    if (e.key === "Tab") {
      e.preventDefault();
      indentLine(e.shiftKey);
      return;
    }

    // ===== ENTER =====
    if (e.key === "Enter") {
      handleEnterIndent(e);
      return;
    }

    // ===== COMMENT =====
    if (modifier && e.key === "/") {
      e.preventDefault();
      toggleComment();
      return;
    }

    // ===== CHORD START =====
    if (modifier && e.key.toLowerCase() === "k") {
      e.preventDefault(); // ⭐ CRITICAL FIX
      chordState.current = true;

      clearTimeout(chordTimer.current);
      chordTimer.current = setTimeout(() => {
        chordState.current = null;
      }, 2000);

      return;
    }

    // ===== CHORD END =====
    if (
      chordState.current &&
      modifier &&
      e.key.toLowerCase() === "c"
    ) {
      e.preventDefault();
      addLog("Action: Chord Success");
      chordState.current = null;
    }
  };

  // ================= EXPOSE GLOBAL =================
  useEffect(() => {
    window.getEditorState = () => ({
      content,
      historySize: undoStack.length,
    });

    window.getHighlightCallCount = () =>
      highlightCountRef.current;
  }, [content, undoStack]);

  // ================= UI =================
  return (
    <div data-test-id="editor-container" style={styles.container}>
      {/* ===== EDITOR ===== */}
      <div style={styles.editorWrapper}>
        {/* Line Numbers */}
        <div style={styles.lineNumbers}>
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={editorRef}
          data-test-id="editor-input"
          style={styles.textarea}
          value={content}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          role="textbox"
          aria-multiline="true"
          spellCheck={false}
        />
      </div>

      {/* ===== DASHBOARD ===== */}
      <div data-test-id="event-dashboard" style={styles.dashboard}>
        <div data-test-id="event-log-list" style={styles.logList}>
          {logs.map((log, i) => (
            <div data-test-id="event-log-entry" key={i}>
              {log}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}