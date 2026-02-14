// ===== VALENTINE THEME — home.js =====

// constants (keeping original assets for animation)
const BUBBLE_FRAMES = [
  'Assets/fish-photobooth/homepage/animated-bubbles-home/bubble-1.png',
  'Assets/fish-photobooth/homepage/animated-bubbles-home/bubble-2.png',
  'Assets/fish-photobooth/homepage/animated-bubbles-home/bubble-3.png',
];

const PHOTOBOOTH_FRAMES = ['Assets/fish-photobooth/homepage/animated-photobooth-mock/1.jpg'];

const PHOTOBOOTH_FRAME_INTERVAL = 200;

// dom references
const selectButton = document.getElementById('select-button');
const heartsMockEl = document.querySelector('.hearts-mock');
const photoboothEl = document.querySelector('.photobooth-mock');
const cameraBtn = document.getElementById('menu-camera-button');
const uploadBtn = document.getElementById('menu-upload-button');


// ===== FLOATING HEARTS BACKGROUND =====
const HEART_EMOJIS = ['💕', '❤️', '💗', '💖', '💘', '💝', '♥', '🩷', '🤍', '🩵'];

function createFloatingHearts() {
  const container = document.querySelector('.floating-hearts');
  if (!container) return;

  for (let i = 0; i < 20; i++) {
    const heart = document.createElement('span');
    heart.className = 'floating-heart';
    heart.textContent = HEART_EMOJIS[Math.floor(Math.random() * HEART_EMOJIS.length)];
    heart.style.left = Math.random() * 100 + '%';
    heart.style.fontSize = (12 + Math.random() * 24) + 'px';
    heart.style.animationDuration = (8 + Math.random() * 15) + 's';
    heart.style.animationDelay = (Math.random() * 10) + 's';
    heart.style.opacity = 0.3 + Math.random() * 0.5;
    container.appendChild(heart);
  }
}

createFloatingHearts();


// ===== HEARTS MOCK ANIMATION =====
let heartsMockAnimating = false;
let currentHeartFrame = 0;
let heartAnimationFrameId = null;

function animateHeartsMock() {
  if (!heartsMockEl || BUBBLE_FRAMES.length === 0) return;
  if (heartsMockAnimating) return;
  heartsMockAnimating = true;

  function frame() {
    heartsMockEl.style.backgroundImage = `url('${BUBBLE_FRAMES[currentHeartFrame]}')`;
    currentHeartFrame = (currentHeartFrame + 1) % BUBBLE_FRAMES.length;
    heartAnimationFrameId = setTimeout(() => requestAnimationFrame(frame), PHOTOBOOTH_FRAME_INTERVAL);
  }
  frame();
}

// if elements exist, start animation
if (heartsMockEl) animateHeartsMock();

// photobooth mock
if (photoboothEl && PHOTOBOOTH_FRAMES.length > 0) {
  photoboothEl.style.backgroundImage = `url('${PHOTOBOOTH_FRAMES[0]}')`;
  photoboothEl.style.backgroundSize = 'cover';
  photoboothEl.style.backgroundPosition = 'center';
}


// ===== NAVIGATION =====
if (selectButton) {
  selectButton.addEventListener('click', () => {
    window.location.href = 'menu.html';
  });
}

if (cameraBtn) {
  cameraBtn.addEventListener('click', () => {
    window.location.href = 'camera.html';
  });
}

if (uploadBtn) {
  uploadBtn.addEventListener('click', () => {
    window.location.href = 'upload.html';
  });
}


// ===== PHOTO CAROUSEL =====
(function initCarousel() {
  const track = document.getElementById('carouselTrack');
  const prevBtn = document.getElementById('carouselPrev');
  const nextBtn = document.getElementById('carouselNext');
  const dotsContainer = document.getElementById('carouselDots');

  if (!track || !prevBtn || !nextBtn) return;

  const slides = track.querySelectorAll('.carousel-slide');
  if (slides.length === 0) return;

  let currentIndex = 0;
  let slidesPerView = getSlidesPerView();
  let autoPlayInterval = null;

  function getSlidesPerView() {
    if (window.innerWidth <= 768) return 1;
    if (window.innerWidth <= 1024) return 2;
    return 3;
  }

  function getMaxIndex() {
    return Math.max(0, slides.length - slidesPerView);
  }

  function updateCarousel() {
    const slideWidth = track.parentElement.offsetWidth / slidesPerView;
    const gap = 15;
    const offset = currentIndex * (slideWidth + gap);
    track.style.transform = `translateX(-${offset}px)`;
    updateDots();
  }

  function createDots() {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = '';
    const maxIdx = getMaxIndex();
    for (let i = 0; i <= maxIdx; i++) {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.addEventListener('click', () => {
        currentIndex = i;
        updateCarousel();
      });
      dotsContainer.appendChild(dot);
    }
  }

  function updateDots() {
    if (!dotsContainer) return;
    const dots = dotsContainer.querySelectorAll('.carousel-dot');
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === currentIndex);
    });
  }

  prevBtn.addEventListener('click', () => {
    currentIndex = Math.max(0, currentIndex - 1);
    updateCarousel();
    resetAutoPlay();
  });

  nextBtn.addEventListener('click', () => {
    currentIndex = Math.min(getMaxIndex(), currentIndex + 1);
    updateCarousel();
    resetAutoPlay();
  });

  // auto play
  function startAutoPlay() {
    autoPlayInterval = setInterval(() => {
      currentIndex++;
      if (currentIndex > getMaxIndex()) currentIndex = 0;
      updateCarousel();
    }, 4000);
  }

  function resetAutoPlay() {
    clearInterval(autoPlayInterval);
    startAutoPlay();
  }

  // touch swipe for mobile
  let touchStartX = 0;
  let touchEndX = 0;

  track.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        currentIndex = Math.min(getMaxIndex(), currentIndex + 1);
      } else {
        currentIndex = Math.max(0, currentIndex - 1);
      }
      updateCarousel();
      resetAutoPlay();
    }
  }, { passive: true });

  // resize handler
  window.addEventListener('resize', () => {
    slidesPerView = getSlidesPerView();
    if (currentIndex > getMaxIndex()) currentIndex = getMaxIndex();
    createDots();
    updateCarousel();
  });

  // init
  createDots();
  updateCarousel();
  startAutoPlay();
})();