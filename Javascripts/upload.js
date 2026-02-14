// clear local storage
window.addEventListener('DOMContentLoaded', () => localStorage.removeItem('photoStrip'));

// constants
const WIDTH = 1176, HEIGHT = 1470, HALF = HEIGHT / 2;

// selected frame
let selectedFrame = 'Assets/fish-photobooth/camerapage/Frame/frame1.png';

// dom elements
const elements = {
  canvas: document.getElementById('finalCanvas'),
  ctx: document.getElementById('finalCanvas').getContext('2d'),
  uploadInput: document.getElementById('uploadPhotoInput'),
  uploadBtn: document.getElementById('uploadPhoto'),
  readyBtn: document.getElementById('readyButton'),
  frameOverlay: document.getElementById('frameOverlay')
};

let photoStage = 0; // 0=top, 1=bottom, 2=done
let uploadedPhotos = [null, null];
let photoAdjustments = [
  { x: 0, y: 0, scale: 1 },
  { x: 0, y: 0, scale: 1 }
];

// adjust state
let adjustingIndex = 0;
let isDragging = false;
let dragStartX = 0, dragStartY = 0;
let adjustStartX = 0, adjustStartY = 0;

// frame selection
document.querySelectorAll('.frame-option').forEach(option => {
  option.addEventListener('click', () => {
    document.querySelectorAll('.frame-option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');
    selectedFrame = option.getAttribute('data-frame');
    if (elements.frameOverlay) {
      elements.frameOverlay.src = selectedFrame;
    }
    if (photoStage >= 2) {
      redrawAll();
      drawFrame();
    }
  });
});

// draw photo to canvas with adjustments
function drawPhotoToCanvas(img, slotIndex) {
  const { ctx } = elements;
  const yOffset = slotIndex === 0 ? 0 : HALF;
  const adj = photoAdjustments[slotIndex];

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, yOffset, WIDTH, HALF);
  ctx.clip();

  const targetAspect = WIDTH / HALF;
  const imgAspect = img.width / img.height;
  let drawW, drawH;

  if (imgAspect > targetAspect) {
    drawH = HALF * adj.scale;
    drawW = drawH * imgAspect;
  } else {
    drawW = WIDTH * adj.scale;
    drawH = drawW / imgAspect;
  }

  const drawX = (WIDTH - drawW) / 2 + adj.x;
  const drawY = yOffset + (HALF - drawH) / 2 + adj.y;

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

// redraw everything
function redrawAll() {
  const { ctx } = elements;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  uploadedPhotos.forEach((img, i) => {
    if (img) drawPhotoToCanvas(img, i);
  });
}

// draw frame overlay
function drawFrame() {
  const frame = new Image();
  frame.crossOrigin = 'anonymous';
  frame.src = selectedFrame;
  if (frame.complete) {
    elements.ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
  } else {
    frame.onload = () => elements.ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
  }
}

// draw photo
const drawPhoto = img => {
  uploadedPhotos[photoStage] = img;
  photoAdjustments[photoStage] = { x: 0, y: 0, scale: 1 };
  drawPhotoToCanvas(img, photoStage);

  photoStage++;

  if (photoStage === 1) {
    updateUploadLabel('Upload Photo 2 (Bottom)');
  }

  if (photoStage === 2) {
    finalizePhotoStrip();
  }
};

function updateUploadLabel(text) {
  elements.uploadBtn.textContent = '💖 ' + text;
}

// finalize photo strip
const finalizePhotoStrip = () => {
  const { ctx, readyBtn, uploadBtn } = elements;
  const frame = new Image();
  frame.crossOrigin = 'anonymous';
  frame.onload = () => {
    ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    uploadBtn.style.display = 'none';
    readyBtn.style.display = 'inline-block';
    readyBtn.disabled = false;

    const fs = document.querySelector('.frame-selection');
    if (fs) fs.style.display = 'none';

    showAdjustControls();
  };
  frame.onerror = () => {
    uploadBtn.style.display = 'none';
    readyBtn.style.display = 'inline-block';
    readyBtn.disabled = false;
    showAdjustControls();
  };
  frame.src = selectedFrame;
};

// === ADJUST CONTROLS ===
function showAdjustControls() {
  let controlsDiv = document.getElementById('adjustControls');
  if (controlsDiv) controlsDiv.remove();

  controlsDiv = document.createElement('div');
  controlsDiv.id = 'adjustControls';
  controlsDiv.innerHTML = `
    <div class="adjust-panel">
      <h3>📐 Adjust Photos</h3>
      <p>Drag photo to reposition • Use slider to zoom</p>
      <div class="adjust-btns">
        <button type="button" class="adjust-select-btn active" data-index="0">Photo 1 (Top)</button>
        <button type="button" class="adjust-select-btn" data-index="1">Photo 2 (Bottom)</button>
      </div>
      <div class="zoom-control">
        <span>🔍</span>
        <input type="range" id="zoomSlider" min="0.5" max="3" step="0.05" value="1" />
        <span id="zoomValue">1.0x</span>
      </div>
      <button type="button" id="resetAdjust">🔄 Reset Position</button>
    </div>
  `;
  const controls = document.querySelector('.controls');
  controls.parentNode.insertBefore(controlsDiv, controls.nextSibling);

  adjustingIndex = 0;

  controlsDiv.querySelectorAll('.adjust-select-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      controlsDiv.querySelectorAll('.adjust-select-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      adjustingIndex = parseInt(btn.getAttribute('data-index'));
      document.getElementById('zoomSlider').value = photoAdjustments[adjustingIndex].scale;
      document.getElementById('zoomValue').textContent = photoAdjustments[adjustingIndex].scale.toFixed(1) + 'x';
    });
  });

  document.getElementById('zoomSlider').addEventListener('input', (e) => {
    if (!uploadedPhotos[adjustingIndex]) return;
    photoAdjustments[adjustingIndex].scale = parseFloat(e.target.value);
    document.getElementById('zoomValue').textContent = parseFloat(e.target.value).toFixed(1) + 'x';
    redrawAll();
    drawFrame();
  });

  document.getElementById('resetAdjust').addEventListener('click', () => {
    photoAdjustments[adjustingIndex] = { x: 0, y: 0, scale: 1 };
    document.getElementById('zoomSlider').value = 1;
    document.getElementById('zoomValue').textContent = '1.0x';
    redrawAll();
    drawFrame();
  });

  setupCanvasDrag();
}

function setupCanvasDrag() {
  const canvas = elements.canvas;

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - rect.left) * scaleX, y: (cy - rect.top) * scaleY };
  }

  function onDown(e) {
    if (!uploadedPhotos[adjustingIndex]) return;
    const pos = getPos(e);
    isDragging = true;
    dragStartX = pos.x;
    dragStartY = pos.y;
    adjustStartX = photoAdjustments[adjustingIndex].x;
    adjustStartY = photoAdjustments[adjustingIndex].y;
    e.preventDefault();
  }

  function onMove(e) {
    if (!isDragging) return;
    const pos = getPos(e);
    photoAdjustments[adjustingIndex].x = adjustStartX + (pos.x - dragStartX);
    photoAdjustments[adjustingIndex].y = adjustStartY + (pos.y - dragStartY);
    redrawAll();
    drawFrame();
    e.preventDefault();
  }

  function onUp() { isDragging = false; }

  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseup', onUp);
  canvas.addEventListener('mouseleave', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  canvas.addEventListener('touchend', onUp);
  canvas.addEventListener('touchcancel', onUp);
}

// ready button
elements.readyBtn.addEventListener('click', () => {
  redrawAll();
  const frame = new Image();
  frame.src = selectedFrame;
  frame.onload = () => {
    elements.ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    localStorage.setItem('photoStrip', elements.canvas.toDataURL('image/png'));
    window.location.href = 'final.html';
  };
  frame.onerror = () => {
    localStorage.setItem('photoStrip', elements.canvas.toDataURL('image/png'));
    window.location.href = 'final.html';
  };
});

// upload button
elements.uploadBtn.addEventListener('click', () => elements.uploadInput.click());

// handle upload
elements.uploadInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => drawPhoto(img);
  img.src = URL.createObjectURL(file);
  elements.uploadInput.value = '';
});