// ============================================================
// 1. POLNJENJE PODATKOV IZ CONFIG.JS
// ============================================================
function populateConfig() {
    if (typeof SITE_CONFIG === 'undefined') {
        console.warn('config.js ni naložen ali SITE_CONFIG manjka.');
        return;
    }
    document.querySelectorAll('[data-config]').forEach(el => {
        const key = el.getAttribute('data-config');
        if (SITE_CONFIG[key] !== undefined) {
            el.textContent = SITE_CONFIG[key];
        }
    });
    document.querySelectorAll('[data-config-href]').forEach(el => {
        const key = el.getAttribute('data-config-href');
        if (SITE_CONFIG[key] !== undefined) {
            el.setAttribute('href', SITE_CONFIG[key]);
        }
    });
}

// ============================================================
// 2. HAMBURGER MENI
// ============================================================
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
menuToggle?.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', open);
});
mainNav?.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => {
        mainNav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
    })
);

// ============================================================
// 3. SENCA GLAVE OB SCROLLU
// ============================================================
const header = document.getElementById('header');
if (header) {
    window.addEventListener('scroll', () => {
        header.classList.toggle('scrolled', window.scrollY > 10);
    });
}

// ============================================================
// 4. LETNICA V NOGI
// ============================================================
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ============================================================
// 5. SLIDER GALERIJE (samo na podstraneh modelov)
// ============================================================
function initGallerySlider() {
    const slider = document.getElementById('gallerySlider');
    if (!slider) return;

    const track = document.getElementById('sliderTrack');
    const total = track.children.length;
    const prevBtn = slider.querySelector('.slider-prev');
    const nextBtn = slider.querySelector('.slider-next');
    const currentEl = document.getElementById('sliderCurrent');
    const totalEl = document.getElementById('sliderTotal');
    const dotsContainer = document.getElementById('sliderDots');

    let current = 0;
    totalEl.textContent = total;
    slider.querySelectorAll('.slider-slide').forEach(slide => {
        const layout = slide.dataset.floorplan || 'še ni določen';
        slide.querySelector('.slider-slide__layout').textContent = `Tloris: ${layout}`;
    });

    for (let i = 0; i < total; i++) {
        const dot = document.createElement('button');
        dot.setAttribute('aria-label', `Slika ${i + 1}`);
        if (i === 0) dot.classList.add('active');
        dot.addEventListener('click', () => goTo(i));
        dotsContainer.appendChild(dot);
    }

    function goTo(index) {
        current = Math.max(0, Math.min(index, total - 1));
        track.style.transform = `translateX(-${current * 100}%)`;
        currentEl.textContent = current + 1;
        prevBtn.disabled = current === 0;
        nextBtn.disabled = current === total - 1;
        dotsContainer.querySelectorAll('button').forEach((d, i) => {
            d.classList.toggle('active', i === current);
        });
    }

    prevBtn.addEventListener('click', () => goTo(current - 1));
    nextBtn.addEventListener('click', () => goTo(current + 1));

    document.addEventListener('keydown', (e) => {
        if (!slider.matches(':hover') && !slider.contains(document.activeElement)) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); }
    });

    let startX = 0;
    const viewport = slider.querySelector('.slider-viewport');
    viewport.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
    }, { passive: true });
    viewport.addEventListener('touchend', (e) => {
        const diff = startX - e.changedTouches[0].clientX;
        if (Math.abs(diff) > 50) {
            goTo(current + (diff > 0 ? 1 : -1));
        }
    });

    goTo(0);
}

function initFloorplanViewer() {
    const links = document.querySelectorAll('.floorplan-card__image');
    if (!links.length) return;

    const dialog = document.createElement('dialog');
    dialog.className = 'image-viewer';
    dialog.setAttribute('aria-label', 'Povečan prikaz tlorisa');

    const toolbar = document.createElement('div');
    toolbar.className = 'image-viewer__toolbar';

    const zoomOutButton = document.createElement('button');
    zoomOutButton.className = 'image-viewer__button';
    zoomOutButton.type = 'button';
    zoomOutButton.textContent = '−';
    zoomOutButton.setAttribute('aria-label', 'Pomanjšaj tloris');

    const zoomLevel = document.createElement('button');
    zoomLevel.className = 'image-viewer__button image-viewer__zoom';
    zoomLevel.type = 'button';
    zoomLevel.setAttribute('aria-label', 'Ponastavi povečavo');

    const zoomInButton = document.createElement('button');
    zoomInButton.className = 'image-viewer__button';
    zoomInButton.type = 'button';
    zoomInButton.textContent = '+';
    zoomInButton.setAttribute('aria-label', 'Povečaj tloris');

    const closeButton = document.createElement('button');
    closeButton.className = 'image-viewer__button image-viewer__close';
    closeButton.type = 'button';
    closeButton.textContent = 'Zapri';
    closeButton.autofocus = true;

    toolbar.append(zoomOutButton, zoomLevel, zoomInButton, closeButton);

    const stage = document.createElement('div');
    stage.className = 'image-viewer__stage';

    const image = document.createElement('img');
    image.className = 'image-viewer__image';
    stage.append(image);

    const caption = document.createElement('p');
    caption.className = 'image-viewer__caption';

    dialog.append(toolbar, stage, caption);
    document.body.append(dialog);

    const ZOOM_STEP = 0.1;
    let zoom = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialPanX = 0;
    let initialPanY = 0;

    function clampPan() {
        const imgWidth = image.naturalWidth * zoom;
        const imgHeight = image.naturalHeight * zoom;
        const maxPanX = Math.max(0, imgWidth - stage.clientWidth);
        const maxPanY = Math.max(0, imgHeight - stage.clientHeight);
        panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
        panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
        image.style.setProperty('--image-x', `${panX}px`);
        image.style.setProperty('--image-y', `${panY}px`);
    }

    function setZoom(value) {
        zoom = Math.round(Math.min(3, Math.max(1, value)) * 1000) / 1000;
        image.style.setProperty('--image-scale', zoom);
        zoomLevel.textContent = `${Math.round(zoom * 100)}%`;
        zoomOutButton.disabled = zoom <= 1;
        zoomInButton.disabled = zoom >= 3;
        if (zoom <= 1) {
            panX = 0;
            panY = 0;
            image.style.setProperty('--image-x', '0');
            image.style.setProperty('--image-y', '0');
        } else {
            clampPan();
        }
    }

    function startDrag(e) {
        if (zoom === 1) return;
        isDragging = true;
        image.style.transition = 'none';
        e.preventDefault();     /* prevent link-following when dragging starts */
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        startX = clientX;
        startY = clientY;
        initialPanX = panX;
        initialPanY = panY;
    }

    function drag(e) {
        if (!isDragging) return;
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        panX = initialPanX + (clientX - startX);
        panY = initialPanY + (clientY - startY);
        clampPan();
    }

    function endDrag() {
        isDragging = false;
        image.style.transition = 'transform 0.15s ease';
    }

    zoomOutButton.addEventListener('click', () => setZoom(zoom - ZOOM_STEP));
    zoomInButton.addEventListener('click', () => setZoom(zoom + ZOOM_STEP));
    zoomLevel.addEventListener('click', () => setZoom(1));
    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            dialog.close();
        }
    });
    dialog.addEventListener('close', () => setZoom(1));

    image.addEventListener('mousedown', startDrag);
    image.addEventListener('mousemove', drag);
    image.addEventListener('mouseup', endDrag);
    image.addEventListener('mouseleave', endDrag);
    image.addEventListener('touchstart', startDrag, { passive: false });
    image.addEventListener('touchmove', drag, { passive: false });
    image.addEventListener('touchend', endDrag);
    stage.addEventListener('wheel', event => {
        if (!dialog.open) return;
        event.preventDefault();
        const delta = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaY;
        if (delta === 0) return;
        const zoomDelta = Math.abs(delta) >= 50 ? Math.sign(-delta) * ZOOM_STEP : -delta * 0.001;
        setZoom(zoom + zoomDelta);
    }, { passive: false });

    links.forEach(link => {
        link.addEventListener('click', event => {
            event.preventDefault();
            const thumbnail = link.querySelector('img');
            if (!thumbnail) return;

            const title = link.closest('.floorplan-card').querySelector('.floorplan-card__name').textContent.trim();
            const anchor = link.querySelector('a');
            image.src = anchor ? anchor.href : link.href;
            image.alt = thumbnail.alt;
            caption.textContent = `Tloris ${title}`;
            stage.scrollTop = 0;
            stage.scrollLeft = 0;
            setZoom(1);
            dialog.showModal();
        });
    });
}

// ============================================================
// 6. INICIALIZACIJA
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    populateConfig();
    initFloorplanViewer();
});

window.addEventListener('load', initGallerySlider);