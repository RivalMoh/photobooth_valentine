// constants
const WIDTH = 1176, HEIGHT = 1470;

// dom elements
const canvas = document.getElementById('finalCanvas'),
      ctx = canvas.getContext('2d'),
      stickerBtnsContainer = document.getElementById('stickerBtns'),
      downloadBtn = document.getElementById('downloadBtn'),
      homeBtn = document.getElementById('homeBtn');

// ===== STICKER CONFIGURATION =====
const STICKER_LIST = [
  { name: 'Heart Red', file: 'heart-red.png' },
  { name: 'Heart Pink', file: 'heart-pink.png' },
  { name: 'Teddy Bear', file: 'bear.png' },
  { name: 'Rose', file: 'rose.png' },
  { name: 'Cat', file: 'cat.png' },
  { name: 'Cupid Arrow', file: 'cupid-arrow.png' },
  { name: 'Love Letter', file: 'love-letter.png' },
  { name: 'Kiss Mark', file: 'kiss-mark.png' },
  { name: 'Heart Line', file: 'heart_line.png' },
];

const STICKER_BASE_PATH = 'Assets/fish-photobooth/camerapage/stickers/';

// Generate sticker buttons dynamically
function createStickerButtons() {
  STICKER_LIST.forEach(sticker => {
    const btn = document.createElement('button');
    btn.className = 'sticker-btn';
    btn.style.backgroundImage = `url('${STICKER_BASE_PATH}${sticker.file}')`;
    btn.title = sticker.name;
    btn.addEventListener('click', () => addSticker(STICKER_BASE_PATH + sticker.file));
    stickerBtnsContainer.appendChild(btn);
  });

  // Add reset button
  const resetBtn = document.createElement('button');
  resetBtn.className = 'sticker-btn reset-btn-text';
  resetBtn.textContent = '🔄 Reset';
  resetBtn.addEventListener('click', () => { stickers = []; selectedSticker = null; drawCanvas(); });
  stickerBtnsContainer.appendChild(resetBtn);
}

// sticker state
let stickers = [];
let selectedSticker = null;
let dragOffset = { x: 0, y: 0 };
let isResizing = false;
let resizeCorner = null;
let resizeStartDist = 0;
let resizeStartW = 0, resizeStartH = 0;

const HANDLE_SIZE = 40; // size of resize handles in canvas units

// load photo
const finalImage = new Image();
const dataURL = localStorage.getItem('photoStrip');

if (dataURL) {
  finalImage.src = dataURL;
  finalImage.onload = () => {
    drawCanvas();
    createStickerButtons();
  };
  localStorage.removeItem('photoStrip');
} else {
  alert("No photo found! Please take or upload photos first.");
  window.location.href = 'index.html';
}

// draw canvas
function drawCanvas() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(finalImage, 0, 0, WIDTH, HEIGHT);

  stickers.forEach(s => {
    ctx.drawImage(s.img, s.x, s.y, s.width, s.height);

    // draw selection handles if selected
    if (s === selectedSticker) {
      ctx.strokeStyle = '#e75480';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 4]);
      ctx.strokeRect(s.x, s.y, s.width, s.height);
      ctx.setLineDash([]);

      // draw corner resize handles
      const corners = getCorners(s);
      corners.forEach(c => {
        ctx.fillStyle = '#c2185b';
        ctx.beginPath();
        ctx.arc(c.x, c.y, HANDLE_SIZE / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // draw resize arrows
        ctx.fillStyle = '#ffffff';
        ctx.font = `${HANDLE_SIZE * 0.6}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⤡', c.x, c.y);
      });

      // draw delete button (top-right)
      const delX = s.x + s.width + 5;
      const delY = s.y - 5;
      ctx.fillStyle = '#d32f2f';
      ctx.beginPath();
      ctx.arc(delX, delY, HANDLE_SIZE / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `${HANDLE_SIZE * 0.6}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✕', delX, delY);
    }
  });
}

function getCorners(s) {
  return [
    { x: s.x, y: s.y },                       // top-left
    { x: s.x + s.width, y: s.y },             // top-right
    { x: s.x, y: s.y + s.height },            // bottom-left
    { x: s.x + s.width, y: s.y + s.height },  // bottom-right
  ];
}

// add sticker
function addSticker(src) {
  const img = new Image();
  img.src = src;
  img.onload = () => {
    const baseSize = 150;
    const aspect = img.width / img.height;
    const w = baseSize * aspect;
    const h = baseSize;
    stickers.push({
      img,
      x: WIDTH / 2 - w / 2,
      y: HEIGHT / 2 - h / 2,
      width: w,
      height: h,
    });
    selectedSticker = stickers[stickers.length - 1];
    drawCanvas();
  };
  img.onerror = () => console.error('Failed to load sticker:', src);
}

// pointer position
function getPointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const clientX = e.touches?.[0]?.clientX ?? e.clientX;
  const clientY = e.touches?.[0]?.clientY ?? e.clientY;
  return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}

function hitTest(s, mx, my) {
  return mx >= s.x && mx <= s.x + s.width && my >= s.y && my <= s.y + s.height;
}

function hitCorner(s, mx, my) {
  const corners = getCorners(s);
  for (let i = 0; i < corners.length; i++) {
    const dx = mx - corners[i].x;
    const dy = my - corners[i].y;
    if (Math.sqrt(dx * dx + dy * dy) < HANDLE_SIZE) {
      return i;
    }
  }
  return -1;
}

function hitDelete(s, mx, my) {
  const delX = s.x + s.width + 5;
  const delY = s.y - 5;
  const dx = mx - delX;
  const dy = my - delY;
  return Math.sqrt(dx * dx + dy * dy) < HANDLE_SIZE;
}

// === POINTER EVENTS ===
function pointerDown(e) {
  const { x: mx, y: my } = getPointerPos(e);

  // check if clicking delete button on selected sticker
  if (selectedSticker && hitDelete(selectedSticker, mx, my)) {
    const idx = stickers.indexOf(selectedSticker);
    if (idx >= 0) stickers.splice(idx, 1);
    selectedSticker = null;
    drawCanvas();
    e.preventDefault();
    return;
  }

  // check if clicking resize handle on selected sticker
  if (selectedSticker) {
    const corner = hitCorner(selectedSticker, mx, my);
    if (corner >= 0) {
      isResizing = true;
      resizeCorner = corner;
      resizeStartDist = Math.sqrt(
        Math.pow(mx - selectedSticker.x - selectedSticker.width / 2, 2) +
        Math.pow(my - selectedSticker.y - selectedSticker.height / 2, 2)
      );
      resizeStartW = selectedSticker.width;
      resizeStartH = selectedSticker.height;
      e.preventDefault();
      return;
    }
  }

  // check if clicking a sticker (top to bottom = last to first)
  for (let i = stickers.length - 1; i >= 0; i--) {
    const s = stickers[i];
    if (hitTest(s, mx, my)) {
      selectedSticker = s;
      s.dragging = true;
      dragOffset.x = mx - s.x;
      dragOffset.y = my - s.y;
      // move to top
      stickers.splice(i, 1);
      stickers.push(s);
      drawCanvas();
      e.preventDefault();
      return;
    }
  }

  // clicked empty space — deselect
  selectedSticker = null;
  drawCanvas();
}

function pointerMove(e) {
  if (isResizing && selectedSticker) {
    const { x: mx, y: my } = getPointerPos(e);
    const dist = Math.sqrt(
      Math.pow(mx - selectedSticker.x - selectedSticker.width / 2, 2) +
      Math.pow(my - selectedSticker.y - selectedSticker.height / 2, 2)
    );
    const scaleFactor = dist / resizeStartDist;
    const newW = Math.max(30, resizeStartW * scaleFactor);
    const newH = Math.max(30, resizeStartH * scaleFactor);

    // keep center position
    const cx = selectedSticker.x + selectedSticker.width / 2;
    const cy = selectedSticker.y + selectedSticker.height / 2;
    selectedSticker.width = newW;
    selectedSticker.height = newH;
    selectedSticker.x = cx - newW / 2;
    selectedSticker.y = cy - newH / 2;

    drawCanvas();
    e.preventDefault();
    return;
  }

  if (!selectedSticker?.dragging) return;
  const { x: mx, y: my } = getPointerPos(e);
  selectedSticker.x = mx - dragOffset.x;
  selectedSticker.y = my - dragOffset.y;
  drawCanvas();
  e.preventDefault();
}

function pointerUp() {
  if (selectedSticker) selectedSticker.dragging = false;
  isResizing = false;
  resizeCorner = null;
}

// mouse events
canvas.addEventListener('mousedown', pointerDown);
canvas.addEventListener('mousemove', pointerMove);
canvas.addEventListener('mouseup', pointerUp);
canvas.addEventListener('mouseleave', pointerUp);

// touch events
canvas.addEventListener('touchstart', pointerDown, { passive: false });
canvas.addEventListener('touchmove', pointerMove, { passive: false });
canvas.addEventListener('touchend', pointerUp);
canvas.addEventListener('touchcancel', pointerUp);

// === PINCH TO RESIZE (multi-touch) ===
let lastPinchDist = 0;
let pinchSticker = null;
let pinchStartW = 0, pinchStartH = 0;

canvas.addEventListener('touchstart', (e) => {
  if (e.touches.length === 2 && selectedSticker) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    lastPinchDist = Math.sqrt(dx * dx + dy * dy);
    pinchSticker = selectedSticker;
    pinchStartW = selectedSticker.width;
    pinchStartH = selectedSticker.height;
    e.preventDefault();
  }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (e.touches.length === 2 && pinchSticker) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const scale = dist / lastPinchDist;
    const newW = Math.max(30, pinchStartW * scale);
    const newH = Math.max(30, pinchStartH * scale);

    const cx = pinchSticker.x + pinchSticker.width / 2;
    const cy = pinchSticker.y + pinchSticker.height / 2;
    pinchSticker.width = newW;
    pinchSticker.height = newH;
    pinchSticker.x = cx - newW / 2;
    pinchSticker.y = cy - newH / 2;

    drawCanvas();
    e.preventDefault();
  }
}, { passive: false });

canvas.addEventListener('touchend', () => {
  pinchSticker = null;
  lastPinchDist = 0;
});

// download — clear selection before download
downloadBtn.addEventListener('click', () => {
  selectedSticker = null;
  drawCanvas();
  setTimeout(() => {
    canvas.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'valentine-photobooth.png';
      a.click();
    }, 'image/png');
  }, 50);
});

// home
homeBtn.addEventListener('click', () => window.location.href = 'index.html');