// AJAX Formspree submission without page reload
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const data = new FormData(contactForm);
    const response = await fetch(contactForm.action, {
      method: contactForm.method,
      body: data,
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (response.ok) {
      alert("Thank you! Your message has been sent successfully.");
      contactForm.reset();
    } else {
      alert("Oops! There was a problem submitting your form. Please verify your Formspree ID.");
    }
  });
}

// Show image number `index` in a carousel (project card or detail-page gallery)
function setImage(container, index) {
  const images = JSON.parse(container.getAttribute('data-images') || '[]');
  const captions = JSON.parse(container.getAttribute('data-captions') || '[]');
  if (images.length <= 1) return;

  const currentIndex = (index + images.length) % images.length;
  container.setAttribute('data-current-index', currentIndex);

  const imgElem = container.querySelector('img');
  imgElem.style.opacity = '0';
  setTimeout(() => {
    imgElem.src = images[currentIndex];
    if (captions[currentIndex]) {
      imgElem.alt = captions[currentIndex];
    }
    imgElem.style.opacity = '1';
  }, 150);

  const indicator = container.querySelector('.media-indicator');
  if (indicator) {
    indicator.textContent = `${currentIndex + 1}/${images.length}`;
  }

  // Detail-page extras: caption under the image and the thumbnail strip
  const caption = container.querySelector('.detail-caption');
  if (caption && captions[currentIndex]) {
    caption.textContent = captions[currentIndex];
  }
  container.querySelectorAll('.thumb').forEach((thumb, i) => {
    thumb.classList.toggle('active', i === currentIndex);
  });
}

// Cycle through images using side arrow buttons
function cycleImage(event, btnElem, direction) {
  event.stopPropagation(); // Don't open the project page or lightbox when clicking arrows
  const container = btnElem.closest('[data-images]');
  const currentIndex = parseInt(container.getAttribute('data-current-index') || '0');
  setImage(container, currentIndex + direction);
}

// Jump to an image from the thumbnail strip on a project page
function showImage(thumbElem, index) {
  setImage(thumbElem.closest('[data-images]'), index);
}

// Make each project card open its detail page
document.querySelectorAll('.project-card[data-href]').forEach((card) => {
  card.addEventListener('click', (e) => {
    if (e.target.closest('.nav-arrow, a, button')) return; // arrows, video and links keep their own behaviour
    window.location.href = card.dataset.href;
  });
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target === card) {
      window.location.href = card.dataset.href;
    }
  });
});

// Lightbox modal controls
function openLightbox(imgElem) {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  
  lightbox.style.display = 'flex';
  lightboxImg.src = imgElem.src;
  lightboxCaption.textContent = imgElem.alt;
}

function closeLightbox() {
  document.getElementById('lightbox').style.display = 'none';
}

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') closeLightbox();
});
