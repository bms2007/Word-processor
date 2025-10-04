;(() => {
  const INCHES_PER_MM = 1 / 25.4;
  const DEFAULT_DPI_EXPORT = 300;
  const SAFE_MARGIN_IN = 0.125; // typical safe area
  const DEFAULT_BLEED_IN = 0.125; // typical print bleed

  // Sizes in inches
  const SIZE_MAP = {
    us: { widthIn: 3.5, heightIn: 2.0 },
    eu: { widthIn: 85 * INCHES_PER_MM, heightIn: 55 * INCHES_PER_MM },
    square: { widthIn: 2.5, heightIn: 2.5 }
  };

  function inchesToPixels(inches, dpi) {
    return Math.round(inches * dpi);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function drawMultilineText(ctx, text, x, y, maxWidth, lineHeight, textAlign = 'left') {
    ctx.textAlign = textAlign;
    const paragraphs = String(text || '').split(/\n/);
    let cursorY = y;
    for (const para of paragraphs) {
      const words = para.split(/\s+/).filter(Boolean);
      let line = '';
      for (const word of words) {
        const testLine = line ? line + ' ' + word : word;
        const { width } = ctx.measureText(testLine);
        if (width > maxWidth && line) {
          ctx.fillText(line, x, cursorY);
          cursorY += lineHeight;
          line = word;
        } else {
          line = testLine;
        }
      }
      if (line) {
        ctx.fillText(line, x, cursorY);
        cursorY += lineHeight;
      }
    }
    return cursorY;
  }

  function drawGuides(ctx, trimX, trimY, trimW, trimH, bleedPx, safeInsetPx) {
    // Trim line
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(trimX, trimY, trimW, trimH);
    // Safe area
    ctx.strokeStyle = 'rgba(6, 95, 70, 0.6)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(trimX + safeInsetPx, trimY + safeInsetPx, trimW - safeInsetPx * 2, trimH - safeInsetPx * 2);
    // Bleed boundary
    if (bleedPx > 0) {
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.6)';
      ctx.setLineDash([4, 6]);
      ctx.strokeRect(trimX - bleedPx, trimY - bleedPx, trimW + bleedPx * 2, trimH + bleedPx * 2);
    }
    ctx.restore();
  }

  function drawLogo(ctx, img, x, y, maxW, maxH, align = 'right') {
    if (!img) return { width: 0, height: 0 };
    const aspect = img.width / img.height;
    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    const drawX = align === 'right' ? x - w : x;
    ctx.drawImage(img, drawX, y, w, h);
    return { width: w, height: h };
  }

  function setFont(ctx, sizePx, weight, family) {
    ctx.font = `${weight} ${sizePx}px ${family}, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, sans-serif`;
  }

  function renderCardToCanvas(canvas, state, options) {
    const {
      dpi = 200,
      includeBleed = state.includeBleed,
      showGuides = state.showSafeArea
    } = options || {};

    const bleedIn = includeBleed ? DEFAULT_BLEED_IN : 0;
    const trimWIn = state.size.widthIn;
    const trimHIn = state.size.heightIn;
    const fullWpx = inchesToPixels(trimWIn + bleedIn * 2, dpi);
    const fullHpx = inchesToPixels(trimHIn + bleedIn * 2, dpi);
    const bleedPx = inchesToPixels(bleedIn, dpi);
    const trimX = bleedPx;
    const trimY = bleedPx;
    const trimW = inchesToPixels(trimWIn, dpi);
    const trimH = inchesToPixels(trimHIn, dpi);
    const safeInsetPx = inchesToPixels(SAFE_MARGIN_IN, dpi);

    // Resize canvas to target pixels
    if (canvas.width !== fullWpx || canvas.height !== fullHpx) {
      canvas.width = fullWpx;
      canvas.height = fullHpx;
    }

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, fullWpx, fullHpx);

    // Background
    ctx.fillStyle = state.backgroundColor;
    ctx.fillRect(0, 0, fullWpx, fullHpx);

    // Template specific artwork
    const contentLeft = trimX + safeInsetPx;
    const contentRight = trimX + trimW - safeInsetPx;
    const contentTop = trimY + safeInsetPx;
    const contentBottom = trimY + trimH - safeInsetPx;
    const contentWidth = contentRight - contentLeft;
    const contentHeight = contentBottom - contentTop;

    // Typography sizes relative to trim height
    const namePx = Math.max(16, Math.round(trimH * 0.11));
    const titlePx = Math.max(10, Math.round(trimH * 0.06));
    const bodyPx = Math.max(9, Math.round(trimH * 0.055));
    const lineHName = Math.round(namePx * 1.1);
    const lineH = Math.round(bodyPx * 1.35);

    // Shared styles
    ctx.fillStyle = state.textColor;
    ctx.strokeStyle = state.textColor;

    if (state.template === 'accent-left') {
      // Accent bar spanning full bleed-height on the left
      const barW = Math.round(trimW * 0.12);
      ctx.fillStyle = state.accentColor;
      ctx.fillRect(trimX - bleedPx, trimY - bleedPx, barW + bleedPx, trimH + bleedPx * 2);
      ctx.fillStyle = state.textColor;

      const leftMargin = contentLeft + Math.round(trimW * 0.02);
      // Logo in top-left content
      let yCursor = contentTop;
      const logoMaxW = Math.round(trimW * 0.22);
      const logoMaxH = Math.round(trimH * 0.22);
      const logoBox = drawLogo(ctx, state.logoImage, leftMargin, yCursor, logoMaxW, logoMaxH, 'left');
      if (logoBox.height) yCursor += logoBox.height + Math.round(trimH * 0.05);

      setFont(ctx, namePx, '600', state.fontFamily);
      ctx.textAlign = 'left';
      ctx.fillText(state.name || '', leftMargin, yCursor + namePx);
      yCursor += lineHName + Math.round(trimH * 0.02);

      setFont(ctx, titlePx, '400', state.fontFamily);
      ctx.fillText(state.title || '', leftMargin, yCursor + titlePx);

      // Bottom contact details
      setFont(ctx, bodyPx, '400', state.fontFamily);
      const details = [state.company, state.phone, state.email, state.website, state.address].filter(Boolean);
      const detailsX = leftMargin;
      let detailsY = contentBottom - (details.length - 1) * lineH;
      for (const d of details) {
        drawMultilineText(ctx, d, detailsX, detailsY, contentWidth - (detailsX - contentLeft), lineH, 'left');
        detailsY += lineH;
      }
    } else if (state.template === 'centered') {
      // Optional logo centered at top
      const logoMaxW = Math.round(trimW * 0.3);
      const logoMaxH = Math.round(trimH * 0.22);
      const centerX = trimX + trimW / 2;
      const logoBox = state.logoImage ? (() => {
        const aspect = state.logoImage.width / state.logoImage.height;
        let w = logoMaxW;
        let h = w / aspect;
        if (h > logoMaxH) { h = logoMaxH; w = h * aspect; }
        ctx.drawImage(state.logoImage, centerX - w / 2, contentTop, w, h);
        return { width: w, height: h };
      })() : { width: 0, height: 0 };

      let yCursor = contentTop + (logoBox.height ? logoBox.height + Math.round(trimH * 0.06) : 0);
      ctx.textAlign = 'center';
      setFont(ctx, namePx, '700', state.fontFamily);
      ctx.fillText(state.name || '', centerX, yCursor + namePx);
      yCursor += lineHName + Math.round(trimH * 0.025);
      setFont(ctx, titlePx, '400', state.fontFamily);
      ctx.fillText(state.title || '', centerX, yCursor + titlePx);
      yCursor += Math.round(trimH * 0.05);

      setFont(ctx, bodyPx, '400', state.fontFamily);
      const details = [state.company, state.phone, state.email, state.website, state.address].filter(Boolean);
      const blockWidth = Math.round(contentWidth * 0.9);
      drawMultilineText(ctx, details.join('\n'), centerX, yCursor + bodyPx, blockWidth, lineH, 'center');
    } else {
      // minimal
      // Logo in top-right
      const logoMaxW = Math.round(trimW * 0.22);
      const logoMaxH = Math.round(trimH * 0.22);
      drawLogo(ctx, state.logoImage, contentRight, contentTop, logoMaxW, logoMaxH, 'right');

      // Company small top-left
      setFont(ctx, bodyPx, '600', state.fontFamily);
      ctx.textAlign = 'left';
      ctx.fillText(state.company || '', contentLeft, contentTop + bodyPx);

      // Name and title mid-left
      let yCursor = contentTop + Math.round(trimH * 0.22);
      setFont(ctx, namePx, '700', state.fontFamily);
      ctx.fillText(state.name || '', contentLeft, yCursor + namePx);
      yCursor += lineHName;
      setFont(ctx, titlePx, '400', state.fontFamily);
      ctx.fillText(state.title || '', contentLeft, yCursor + titlePx);

      // Details bottom-right, right-aligned
      setFont(ctx, bodyPx, '400', state.fontFamily);
      const details = [state.phone, state.email, state.website, state.address].filter(Boolean);
      ctx.textAlign = 'right';
      let detailsY = contentBottom - (details.length - 1) * lineH;
      for (const d of details) {
        drawMultilineText(ctx, d, contentRight, detailsY, contentWidth, lineH, 'right');
        detailsY += lineH;
      }
    }

    if (showGuides) {
      drawGuides(ctx, trimX, trimY, trimW, trimH, bleedPx, safeInsetPx);
    }

    return { width: fullWpx, height: fullHpx };
  }

  function createImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => resolve({ img, dataURL: reader.result });
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function preferOrientation(widthIn, heightIn) {
    return widthIn >= heightIn ? 'landscape' : 'portrait';
  }

  // Persistent state helpers
  const STORAGE_KEY = 'cardgen:v1:state';
  function saveState(state) {
    try {
      const clone = { ...state };
      // Do not store heavy image element
      delete clone.logoImage;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clone));
    } catch (_) {}
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) { return null; }
  }

  const defaultState = {
    template: 'minimal',
    name: '',
    title: '',
    company: '',
    phone: '',
    email: '',
    website: '',
    address: '',
    fontFamily: 'Inter',
    primaryColor: '#1a202c',
    accentColor: '#2b6cb0',
    backgroundColor: '#ffffff',
    textColor: '#1a202c',
    size: SIZE_MAP.us,
    includeBleed: true,
    showSafeArea: true,
    logoImage: null,
    logoDataURL: null
  };

  const CardApp = {
    state: { ...defaultState },
    previewCanvas: null,

    initPreview(canvas) {
      this.previewCanvas = canvas;
      const resize = () => {
        if (!this.previewCanvas) return;
        // Fit canvas to its container width while keeping aspect ratio including bleed
        const rect = this.previewCanvas.getBoundingClientRect();
        const dpiPreview = Math.min(240, Math.max(140, Math.round((window.devicePixelRatio || 1) * 160)));
        // Re-render will set pixel size appropriately; we scale CSS to container width
        renderCardToCanvas(this.previewCanvas, this.state, { dpi: dpiPreview, includeBleed: this.state.includeBleed, showGuides: this.state.showSafeArea });
        // Style size to width 100%
        this.previewCanvas.style.width = '100%';
        const aspect = this.previewCanvas.height / this.previewCanvas.width;
        this.previewCanvas.style.height = `${Math.round(rect.width * aspect)}px`;
      };
      window.addEventListener('resize', resize);
      resize();
    },

    setState(partial) {
      this.state = { ...this.state, ...partial };
      saveState(this.state);
      if (this.previewCanvas) {
        const dpiPreview = Math.min(240, Math.max(140, Math.round((window.devicePixelRatio || 1) * 160)));
        renderCardToCanvas(this.previewCanvas, this.state, { dpi: dpiPreview, includeBleed: this.state.includeBleed, showGuides: this.state.showSafeArea });
      }
    },

    async setLogoFromFile(file) {
      if (!file) {
        this.setLogo(null, null);
        return;
      }
      const { img, dataURL } = await createImageFromFile(file);
      this.setLogo(img, dataURL);
    },

    setLogo(img, dataURL) {
      this.state.logoImage = img;
      this.state.logoDataURL = dataURL || null;
      saveState(this.state);
      this.setState({});
    },

    restoreSavedState() {
      const loaded = loadState();
      if (loaded) {
        // Merge loaded state and restore logo if available
        this.state = { ...defaultState, ...loaded };
        if (loaded.logoDataURL) {
          const img = new Image();
          img.onload = () => {
            this.state.logoImage = img;
            this.setState({});
          };
          img.src = loaded.logoDataURL;
        }
      }
    },

    exportPNG() {
      const dpi = DEFAULT_DPI_EXPORT;
      const tmp = document.createElement('canvas');
      renderCardToCanvas(tmp, this.state, { dpi, includeBleed: this.state.includeBleed, showGuides: false });
      const data = tmp.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = data;
      const bleedTag = this.state.includeBleed ? '-with-bleed' : '';
      a.download = `business-card${bleedTag}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    },

    async exportPDF() {
      const dpi = DEFAULT_DPI_EXPORT;
      const tmp = document.createElement('canvas');
      const includeBleed = this.state.includeBleed;
      renderCardToCanvas(tmp, this.state, { dpi, includeBleed, showGuides: false });
      const { jsPDF } = window.jspdf || {};
      if (!jsPDF) {
        alert('PDF library not loaded.');
        return;
      }
      const widthIn = this.state.size.widthIn + (includeBleed ? DEFAULT_BLEED_IN * 2 : 0);
      const heightIn = this.state.size.heightIn + (includeBleed ? DEFAULT_BLEED_IN * 2 : 0);
      const orientation = preferOrientation(widthIn, heightIn);
      const doc = new jsPDF({ orientation, unit: 'in', format: [widthIn, heightIn] });
      const data = tmp.toDataURL('image/png');
      doc.addImage(data, 'PNG', 0, 0, widthIn, heightIn);
      doc.save(`business-card${includeBleed ? '-with-bleed' : ''}.pdf`);
    },

    reset() {
      this.state = { ...defaultState };
      saveState(this.state);
      if (this.previewCanvas) {
        const dpiPreview = Math.min(240, Math.max(140, Math.round((window.devicePixelRatio || 1) * 160)));
        renderCardToCanvas(this.previewCanvas, this.state, { dpi: dpiPreview, includeBleed: this.state.includeBleed, showGuides: this.state.showSafeArea });
      }
    }
  };

  window.CardApp = CardApp;

  // Register service worker
  if ('serviceWorker' in navigator) {
    try {
      navigator.serviceWorker.register('service-worker.js');
    } catch (_) {}
  }
})();
