// constants
const WIDTH = 1176, HEIGHT = 1470, HALF = HEIGHT / 2;

// selected frame
let selectedFrame = 'Assets/fish-photobooth/camerapage/Frame/frame1.png';

// dom elements
const elements = {
  video: document.getElementById('liveVideo'),
  canvas: document.getElementById('finalCanvas'),
  ctx: document.getElementById('finalCanvas').getContext('2d'),
  takePhotoBtn: document.getElementById('takePhoto'),
  readyBtn: document.getElementById('readyButton'),
  countdownEl: document.querySelector('.countdown-timer'),
  frameOverlay: document.getElementById('frameOverlay')
};

elements.countdownEl.style.display = 'none';

let photoStage = 0; // 0=top, 1=bottom, 2=done
let capturedPhotos = []; // store raw captured images
let photoAdjustments = [
  { x: 0, y: 0, scale: 1 },
  { x: 0, y: 0, scale: 1 }
];

// === ADJUST MODE STATE ===
let adjustMode = false;
let adjustingIndex = -1;
let isDragging = false;
let dragStartX = 0, dragStartY = 0;
let adjustStartX = 0, adjustStartY = 0;

// frame selection
document.querySelectorAll('.frame-option').forEach(option => {
  option.addEventListener('click', () => {
    if (photoStage >= 2) return;
    document.querySelectorAll('.frame-option').forEach(o => o.classList.remove('selected'));
    option.classList.add('selected');
    selectedFrame = option.getAttribute('data-frame');
    if (elements.frameOverlay) {
      elements.frameOverlay.src = selectedFrame;
    }
  });
});

// move video to correct half
function moveVideoToHalf(i) {
  const video = elements.video;
  video.style.display = 'block';
  video.style.position = 'absolute';
  video.style.left = '0';
  video.style.width = '100%';
  video.style.height = '50%';
  video.style.objectFit = 'cover';
  video.style.transform = 'scaleX(-1)';
  video.style.zIndex = '2';

  if (i === 0) {
    video.style.top = '0';
  } else {
    video.style.top = '50%';
  }
}

// countdown
function startCountdown(callback) {
  let count = 3;
  const countdownEl = elements.countdownEl;
  countdownEl.textContent = count;
  countdownEl.style.display = 'flex';

  const intervalId = setInterval(() => {
    count--;
    if (count > 0) {
      countdownEl.textContent = count;
    } else {
      clearInterval(intervalId);
      countdownEl.style.display = 'none';
      callback();
    }
  }, 1000);
}

// draw a single photo onto canvas with adjustments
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
  let baseW, baseH;

  // Use "cover" logic: fill the slot completely, crop the excess
  if (imgAspect > targetAspect) {
    // Image is wider than slot — match height, let width overflow
    baseH = HALF;
    baseW = HALF * imgAspect;
  } else {
    // Image is taller than slot — match width, let height overflow
    baseW = WIDTH;
    baseH = WIDTH / imgAspect;
  }

  // Apply user scale on top of the base "cover" size
  const drawW = baseW * adj.scale;
  const drawH = baseH * adj.scale;

  const drawX = (WIDTH - drawW) / 2 + adj.x;
  const drawY = yOffset + (HALF - drawH) / 2 + adj.y;

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

// redraw everything
function redrawAll() {
  const { ctx } = elements;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  capturedPhotos.forEach((img, i) => {
    if (img) drawPhotoToCanvas(img, i);
  });

  // draw frame on top
  if (photoStage >= 2) {
    const frame = new Image();
    frame.src = selectedFrame;
    if (frame.complete) {
      ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    }
  }
}

// capture photo from video
function capturePhoto() {
  const { video, ctx, takePhotoBtn } = elements;
  const vW = video.videoWidth;
  const vH = video.videoHeight;

  if (vW === 0 || vH === 0) {
    alert('Camera not ready yet. Please wait and try again.');
    takePhotoBtn.disabled = false;
    return;
  }

  // capture to temporary canvas (mirrored)
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = vW;
  tempCanvas.height = vH;
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.translate(vW, 0);
  tempCtx.scale(-1, 1);
  tempCtx.drawImage(video, 0, 0, vW, vH);

  // create image from temp canvas
  const img = new Image();
  img.onload = () => {
    capturedPhotos[photoStage] = img;
    photoAdjustments[photoStage] = { x: 0, y: 0, scale: 1 };
    drawPhotoToCanvas(img, photoStage);

    photoStage++;

    if (photoStage === 1) {
      moveVideoToHalf(1);
      takePhotoBtn.disabled = false;
      showAdjustControls(0);
    } else if (photoStage === 2) {
      video.style.display = 'none';
      const stream = video.srcObject;
      if (stream) stream.getTracks().forEach(t => t.stop());
      finalize();
    }
  };
  img.src = tempCanvas.toDataURL('image/png');
}

// finalize — draw frame on top, show adjust UI
function finalize() {
  const { ctx, takePhotoBtn, readyBtn } = elements;

  // hide frame selection
  const fs = document.querySelector('.frame-selection');
  if (fs) fs.style.display = 'none';

  takePhotoBtn.style.display = 'none';

  // draw frame
  const frame = new Image();
  frame.crossOrigin = 'anonymous';
  frame.onload = () => {
    ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    showAdjustControls(1);
    readyBtn.style.display = 'inline-block';
    readyBtn.disabled = false;
  };
  frame.onerror = () => {
    console.error('Failed to load frame:', selectedFrame);
    showAdjustControls(1);
    readyBtn.style.display = 'inline-block';
    readyBtn.disabled = false;
  };
  frame.src = selectedFrame;
}

// === ADJUST CONTROLS ===
function showAdjustControls(index) {
  let controlsDiv = document.getElementById('adjustControls');
  if (!controlsDiv) {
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

    // events
    controlsDiv.querySelectorAll('.adjust-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        controlsDiv.querySelectorAll('.adjust-select-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        adjustingIndex = parseInt(btn.getAttribute('data-index'));
        const slider = document.getElementById('zoomSlider');
        slider.value = photoAdjustments[adjustingIndex].scale;
        document.getElementById('zoomValue').textContent = photoAdjustments[adjustingIndex].scale.toFixed(1) + 'x';
      });
    });

    document.getElementById('zoomSlider').addEventListener('input', (e) => {
      if (adjustingIndex < 0 || !capturedPhotos[adjustingIndex]) return;
      photoAdjustments[adjustingIndex].scale = parseFloat(e.target.value);
      document.getElementById('zoomValue').textContent = parseFloat(e.target.value).toFixed(1) + 'x';
      redrawAll();
      // redraw frame
      const frame = new Image();
      frame.src = selectedFrame;
      frame.onload = () => elements.ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    });

    document.getElementById('resetAdjust').addEventListener('click', () => {
      if (adjustingIndex < 0) return;
      photoAdjustments[adjustingIndex] = { x: 0, y: 0, scale: 1 };
      document.getElementById('zoomSlider').value = 1;
      document.getElementById('zoomValue').textContent = '1.0x';
      redrawAll();
      const frame = new Image();
      frame.src = selectedFrame;
      frame.onload = () => elements.ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    });

    // canvas drag for adjusting photos
    setupCanvasDrag();
  }

  adjustingIndex = index;
  // highlight the correct button
  controlsDiv.querySelectorAll('.adjust-select-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.getAttribute('data-index')) === index);
    // disable button if photo not captured yet
    b.disabled = !capturedPhotos[parseInt(b.getAttribute('data-index'))];
  });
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
    if (adjustingIndex < 0 || !capturedPhotos[adjustingIndex]) return;
    const pos = getPos(e);
    isDragging = true;
    dragStartX = pos.x;
    dragStartY = pos.y;
    adjustStartX = photoAdjustments[adjustingIndex].x;
    adjustStartY = photoAdjustments[adjustingIndex].y;
    e.preventDefault();
  }

  function onMove(e) {
    if (!isDragging || adjustingIndex < 0) return;
    const pos = getPos(e);
    photoAdjustments[adjustingIndex].x = adjustStartX + (pos.x - dragStartX);
    photoAdjustments[adjustingIndex].y = adjustStartY + (pos.y - dragStartY);
    redrawAll();
    const frame = new Image();
    frame.src = selectedFrame;
    if (frame.complete) elements.ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    else frame.onload = () => elements.ctx.drawImage(frame, 0, 0, WIDTH, HEIGHT);
    e.preventDefault();
  }

  function onUp() {
    isDragging = false;
  }

  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseup', onUp);
  canvas.addEventListener('mouseleave', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  canvas.addEventListener('touchend', onUp);
  canvas.addEventListener('touchcancel', onUp);
}

// setup camera
function setupCamera() {
  navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: 'user'
    },
    audio: false
  })
  .then(stream => {
    const video = elements.video;
    video.srcObject = stream;
    video.onloadedmetadata = () => {
      video.play().then(() => {
        moveVideoToHalf(0);
        console.log('Camera ready:', video.videoWidth, 'x', video.videoHeight);
      }).catch(err => console.error('Video play failed:', err));
    };
  })
  .catch(err => {
    alert('Camera access failed: ' + err.message + '\n\nPlease allow camera access and reload.');
    console.error('Camera error:', err);
  });
}

// setup events
function setupEventListeners() {
  elements.takePhotoBtn.addEventListener('click', () => {
    if (photoStage > 1) return;
    elements.takePhotoBtn.disabled = true;

    const fs = document.querySelector('.frame-selection');
    if (fs && photoStage === 0) fs.style.pointerEvents = 'none';

    startCountdown(capturePhoto);
  });

  elements.readyBtn.addEventListener('click', () => {
    // final redraw without adjust UI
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
}

setupCamera();
setupEventListeners();