import { dayBlocks, type DiaryEditorProps } from './diary-document';

export function editorState(day: DiaryEditorProps['day']) {
  return {
    photos: day.photos,
    details: day.photoDetails || {},
  };
}

export function editorHtml(day: DiaryEditorProps['day']) {
  const initial = JSON.stringify({
    ...editorState(day),
    blocks: dayBlocks(day),
  }).replace(/</g, '\\u003c');
  return String.raw`<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1"
    />
    <style>
      * {
        box-sizing: border-box;
      }
      html, body { height: 100%; overflow: hidden; }
      body {
        display: flex;
        flex-direction: column;
        margin: 0;
        color: #243746;
        font:
          16px -apple-system,
          BlinkMacSystemFont,
          sans-serif;
        background: white;
      }
      #tools {
        flex-shrink: 0;
        display: flex;
        flex-direction: column-reverse;
        background: white;
        border-top: 1px solid #E9EFF0;
        padding: 10px 10px 0;
      }
      #tools > .row { flex-wrap: nowrap; justify-content: space-around; gap: 0; }
      #tools > .row > button {
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        min-width: 48px; min-height: 58px; gap: 5px; padding: 0 4px; border-radius: 9px;
      }
      .tool-icon { font-size: 20px; font-weight: 600; color: #365C8C; line-height: 24px; }
      .tool-label { font-size: 9px; line-height: 19px; color: #74858B; font-weight: 400; }
      #tools > .row > button[aria-pressed="true"] { background: #E4F3F4; }
      #tools svg { width: 24px; height: 24px; color: #365C8C; }
      .row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      button {
        font: inherit;
        min-height: 40px;
        border: 0;
        border-radius: 8px;
        padding: 8px 10px;
        background: white;
        color: #365d88;
        cursor: pointer;
      }
      button[aria-pressed="true"] {
        background: #cce5e6;
      }
      button:focus-visible,
      input:focus-visible {
        outline: 2px solid #365d88;
      }
      .panel {
        width: 100%; max-width: 540px; align-self: center;
        padding: 12px 14px;
      }
      .panel[hidden] {
        display: none;
      }
      input[type="range"] {
        flex: 1;
        accent-color: #268f9d;
        min-width: 100px;
      }
      .swatch {
        width: 34px;
        height: 34px;
        min-height: 34px;
        padding: 0;
        border: 2px solid #d4dddd;
        margin: 4px;
      }
      .hint {
        display: none;
        width: calc(100% - 48px); max-width: 492px; align-self: center;
        font-size: 12px;
        color: #6c8089;
        line-height: 1.5;
        margin: 6px 24px;
        flex-shrink: 0;
      }
      #editor {
        width: 100%; max-width: 540px; align-self: center;
        outline: none;
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 12px 24px 32px;
        line-height: 1.8;
        overflow-wrap: anywhere;
      }
      #editor p {
        margin: 0 0 12px;
        min-height: 1.8em;
      }
      figure {
        margin: 18px 0;
        position: relative;
      }
      figure img {
        width: 100%;
        max-height: 480px;
        object-fit: contain;
        border-radius: 12px;
        background: #edf5f7;
      }
      figcaption {
        font-size: 12px;
        color: #6c8089;
      }
      figure button {
        position: absolute;
        right: 8px;
        top: 8px;
        box-shadow: 0 1px 6px #0002;
      }
    </style>
  </head>
  <body>
    <div
      id="editor"
      contenteditable="true"
      role="textbox"
      aria-label="일기 내용"
      aria-multiline="true"
    ></div>
    <p class="hint" id="hint">
      꾸밀 글자를 선택한 뒤 서식을 눌러 주세요. 사진은 커서 위치에 추가돼요.
    </p>
    <div id="tools">
      <div class="row">
        <button id="photo" aria-label="사진 추가">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/></svg>
          <span class="tool-label">사진 추가</span>
        </button>
        <button id="sizeButton" aria-label="글자 크기"><span class="tool-icon">Aa</span><span id="sizeLabel" class="tool-label">16px</span></button>
        <button id="colorButton" aria-label="글자색"><span id="colorIcon" class="tool-icon">●</span><span class="tool-label">글자색</span></button>
        <button id="bold" aria-label="굵게" aria-pressed="false"><span class="tool-icon">B</span><span class="tool-label">굵게</span></button>
        <button id="highlightButton" aria-label="형광펜"><span class="tool-icon">▰</span><span class="tool-label">형광펜</span></button>
      </div>
      <div id="sizePanel" class="panel" hidden>
        <label for="size">글자 크기 · <output id="sizeValue">16</output>px</label>
        <div class="row">
          <span>가⁻</span
          ><input id="size" type="range" min="12" max="32" step="1" value="16" /><span
            style="font-size: 24px"
            >가⁺</span
          >
        </div>
      </div>
      <div id="colorPanel" class="panel" hidden>
        <div>글자색 선택</div>
        <div id="colors"></div>
      </div>
      <div id="highlightPanel" class="panel" hidden>
        <div>형광펜 색 선택</div>
        <div id="highlights"></div>
        <button id="clearHighlight">형광펜 지우기</button>
      </div>
    </div>
    <script>
      const editor = document.getElementById("editor"),
        initial = ${initial};
      let savedRange = null,
        composing = false,
        formatting = false,
        knownPhotos = initial.photos.slice();
      const send = (payload) => {
        const message = { source: "diary-editor", ...payload };
        if (window.ReactNativeWebView)
          window.ReactNativeWebView.postMessage(JSON.stringify(message));
        else parent.postMessage(message, "*");
      };

      function photoNode(photo) {
        const figure = document.createElement("figure");
        figure.contentEditable = "false";
        figure.dataset.photo = JSON.stringify(photo);
        const img = document.createElement("img");
        if (
          typeof photo === "string" &&
          /^(https?:|blob:|data:image\/|file:)/.test(photo)
        )
          img.src = photo;
        img.alt = "여행 사진";
        const button = document.createElement("button");
        button.textContent = "사진 정보 · 삭제";
        button.onclick = () => send({ type: "photo", photo });
        const caption = document.createElement("figcaption");
        figure.append(img, button, caption);
        return figure;
      }
      function render(blocks) {
        editor.replaceChildren();
        for (const block of blocks) {
          if (block.type === "photo") editor.append(photoNode(block.photo));
          else {
            const p = document.createElement("p");
            for (const run of block.runs) {
              const span = document.createElement("span");
              span.textContent = run.text;
              span.style.whiteSpace = "pre-wrap";
              if (run.bold) span.style.fontWeight = "700";
              if (run.color) span.style.color = run.color;
              if (run.highlight) span.style.backgroundColor = run.highlight;
              if (run.size) span.style.fontSize = run.size + "px";
              p.append(span);
            }
            if (!p.textContent) p.innerHTML = "<br>";
            editor.append(p);
          }
        }
        if (!editor.lastChild || editor.lastChild.tagName === "FIGURE")
          editor.insertAdjacentHTML("beforeend", "<p><br></p>");
      }
      function readBlocks() {
        const blocks = [];
        let runs = [];
        const flush = () => {
          if (runs.length) {
            blocks.push({ type: "text", runs });
            runs = [];
          }
        };
        function walk(node) {
          if (node.nodeType === 3) {
            const text = node.textContent.replace(/\u200b/g, "");
            if (!text) return;
            const css = getComputedStyle(node.parentElement);
            let parent = node.parentElement,
              background;
            while (parent && parent !== editor) {
              const color = getComputedStyle(parent).backgroundColor;
              if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") {
                background = color;
                break;
              }
              parent = parent.parentElement;
            }
            runs.push({
              text,
              bold: Number(css.fontWeight) >= 600 || css.fontWeight === "bold",
              color: css.color,
              highlight: background,
              size: parseFloat(css.fontSize),
            });
            return;
          }
          if (node.nodeType !== 1) return;
          if (node.dataset.photo) {
            flush();
            blocks.push({ type: "photo", photo: JSON.parse(node.dataset.photo) });
            return;
          }
          const block = ["P", "DIV"].includes(node.tagName);
          if (block) flush();
          if (node.tagName === "BR") runs.push({ text: "\n" });
          else Array.from(node.childNodes).forEach(walk);
          if (block) {
            if (!runs.length) runs.push({ text: "" });
            flush();
          }
        }
        Array.from(editor.childNodes).forEach(walk);
        flush();
        return blocks;
      }
      function changed() {
        if (!composing) send({ type: "change", blocks: readBlocks() });
      }
      document.addEventListener("selectionchange", () => {
        const selection = getSelection();
        if (
          selection.rangeCount &&
          editor.contains(selection.anchorNode) &&
          editor.contains(selection.focusNode)
        ) {
          savedRange = selection.getRangeAt(0).cloneRange();
          document
            .getElementById("bold")
            .setAttribute("aria-pressed", String(document.queryCommandState("bold")));
        }
      });
      function restore() {
        editor.focus();
        const selection = getSelection();
        selection.removeAllRanges();
        if (savedRange && editor.contains(savedRange.commonAncestorContainer))
          selection.addRange(savedRange);
        else {
          const range = document.createRange();
          range.selectNodeContents(editor.lastElementChild || editor);
          range.collapse(false);
          selection.addRange(range);
        }
        return selection;
      }
      function format(command, value) {
        document.getElementById("hint").style.display = "none";
        const selection = restore(), range = selection.getRangeAt(0);
        const typing = range.collapsed;
        if (typing) {
          // 빈 선택 영역에도 서식을 남겨 다음 입력과 한글 조합에 이어지게 한다.
          const marker = document.createTextNode("\u200b");
          if (range.startContainer.nodeType === 1 &&
              range.startContainer.childNodes.length === 1 &&
              range.startContainer.firstChild.nodeName === "BR")
            range.startContainer.replaceChildren(marker);
          else range.insertNode(marker);
          range.selectNodeContents(marker);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        formatting = true;
        document.execCommand("styleWithCSS", false, true);
        document.execCommand(command, false, command === "fontSize" ? "7" : value);
        if (command === "fontSize") {
          editor.querySelectorAll('font[size="7"],span[style*="xxx-large"]').forEach((node) => {
            node.removeAttribute("size");
            node.style.fontSize = value + "px";
          });
        }
        if (typing) selection.collapseToEnd();
        savedRange = selection.getRangeAt(0).cloneRange();
        formatting = false;
        changed();
      }
      document.getElementById("bold").onclick = () => format("bold");
      for (const name of ["size", "color", "highlight"])
        document.getElementById(name + "Button").onclick = () => {
          for (const other of ["size", "color", "highlight"]) {
            const panel = document.getElementById(other + "Panel");
            panel.hidden = other === name ? !panel.hidden : true;
          }
          };
      document.getElementById("tools").addEventListener("pointerdown", (event) => {
        if (event.target.closest("button")) event.preventDefault();
      });
      const slider = document.getElementById("size");
      slider.oninput = () =>
        (document.getElementById("sizeValue").textContent = slider.value);
      slider.onchange = () => {
        format("fontSize", slider.value);
        document.getElementById("sizeLabel").textContent = slider.value + "px";
      };
      function palette(id, colors, command) {
        for (const color of colors) {
          const button = document.createElement("button");
          button.className = "swatch";
          button.style.backgroundColor = color;
          button.setAttribute("aria-label", color);
          button.onclick = () => {
            format(command, color);
            if (command === 'foreColor')
              document.getElementById('colorIcon').style.color = color;
          };
          document.getElementById(id).append(button);
        }
      }
      palette(
        "colors",
        [
          "#243746",
          "#365d88",
          "#e24d4d",
          "#e88b24",
          "#23835b",
          "#237abd",
          "#8454b3",
          "#777777",
        ],
        "foreColor",
      );
      palette("highlights", ["#fff6c9", "#d5f3df", "#dceeff", "#f9dce8"], "hiliteColor");
      document.getElementById("clearHighlight").onclick = () =>
        format("hiliteColor", "transparent");
      function addPhoto() {
        restore();
        savedRange = getSelection().getRangeAt(0).cloneRange();
        send({ type: "add-photo" });
      }
      document.getElementById("photo").onclick = addPhoto;
      function inputChanged() {
        if (composing || formatting) return;
        const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          let index;
          while ((index = node.data.indexOf("\u200b")) !== -1)
            node.deleteData(index, 1);
        }
        const selection = getSelection();
        if (selection.rangeCount && editor.contains(selection.anchorNode))
          savedRange = selection.getRangeAt(0).cloneRange();
        changed();
      }
      editor.oninput = inputChanged;
      editor.addEventListener("compositionstart", () => (composing = true));
      editor.addEventListener("compositionend", () => {
        composing = false;
        inputChanged();
      });
      editor.onpaste = (event) => {
        event.preventDefault();
        document.execCommand(
          "insertText",
          false,
          event.clipboardData.getData("text/plain"),
        );
      };
      editor.ondrop = (event) => event.preventDefault();
      window.syncDiary = (state) => {
        const added = state.photos.filter((photo) => !knownPhotos.includes(photo));
        knownPhotos = state.photos.slice();
        editor.querySelectorAll("figure").forEach((node) => {
          if (!state.photos.includes(JSON.parse(node.dataset.photo))) node.remove();
        });
        if (added.length) {
          const selection = restore(),
            range = selection.getRangeAt(0);
          range.collapse(false);
          const fragment = document.createDocumentFragment();
          for (const [index, photo] of added.entries()) {
            fragment.append(photoNode(photo));
            if (index < added.length - 1) {
              const gap = document.createElement("p");
              gap.innerHTML = "<br>";
              fragment.append(gap);
            }
          }
          const after = document.createElement("p");
          after.innerHTML = "<br>";
          fragment.append(after);
          const paragraph =
            range.startContainer.nodeType === 1
              ? range.startContainer
              : range.startContainer.parentElement;
          const top = paragraph.closest("p,div");
          if (top && top !== editor && editor.contains(top)) {
            const tail = range.cloneRange();
            tail.setEndAfter(top.lastChild || top);
            after.replaceChildren(tail.extractContents());
            if (!after.childNodes.length) after.innerHTML = "<br>";
            top.after(fragment);
          } else range.insertNode(fragment);
          const cursor = document.createRange();
          cursor.selectNodeContents(after);
          cursor.collapse(true);
          selection.removeAllRanges();
          selection.addRange(cursor);
          savedRange = cursor.cloneRange();
          changed();
        }
        editor.querySelectorAll("figure").forEach((node) => {
          const photo = JSON.parse(node.dataset.photo),
            info = state.details[photo] || {};
          if (info.previewUrl) node.querySelector("img").src = info.previewUrl;
          node.querySelector("figcaption").textContent = [
            info.time,
            info.place || info.locationStatus,
          ]
            .filter(Boolean)
            .join(" · ");
        });
        document.getElementById("photo").title = "사진 " + state.photos.length + "/20장";
        document.getElementById("photo").disabled = state.photos.length >= 20;
      };
      window.addEventListener("message", (event) => {
        if (event.source === parent && event.data?.type === "sync-diary")
          window.syncDiary(event.data.state);
      });
      render(initial.blocks);
      window.syncDiary(initial);
      send({ type: "ready" });
    </script>
  </body>
</html>
`;
}
