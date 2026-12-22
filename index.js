const addNoteBtn = document.getElementById("addNote");
const appContainer = document.getElementById("app");

function createNote(id = Date.now(), content = "", x = 100, y = 200, isNew = false) {
    const noteCard = document.createElement("div");
    noteCard.className = "noteCard";
    noteCard.dataset.id = id;
    noteCard.style.position = "absolute";
    noteCard.style.left = `${x}px`;
    noteCard.style.top = `${y}px`;

    const header = document.createElement("div");
    header.className = "noteHeader";
    noteCard.appendChild(header);

    const popoutBtn = document.createElement("button");
    popoutBtn.className = "popoutBtn";
    popoutBtn.textContent = "popout";
    header.appendChild(popoutBtn);

    const saveBtn = document.createElement("button");
    saveBtn.className = "saveBtn";
    saveBtn.textContent = "save";
    header.appendChild(saveBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "deleteBtn";
    deleteBtn.textContent = "x";
    header.appendChild(deleteBtn);
    

    const textArea = document.createElement("textarea");
    textArea.className = "note";
    textArea.dataset.id = id;
    textArea.value = content;
    textArea.placeholder = "start typing...";
    textArea.style.left = `${x}px`;
    textArea.style.top = `${y}px`;

saveBtn.addEventListener("click", () => {
    const textContent = textArea.value;

    if (!textContent.trim()) {
        alert("Cannot save empty note.");
        return;
    }

    let userFileName = prompt("Enter a name for your note:", `note-${id}.txt`);

    if (userFileName === null) return;

    userFileName = userFileName.trim() || `note-${id}.txt`;
 
    if (!userFileName.endsWith(".txt")) {
        userFileName += ".txt";
    }

    saveToFile(textContent, userFileName);
});

popoutBtn.addEventListener("click", () => popoutNote(noteCard));
    
const channel = new BroadcastChannel(`note-${id}`);
noteCard.channel = channel;

channel.onmessage = event => {
    textArea.value = event.data;
    autosaveNotes();
};

textArea.addEventListener("input", () => {
    autosaveNotes();
    channel.postMessage(textArea.value);
});

deleteBtn.addEventListener("click", () => {
    deleteNote(noteCard);
});

    makeDraggable(noteCard, header);
    noteCard.appendChild(textArea);
    appContainer.appendChild(noteCard);

    if (isNew) { 
        autosaveNotes();
    }
}

function autosaveNotes() {
    const notes = Array.from(document.querySelectorAll(".noteCard")).map(card => {
        const textArea = card.querySelector("textarea");
        return {
        id: card.dataset.id,
        content: textArea ? textArea.value : "",
        x: parseInt(card.style.left, 10) || 100,
        y: parseInt(card.style.top, 10) || 100,
        };
    });
    localStorage.setItem("notes", JSON.stringify(notes));
}

function saveToFile(content, filename = "note.txt") {
    const blob= new Blob([content], {type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function deleteNote(noteCard) {
    noteCard.channel.close();
    if (noteCard.popup && !noteCard.popup.closed) {
        noteCard.popup.close();
    }
    noteCard.remove();
    autosaveNotes();
}

function loadNotes() {
    const saved = JSON.parse(localStorage.getItem("notes") || "[]");
    saved.forEach(note => {
        createNote(note.id, note.content, note.x, note.y);
    });
}

addNoteBtn.addEventListener("click", () => createNote(undefined, "", 100, 200, true));
window.onload = () => loadNotes();

function makeDraggable(element, handle = element) {
    let offsetX, offsetY;

    handle.addEventListener("mousedown", e => {
        offsetX = e.clientX - element.offsetLeft;
        offsetY = e.clientY - element.offsetTop;

        function mouseMove(e) {
            element.style.left = `${e.clientX - offsetX}px`;
            element.style.top = `${e.clientY - offsetY}px`;
        }
        function mouseUp() {
            document.removeEventListener("mousemove", mouseMove);
            document.removeEventListener("mouseup", mouseUp);
            autosaveNotes();
        }

        document.addEventListener("mousemove", mouseMove);
        document.addEventListener("mouseup", mouseUp);
    });
}

function popoutNote(noteCard) {
    const id = noteCard.dataset.id;
    const content = noteCard.querySelector("textarea").value;
    const channelName = `note-${id}`;
    const popup = window.open("", channelName, "width=400,height=400,resizable=yes");
    if (!popup) return;
    noteCard.popup = popup;

    const safeContent = JSON.stringify(content).replace(/</g, "\\u003c");
    const safeChannel = JSON.stringify(channelName);

    popup.document.open();
    popup.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>plekko</title>
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
            <style>
                * { box-sizing: border-box; }
                html, body { height: 100%; margin: 0; }
                body {
                    display: flex;
                    flex-direction: column;
                    background: #121212;
                    color: #efefef;
                    font-family: "Space Mono", monospace;
                }
                .bar {
                    padding: 0.5rem 0.75rem;
                    background: #1a1a1a;
                    border-bottom: 1px solid #3f3f46;
                    color: #818cf8;
                    font-size: 0.75rem;
                    letter-spacing: 0.1em;
                    user-select: none;
                }
                textarea {
                    flex: 1;
                    width: 100%;
                    padding: 0.75rem;
                    background: transparent;
                    color: #efefef;
                    border: none;
                    outline: none;
                    resize: none;
                    font-family: inherit;
                    font-size: 0.9rem;
                    line-height: 1.5;
                    caret-color: #818cf8;
                }
                textarea::placeholder { color: #52525b; }
                textarea::selection { background: #818cf8; color: #121212; }
                textarea::-webkit-scrollbar { width: 8px; }
                textarea::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
                textarea { scrollbar-width: thin; scrollbar-color: #3f3f46 transparent; }
            </style>
        </head>
        <body>
            <div class="bar">plekko</div>
            <textarea id="popupNote" placeholder="start typing..."></textarea>
            <script>
                const ta = document.getElementById('popupNote');
                const channel = new BroadcastChannel(${safeChannel});
                ta.value = ${safeContent};
                ta.addEventListener('input', () => {
                    channel.postMessage(ta.value);
                });
                channel.onmessage = event => {
                    ta.value = event.data;
                };
            </script>
        </body>
        </html>
    `);
    popup.document.close();
}