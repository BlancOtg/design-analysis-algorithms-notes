/** "Your notes" section — notes saved in this browser via localStorage. */

const NOTE_KEY = "algorithms-ch1-notes-v1";

function loadNotes() {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((n) => n && typeof n.body === "string")
      .map((n) => ({
        id: String(n.id || Math.random().toString(36).slice(2)),
        title: String(n.title || ""),
        body: n.body,
        updated: Number(n.updated) || 0,
      }));
  } catch {
    return [];
  }
}

function persist(notes) {
  try {
    localStorage.setItem(NOTE_KEY, JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}

function formatDate(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

const MARKUP = `
  <div class="widget" id="notes-widget">
    <div class="widget-head">
      <span class="dot"></span><h3>Add a note</h3>
      <span class="hint">stored in this browser only</span>
    </div>
    <div class="widget-body">
      <form class="note-form" id="note-form">
        <div class="field note-title-field">
          <label for="note-title">Title <span class="muted">(optional)</span></label>
          <input id="note-title" type="text" maxlength="120" placeholder="e.g. Euclid vs consecutive checking" />
        </div>
        <div class="field note-body-field">
          <label for="note-body">Note</label>
          <textarea id="note-body" rows="5" placeholder="Anything worth keeping from the lecture, a worked example, or a question for later…"></textarea>
        </div>
        <div class="note-form-actions">
          <button class="btn" type="submit" id="note-save">Save note</button>
          <button class="btn secondary" type="button" id="note-clear">Clear</button>
          <span class="note-status small muted" id="note-status">Ctrl / ⌘ + Enter saves.</span>
        </div>
      </form>
    </div>
  </div>

  <div class="note-list-head">
    <h2>Saved notes</h2>
    <span class="note-count" id="note-count">0 notes</span>
  </div>
  <div id="note-list"></div>
`;

export function mountNotes(root) {
  root.innerHTML = MARKUP;

  const form = root.querySelector("#note-form");
  const titleInput = root.querySelector("#note-title");
  const bodyInput = root.querySelector("#note-body");
  const status = root.querySelector("#note-status");
  const list = root.querySelector("#note-list");
  const countEl = root.querySelector("#note-count");
  const clearBtn = root.querySelector("#note-clear");

  let notes = loadNotes();
  let editingId = null;

  function say(message, tone = "") {
    status.textContent = message;
    status.style.color = tone === "bad" ? "var(--danger)" : "";
  }

  function countLabel() {
    const n = notes.length;
    countEl.textContent = `${n} note${n === 1 ? "" : "s"}`;
  }

  function emptyState() {
    const d = document.createElement("div");
    d.className = "note-empty";
    d.innerHTML = `<p><strong>No notes yet.</strong></p><p class="small muted">Write one above — it will appear here, and survive a reload of this page.</p>`;
    list.appendChild(d);
  }

  function noteCard(note) {
    const card = document.createElement("article");
    card.className = "note-item";
    card.dataset.id = note.id;

    if (editingId === note.id) {
      const titleField = document.createElement("input");
      titleField.type = "text";
      titleField.className = "note-edit-title";
      titleField.maxLength = 120;
      titleField.value = note.title;
      titleField.placeholder = "Title (optional)";

      const bodyField = document.createElement("textarea");
      bodyField.className = "note-edit-body";
      bodyField.rows = 6;
      bodyField.value = note.body;

      const actions = document.createElement("div");
      actions.className = "note-actions";
      actions.innerHTML = `
        <button class="btn tiny" type="button" data-act="save-edit">Save changes</button>
        <button class="btn secondary tiny" type="button" data-act="cancel-edit">Cancel</button>
      `;
      actions.querySelector('[data-act="save-edit"]').addEventListener("click", () => {
        const body = bodyField.value.trim();
        if (!body) {
          bodyField.focus();
          return;
        }
        note.title = titleField.value.trim();
        note.body = body;
        note.updated = Date.now();
        if (!persist(notes)) say("Could not save — browser storage is unavailable.", "bad");
        else say("Note updated.");
        editingId = null;
        render();
      });
      actions.querySelector('[data-act="cancel-edit"]').addEventListener("click", () => {
        editingId = null;
        render();
      });

      card.append(titleField, bodyField, actions);
      return card;
    }

    const head = document.createElement("div");
    head.className = "note-meta";
    const h = document.createElement("h3");
    h.textContent = note.title || "Untitled note";
    const time = document.createElement("span");
    time.className = "note-time";
    time.textContent = formatDate(note.updated);
    head.append(h, time);

    const body = document.createElement("div");
    body.className = "note-body";
    body.textContent = note.body;

    const actions = document.createElement("div");
    actions.className = "note-actions";
    actions.innerHTML = `
      <button class="btn secondary tiny" type="button" data-act="edit">Edit</button>
      <button class="btn secondary tiny" type="button" data-act="delete">Delete</button>
    `;
    actions.querySelector('[data-act="edit"]').addEventListener("click", () => {
      editingId = note.id;
      render();
    });
    actions.querySelector('[data-act="delete"]').addEventListener("click", () => {
      if (!confirm("Delete this note? This cannot be undone.")) return;
      notes = notes.filter((x) => x.id !== note.id);
      persist(notes);
      say("Note deleted.");
      render();
    });

    card.append(head, body, actions);
    return card;
  }

  function render() {
    list.innerHTML = "";
    const ordered = notes.slice().sort((a, b) => b.updated - a.updated);
    if (!ordered.length) emptyState();
    else ordered.forEach((n) => list.appendChild(noteCard(n)));
    countLabel();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const body = bodyInput.value.trim();
    if (!body) {
      bodyInput.focus();
      say("Write something before saving.", "bad");
      return;
    }
    notes.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: titleInput.value.trim(),
      body,
      updated: Date.now(),
    });
    const ok = persist(notes);
    titleInput.value = "";
    bodyInput.value = "";
    bodyInput.style.height = "";
    say(ok ? "Note saved." : "Saved for this session only — browser storage is unavailable.", ok ? "" : "bad");
    render();
    list.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });

  clearBtn.addEventListener("click", () => {
    titleInput.value = "";
    bodyInput.value = "";
    bodyInput.style.height = "";
    say("Cleared. Ctrl / ⌘ + Enter saves.");
    titleInput.focus();
  });

  [titleInput, bodyInput].forEach((el) => {
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
  });

  render();
}
