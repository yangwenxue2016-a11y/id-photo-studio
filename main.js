(() => {
  'use strict';

  const {
    clamp,
    mmToPx,
    sanitizeNumber,
    hexToRgb,
    rgbToHex,
    buildFileName,
    smoothstep,
    largestBy,
  } = window.PhotoUtils;

  const SIZE_PRESETS = {
    one_inch: {
      label: '1寸',
      widthMm: 25,
      heightMm: 35,
      dpi: 300,
      description: '常规一寸证件照',
      faceBoxRatio: 0.46,
      faceCenterY: 0.44,
      defaultBg: '#ffffff',
      format: 'png',
    },
    two_inch: {
      label: '2寸',
      widthMm: 35,
      heightMm: 49,
      dpi: 300,
      description: '常规二寸证件照',
      faceBoxRatio: 0.48,
      faceCenterY: 0.44,
      defaultBg: '#ffffff',
      format: 'png',
    },
  };

  const SCENE_PRESETS = {
    generic_standard: {
      label: '正式标准证件照',
      widthMm: 25,
      heightMm: 35,
      dpi: 300,
      description: '适用于普通证件、档案、入职等常规场景。',
      faceBoxRatio: 0.46,
      faceCenterY: 0.44,
      defaultBg: '#ffffff',
      defaultFormat: 'png',
      lockSizeToPreset: true,
      preferredSizePreset: 'one_inch',
    },
    passport_cn: {
      label: '护照',
      widthMm: 33,
      heightMm: 48,
      dpi: 600,
      description: '中国护照常用规格：33mm × 48mm，白底更稳妥。',
      faceBoxRatio: 0.54,
      faceCenterY: 0.42,
      defaultBg: '#ffffff',
      defaultFormat: 'jpg',
      lockSizeToPreset: false,
    },
    resume: {
      label: '简历照片',
      widthMm: 25,
      heightMm: 35,
      dpi: 300,
      description: '简历常用一寸规格，建议蓝底或白底。',
      faceBoxRatio: 0.45,
      faceCenterY: 0.44,
      defaultBg: '#2f6fe4',
      defaultFormat: 'png',
      lockSizeToPreset: true,
      preferredSizePreset: 'one_inch',
    },
    id_card: {
      label: '身份证',
      widthMm: 26,
      heightMm: 32,
      dpi: 350,
      description: '身份证常用规格：26mm × 32mm，建议白底。',
      faceBoxRatio: 0.52,
      faceCenterY: 0.45,
      defaultBg: '#ffffff',
      defaultFormat: 'jpg',
      lockSizeToPreset: false,
    },
    exam_signup: {
      label: '考试报名',
      widthMm: 25,
      heightMm: 35,
      dpi: 300,
      description: '考试报名多采用一寸蓝底电子照，可按系统要求微调。',
      faceBoxRatio: 0.46,
      faceCenterY: 0.44,
      defaultBg: '#2f6fe4',
      defaultFormat: 'jpg',
      lockSizeToPreset: true,
      preferredSizePreset: 'one_inch',
    },
    visa_generic: {
      label: '签证通用',
      widthMm: 35,
      heightMm: 45,
      dpi: 300,
      description: '通用签证场景，部分国家规格不同，可继续自定义。',
      faceBoxRatio: 0.5,
      faceCenterY: 0.43,
      defaultBg: '#ffffff',
      defaultFormat: 'jpg',
      lockSizeToPreset: false,
    },
    custom: {
      label: '自定义规格',
      widthMm: 25,
      heightMm: 35,
      dpi: 300,
      description: '完全自定义宽高与 DPI。',
      faceBoxRatio: 0.46,
      faceCenterY: 0.44,
      defaultBg: '#ffffff',
      defaultFormat: 'png',
      lockSizeToPreset: false,
    },
  };

  const STYLE_PRESETS = {
    formal: {
      label: '正式标准证件照',
      brightness: 100,
      contrast: 104,
      saturation: 100,
      warmth: 0,
      exposure: 0,
    },
    homa: {
      label: '海马体精致风',
      brightness: 106,
      contrast: 108,
      saturation: 105,
      warmth: 6,
      exposure: 6,
    },
    korean: {
      label: '韩式简约风',
      brightness: 104,
      contrast: 98,
      saturation: 92,
      warmth: -2,
      exposure: 5,
    },
    business: {
      label: '职业商务风',
      brightness: 102,
      contrast: 114,
      saturation: 96,
      warmth: -1,
      exposure: 1,
    },
  };

  const BG_COLORS = ['#ffffff', '#2f6fe4', '#d9485b'];

  const ML_RESOURCES = {
    visionBundle: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/+esm',
    wasmRoot: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm',
    faceModel: 'https://storage.googleapis.com/mediapipe-assets/face_detection_short_range.tflite',
    selfieSegmenter: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
  };

  const elements = {
    fileInput: document.getElementById('fileInput'),
    fileNameText: document.getElementById('fileNameText'),
    faceStatusText: document.getElementById('faceStatusText'),
    maskStatusText: document.getElementById('maskStatusText'),
    sizePresetGroup: document.getElementById('sizePresetGroup'),
    scenePresetSelect: document.getElementById('scenePresetSelect'),
    widthMmInput: document.getElementById('widthMmInput'),
    heightMmInput: document.getElementById('heightMmInput'),
    dpiInput: document.getElementById('dpiInput'),
    dpiPresetGroup: document.getElementById('dpiPresetGroup'),
    pixelInfoText: document.getElementById('pixelInfoText'),
    sceneDescText: document.getElementById('sceneDescText'),
    bgPresetGroup: document.getElementById('bgPresetGroup'),
    bgColorInput: document.getElementById('bgColorInput'),
    bgRInput: document.getElementById('bgRInput'),
    bgGInput: document.getElementById('bgGInput'),
    bgBInput: document.getElementById('bgBInput'),
    removeBgToggle: document.getElementById('removeBgToggle'),
    edgeSoftnessInput: document.getElementById('edgeSoftnessInput'),
    edgeSoftnessText: document.getElementById('edgeSoftnessText'),
    cutoutBtn: document.getElementById('cutoutBtn'),
    applyAutoAlignBtn: document.getElementById('applyAutoAlignBtn'),
    stylePresetGroup: document.getElementById('stylePresetGroup'),
    zoomInput: document.getElementById('zoomInput'),
    zoomText: document.getElementById('zoomText'),
    rotationInput: document.getElementById('rotationInput'),
    rotationText: document.getElementById('rotationText'),
    brightnessInput: document.getElementById('brightnessInput'),
    brightnessText: document.getElementById('brightnessText'),
    contrastInput: document.getElementById('contrastInput'),
    contrastText: document.getElementById('contrastText'),
    saturationInput: document.getElementById('saturationInput'),
    saturationText: document.getElementById('saturationText'),
    warmthInput: document.getElementById('warmthInput'),
    warmthText: document.getElementById('warmthText'),
    formatSelect: document.getElementById('formatSelect'),
    jpegQualityInput: document.getElementById('jpegQualityInput'),
    previewCanvas: document.getElementById('previewCanvas'),
    previewShell: document.getElementById('previewShell'),
    statusText: document.getElementById('statusText'),
    statusDot: document.getElementById('statusDot'),
    downloadBtn: document.getElementById('downloadBtn'),
    resetAllBtn: document.getElementById('resetAllBtn'),
  };

  const previewCtx = elements.previewCanvas.getContext('2d', { alpha: false });

  const state = {
    currentFileName: '',
    sourceUrl: '',
    sourceImage: null,
    faceBox: null,
    maskCanvas: null,
    ml: {
      module: null,
      vision: null,
      faceDetector: null,
      imageSegmenter: null,
    },
    scenePreset: 'generic_standard',
    sizePreset: 'one_inch',
    widthMm: 25,
    heightMm: 35,
    dpi: 300,
    backgroundColor: '#ffffff',
    removeBackground: true,
    edgeSoftness: 1.6,
    styleKey: 'formal',
    transform: {
      zoom: 1,
      rotation: 0,
      offsetX: 0,
      offsetY: 0,
      baseScale: 1,
    },
    adjustments: {
      brightness: 100,
      contrast: 104,
      saturation: 100,
      warmth: 0,
      exposure: 0,
    },
    exportFormat: 'png',
    jpegQuality: 0.95,
    statusMode: 'idle',
    drag: {
      active: false,
      startX: 0,
      startY: 0,
    },
  };

  let renderQueued = false;

  function setStatus(message, mode = 'idle') {
    state.statusMode = mode;
    elements.statusText.textContent = message;
    elements.statusDot.classList.remove('ready', 'busy', 'error');
    if (mode === 'ready') elements.statusDot.classList.add('ready');
    if (mode === 'busy') elements.statusDot.classList.add('busy');
    if (mode === 'error') elements.statusDot.classList.add('error');
  }

  function getSceneProfile() {
    return SCENE_PRESETS[state.scenePreset] || SCENE_PRESETS.generic_standard;
  }

  function getOutputSize() {
    return {
      width: mmToPx(state.widthMm, state.dpi),
      height: mmToPx(state.heightMm, state.dpi),
    };
  }

  function setActiveChip(container, selector, activeValue, datasetKey) {
    Array.from(container.querySelectorAll(selector)).forEach((node) => {
      node.classList.toggle('active', node.dataset[datasetKey] === activeValue);
    });
  }

  function syncBackgroundInputs(color) {
    const rgb = hexToRgb(color);
    elements.bgColorInput.value = color;
    elements.bgRInput.value = String(rgb.r);
    elements.bgGInput.value = String(rgb.g);
    elements.bgBInput.value = String(rgb.b);
    state.backgroundColor = color;
    setActiveChip(elements.bgPresetGroup, '[data-bg]', color.toLowerCase(), 'bg');
  }

  function syncStyleInputs() {
    const adj = state.adjustments;
    elements.zoomInput.value = String(state.transform.zoom);
    elements.zoomText.textContent = `${state.transform.zoom.toFixed(2)}x`;
    elements.rotationInput.value = String(state.transform.rotation);
    elements.rotationText.textContent = `${state.transform.rotation.toFixed(1)}°`;
    elements.brightnessInput.value = String(adj.brightness);
    elements.brightnessText.textContent = `${adj.brightness}%`;
    elements.contrastInput.value = String(adj.contrast);
    elements.contrastText.textContent = `${adj.contrast}%`;
    elements.saturationInput.value = String(adj.saturation);
    elements.saturationText.textContent = `${adj.saturation}%`;
    elements.warmthInput.value = String(adj.warmth);
    elements.warmthText.textContent = `${adj.warmth}`;
    setActiveChip(elements.stylePresetGroup, '[data-style]', state.styleKey, 'style');
  }

  function syncSpecInputs() {
    elements.widthMmInput.value = String(state.widthMm);
    elements.heightMmInput.value = String(state.heightMm);
    elements.dpiInput.value = String(state.dpi);
    elements.edgeSoftnessInput.value = String(state.edgeSoftness);
    elements.edgeSoftnessText.textContent = `${state.edgeSoftness.toFixed(1)} px`;
    elements.formatSelect.value = state.exportFormat;
    elements.jpegQualityInput.value = String(state.jpegQuality);
    elements.removeBgToggle.checked = state.removeBackground;
    setActiveChip(elements.sizePresetGroup, '[data-size-preset]', state.sizePreset, 'sizePreset');
    setActiveChip(elements.dpiPresetGroup, '[data-dpi]', String(state.dpi), 'dpi');
    syncBackgroundInputs(state.backgroundColor);
  }

  function updateSummary() {
    const scene = getSceneProfile();
    const output = getOutputSize();
    elements.pixelInfoText.textContent = `${output.width} × ${output.height} px`;
    elements.sceneDescText.textContent = scene.description;
    elements.previewShell.style.aspectRatio = `${output.width} / ${output.height}`;
    elements.previewCanvas.width = output.width;
    elements.previewCanvas.height = output.height;
  }

  function enableImageActions(enabled) {
    elements.downloadBtn.disabled = !enabled;
    elements.cutoutBtn.disabled = !enabled;
    elements.applyAutoAlignBtn.disabled = !enabled;
  }

  async function ensureVisionModule() {
    if (state.ml.module) return state.ml.module;
    const module = await import(ML_RESOURCES.visionBundle);
    state.ml.module = module;
    return module;
  }

  async function ensureFaceDetector() {
    if (state.ml.faceDetector) return state.ml.faceDetector;
    const { FilesetResolver, FaceDetector } = await ensureVisionModule();
    if (!state.ml.vision) {
      state.ml.vision = await FilesetResolver.forVisionTasks(ML_RESOURCES.wasmRoot);
    }
    state.ml.faceDetector = await FaceDetector.createFromOptions(state.ml.vision, {
      baseOptions: {
        modelAssetPath: ML_RESOURCES.faceModel,
      },
      runningMode: 'IMAGE',
      minDetectionConfidence: 0.55,
      minSuppressionThreshold: 0.3,
    });
    return state.ml.faceDetector;
  }

  async function ensureImageSegmenter() {
    if (state.ml.imageSegmenter) return state.ml.imageSegmenter;
    const { FilesetResolver, ImageSegmenter } = await ensureVisionModule();
    if (!state.ml.vision) {
      state.ml.vision = await FilesetResolver.forVisionTasks(ML_RESOURCES.wasmRoot);
    }
    state.ml.imageSegmenter = await ImageSegmenter.createFromOptions(state.ml.vision, {
      baseOptions: {
        modelAssetPath: ML_RESOURCES.selfieSegmenter,
        delegate: 'CPU',
      },
      runningMode: 'IMAGE',
      outputCategoryMask: false,
      outputConfidenceMasks: true,
    });
    return state.ml.imageSegmenter;
  }

  function applyStylePreset(styleKey) {
    const preset = STYLE_PRESETS[styleKey] || STYLE_PRESETS.formal;
    state.styleKey = styleKey;
    state.adjustments.brightness = preset.brightness;
    state.adjustments.contrast = preset.contrast;
    state.adjustments.saturation = preset.saturation;
    state.adjustments.warmth = preset.warmth;
    state.adjustments.exposure = preset.exposure;
    syncStyleInputs();
  }

  function resetTransform() {
    state.transform.zoom = 1;
    state.transform.rotation = 0;
    state.transform.offsetX = 0;
    state.transform.offsetY = 0;
  }

  function applyScenePreset(sceneKey) {
    state.scenePreset = sceneKey;
    const scene = getSceneProfile();
    if (scene.lockSizeToPreset && scene.preferredSizePreset) {
      state.sizePreset = scene.preferredSizePreset;
    }
    state.widthMm = scene.widthMm;
    state.heightMm = scene.heightMm;
    state.dpi = scene.dpi;
    state.exportFormat = scene.defaultFormat;
    syncBackgroundInputs(scene.defaultBg);
    updateSummary();
    syncSpecInputs();
    if (state.sourceImage) {
      if (state.faceBox) {
        autoAlign(false);
      } else {
        applyFitCoverTransform();
      }
      queueRender();
    }
  }

  function applySizePreset(sizeKey) {
    const preset = SIZE_PRESETS[sizeKey] || SIZE_PRESETS.one_inch;
    state.sizePreset = sizeKey;
    state.widthMm = preset.widthMm;
    state.heightMm = preset.heightMm;
    state.dpi = state.dpi || preset.dpi;
    updateSummary();
    syncSpecInputs();
    if (state.sourceImage) {
      if (state.faceBox) {
        autoAlign(false);
      } else {
        applyFitCoverTransform();
      }
      queueRender();
    }
  }

  function applyFitCoverTransform() {
    if (!state.sourceImage) return;
    resetTransform();
    const output = getOutputSize();
    state.transform.baseScale = Math.max(
      output.width / state.sourceImage.naturalWidth,
      output.height / state.sourceImage.naturalHeight,
    );
    syncStyleInputs();
  }

  function autoAlign(showStatus = true) {
    if (!state.sourceImage) return;
    const output = getOutputSize();
    const scene = getSceneProfile();
    resetTransform();

    if (!state.faceBox) {
      applyFitCoverTransform();
      if (showStatus) setStatus('未识别到人脸，已按画面中心自动铺满。', 'ready');
      return;
    }

    const face = state.faceBox;
    const targetFaceHeight = output.height * scene.faceBoxRatio;
    state.transform.baseScale = targetFaceHeight / face.height;

    const sourceCenterX = state.sourceImage.naturalWidth / 2;
    const sourceCenterY = state.sourceImage.naturalHeight / 2;
    const faceCenterX = face.x + face.width / 2;
    const faceCenterY = face.y + face.height / 2;

    const targetX = output.width * 0.5;
    const targetY = output.height * scene.faceCenterY;

    state.transform.offsetX = targetX - output.width / 2 - (faceCenterX - sourceCenterX) * state.transform.baseScale;
    state.transform.offsetY = targetY - output.height / 2 - (faceCenterY - sourceCenterY) * state.transform.baseScale;

    syncStyleInputs();
    queueRender();
    if (showStatus) setStatus('已根据人脸位置完成自动裁剪与居中。', 'ready');
  }

  async function detectFace() {
    if (!state.sourceImage) return null;
    elements.faceStatusText.textContent = '识别中';
    try {
      const detector = await ensureFaceDetector();
      const result = detector.detect(state.sourceImage);
      const detections = result.detections || [];
      if (!detections.length) {
        state.faceBox = null;
        elements.faceStatusText.textContent = '未识别到';
        return null;
      }
      const best = largestBy(detections, (item) => item.boundingBox.width * item.boundingBox.height);
      state.faceBox = {
        x: best.boundingBox.originX,
        y: best.boundingBox.originY,
        width: best.boundingBox.width,
        height: best.boundingBox.height,
      };
      elements.faceStatusText.textContent = '已识别';
      return state.faceBox;
    } catch (error) {
      console.error(error);
      state.faceBox = null;
      elements.faceStatusText.textContent = '识别失败';
      return null;
    }
  }

  function buildMaskCanvas(maskObject) {
    const width = maskObject.width;
    const height = maskObject.height;
    const confidence = maskObject.getAsFloat32Array();

    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = width;
    rawCanvas.height = height;
    const rawCtx = rawCanvas.getContext('2d');
    const imageData = rawCtx.createImageData(width, height);
    const thresholdStart = 0.18;
    const thresholdEnd = 0.82;

    for (let i = 0; i < confidence.length; i += 1) {
      const alpha = smoothstep(thresholdStart, thresholdEnd, confidence[i]);
      const idx = i * 4;
      imageData.data[idx] = 255;
      imageData.data[idx + 1] = 255;
      imageData.data[idx + 2] = 255;
      imageData.data[idx + 3] = Math.round(alpha * 255);
    }

    rawCtx.putImageData(imageData, 0, 0);

    if (state.edgeSoftness <= 0) {
      return rawCanvas;
    }

    const softCanvas = document.createElement('canvas');
    softCanvas.width = width;
    softCanvas.height = height;
    const softCtx = softCanvas.getContext('2d');
    softCtx.clearRect(0, 0, width, height);
    softCtx.filter = `blur(${state.edgeSoftness}px)`;
    softCtx.drawImage(rawCanvas, 0, 0);
    softCtx.filter = 'none';
    return softCanvas;
  }

  async function runCutout(showStatus = true) {
    if (!state.sourceImage) return;
    if (showStatus) setStatus('正在执行智能抠图与边缘柔化，请稍候…', 'busy');
    elements.maskStatusText.textContent = '处理中';

    try {
      const segmenter = await ensureImageSegmenter();
      const result = segmenter.segment(state.sourceImage);
      const confidenceMasks = result.confidenceMasks || [];
      const personMask = confidenceMasks[1] || confidenceMasks[0];
      if (!personMask) {
        throw new Error('未返回有效的人像分割掩膜。');
      }
      state.maskCanvas = buildMaskCanvas(personMask);
      elements.maskStatusText.textContent = '已完成';
      queueRender();
      if (showStatus) setStatus('智能换底已完成，可继续拖拽微调构图。', 'ready');
    } catch (error) {
      console.error(error);
      state.maskCanvas = null;
      elements.maskStatusText.textContent = '处理失败';
      queueRender();
      if (showStatus) setStatus('智能抠图失败，已保留原图预览。', 'error');
    }
  }

  function buildCanvasFilter() {
    const adj = state.adjustments;
    const brightness = (adj.brightness + adj.exposure) / 100;
    const contrast = adj.contrast / 100;
    const saturation = adj.saturation / 100;
    return `brightness(${brightness}) contrast(${contrast}) saturate(${saturation})`;
  }

  function drawWarmOverlay(ctx, width, height) {
    const warmth = state.adjustments.warmth;
    if (!warmth) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const alpha = Math.min(0.18, Math.abs(warmth) / 100);
    ctx.fillStyle = warmth > 0
      ? `rgba(255, 170, 90, ${alpha})`
      : `rgba(102, 168, 255, ${alpha})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  function renderToCanvas(targetCanvas) {
    const output = getOutputSize();
    targetCanvas.width = output.width;
    targetCanvas.height = output.height;
    const ctx = targetCanvas.getContext('2d', { alpha: false });
    ctx.clearRect(0, 0, output.width, output.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = state.backgroundColor;
    ctx.fillRect(0, 0, output.width, output.height);

    if (!state.sourceImage) return targetCanvas;

    const layerCanvas = document.createElement('canvas');
    layerCanvas.width = output.width;
    layerCanvas.height = output.height;
    const layerCtx = layerCanvas.getContext('2d');
    layerCtx.imageSmoothingEnabled = true;
    layerCtx.imageSmoothingQuality = 'high';
    layerCtx.translate(output.width / 2 + state.transform.offsetX, output.height / 2 + state.transform.offsetY);
    layerCtx.rotate((state.transform.rotation * Math.PI) / 180);
    layerCtx.filter = buildCanvasFilter();

    const scale = state.transform.baseScale * state.transform.zoom;
    const drawWidth = state.sourceImage.naturalWidth * scale;
    const drawHeight = state.sourceImage.naturalHeight * scale;
    layerCtx.drawImage(state.sourceImage, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    layerCtx.filter = 'none';

    if (state.removeBackground && state.maskCanvas) {
      layerCtx.globalCompositeOperation = 'destination-in';
      layerCtx.drawImage(state.maskCanvas, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
      layerCtx.globalCompositeOperation = 'source-over';
    }

    drawWarmOverlay(layerCtx, output.width, output.height);
    ctx.drawImage(layerCanvas, 0, 0);
    return targetCanvas;
  }

  function renderPreview() {
    renderToCanvas(elements.previewCanvas);
  }

  function queueRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      updateSummary();
      renderPreview();
    });
  }

  async function loadImageFromFile(file) {
    if (!file) return;
    if (state.sourceUrl) {
      URL.revokeObjectURL(state.sourceUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.decoding = 'async';

    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = objectUrl;
    });

    state.sourceUrl = objectUrl;
    state.sourceImage = image;
    state.currentFileName = file.name;
    state.maskCanvas = null;
    state.faceBox = null;
    elements.fileNameText.textContent = file.name;
    elements.faceStatusText.textContent = '待识别';
    elements.maskStatusText.textContent = '待处理';
    enableImageActions(true);
    applyFitCoverTransform();
    queueRender();

    setStatus('照片已加载，正在执行自动识别与智能抠图…', 'busy');

    const facePromise = detectFace().then(() => autoAlign(false));
    const maskPromise = runCutout(false);
    await Promise.allSettled([facePromise, maskPromise]);
    queueRender();
    setStatus('处理完成，可拖拽预览图继续微调。', 'ready');
  }

  async function exportImage() {
    if (!state.sourceImage) return;
    setStatus('正在生成高清导出文件…', 'busy');
    const exportCanvas = document.createElement('canvas');
    renderToCanvas(exportCanvas);

    const mime = state.exportFormat === 'jpg' ? 'image/jpeg' : 'image/png';
    const fileName = buildFileName(state.currentFileName, state.scenePreset, state.exportFormat);

    exportCanvas.toBlob((blob) => {
      if (!blob) {
        setStatus('导出失败，请重试。', 'error');
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1200);
      setStatus('导出完成，文件已开始下载。', 'ready');
    }, mime, clamp(state.jpegQuality, 0.5, 1));
  }

  function handleBackgroundRgbInput() {
    const r = clamp(sanitizeNumber(elements.bgRInput.value, 255), 0, 255);
    const g = clamp(sanitizeNumber(elements.bgGInput.value, 255), 0, 255);
    const b = clamp(sanitizeNumber(elements.bgBInput.value, 255), 0, 255);
    syncBackgroundInputs(rgbToHex(r, g, b));
    queueRender();
  }

  function bindEvents() {
    elements.fileInput.addEventListener('change', async (event) => {
      const [file] = event.target.files || [];
      if (!file) return;
      await loadImageFromFile(file);
    });

    elements.downloadBtn.addEventListener('click', exportImage);

    elements.resetAllBtn.addEventListener('click', () => {
      state.scenePreset = 'generic_standard';
      state.sizePreset = 'one_inch';
      state.widthMm = 25;
      state.heightMm = 35;
      state.dpi = 300;
      state.backgroundColor = '#ffffff';
      state.removeBackground = true;
      state.edgeSoftness = 1.6;
      state.exportFormat = 'png';
      state.jpegQuality = 0.95;
      applyStylePreset('formal');
      syncSpecInputs();
      elements.scenePresetSelect.value = 'generic_standard';
      if (state.sourceImage) {
        applyFitCoverTransform();
      }
      updateSummary();
      queueRender();
      setStatus('已恢复默认设置。', 'ready');
    });

    elements.sizePresetGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-size-preset]');
      if (!btn) return;
      applySizePreset(btn.dataset.sizePreset);
    });

    elements.scenePresetSelect.addEventListener('change', () => {
      applyScenePreset(elements.scenePresetSelect.value);
    });

    [elements.widthMmInput, elements.heightMmInput, elements.dpiInput].forEach((input) => {
      input.addEventListener('input', () => {
        state.scenePreset = 'custom';
        elements.scenePresetSelect.value = 'custom';
        state.widthMm = clamp(sanitizeNumber(elements.widthMmInput.value, state.widthMm), 10, 100);
        state.heightMm = clamp(sanitizeNumber(elements.heightMmInput.value, state.heightMm), 10, 120);
        state.dpi = clamp(sanitizeNumber(elements.dpiInput.value, state.dpi), 72, 1200);
        updateSummary();
        syncSpecInputs();
        if (state.sourceImage && state.faceBox) {
          autoAlign(false);
        }
        queueRender();
      });
    });

    elements.dpiPresetGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-dpi]');
      if (!btn) return;
      state.dpi = Number(btn.dataset.dpi);
      updateSummary();
      syncSpecInputs();
      if (state.sourceImage && state.faceBox) autoAlign(false);
      queueRender();
    });

    elements.bgPresetGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-bg]');
      if (!btn) return;
      syncBackgroundInputs(btn.dataset.bg.toLowerCase());
      queueRender();
    });

    elements.bgColorInput.addEventListener('input', () => {
      syncBackgroundInputs(elements.bgColorInput.value.toLowerCase());
      queueRender();
    });

    [elements.bgRInput, elements.bgGInput, elements.bgBInput].forEach((input) => {
      input.addEventListener('input', handleBackgroundRgbInput);
    });

    elements.removeBgToggle.addEventListener('change', () => {
      state.removeBackground = elements.removeBgToggle.checked;
      queueRender();
    });

    elements.edgeSoftnessInput.addEventListener('input', async () => {
      state.edgeSoftness = clamp(Number(elements.edgeSoftnessInput.value), 0, 4);
      elements.edgeSoftnessText.textContent = `${state.edgeSoftness.toFixed(1)} px`;
      if (state.sourceImage && state.maskCanvas) {
        await runCutout(false);
      }
      queueRender();
    });

    elements.cutoutBtn.addEventListener('click', () => runCutout(true));
    elements.applyAutoAlignBtn.addEventListener('click', async () => {
      if (!state.faceBox) {
        await detectFace();
      }
      autoAlign(true);
    });

    elements.stylePresetGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-style]');
      if (!btn) return;
      applyStylePreset(btn.dataset.style);
      queueRender();
    });

    elements.zoomInput.addEventListener('input', () => {
      state.transform.zoom = Number(elements.zoomInput.value);
      elements.zoomText.textContent = `${state.transform.zoom.toFixed(2)}x`;
      queueRender();
    });

    elements.rotationInput.addEventListener('input', () => {
      state.transform.rotation = Number(elements.rotationInput.value);
      elements.rotationText.textContent = `${state.transform.rotation.toFixed(1)}°`;
      queueRender();
    });

    elements.brightnessInput.addEventListener('input', () => {
      state.adjustments.brightness = Number(elements.brightnessInput.value);
      elements.brightnessText.textContent = `${state.adjustments.brightness}%`;
      queueRender();
    });

    elements.contrastInput.addEventListener('input', () => {
      state.adjustments.contrast = Number(elements.contrastInput.value);
      elements.contrastText.textContent = `${state.adjustments.contrast}%`;
      queueRender();
    });

    elements.saturationInput.addEventListener('input', () => {
      state.adjustments.saturation = Number(elements.saturationInput.value);
      elements.saturationText.textContent = `${state.adjustments.saturation}%`;
      queueRender();
    });

    elements.warmthInput.addEventListener('input', () => {
      state.adjustments.warmth = Number(elements.warmthInput.value);
      elements.warmthText.textContent = `${state.adjustments.warmth}`;
      queueRender();
    });

    elements.formatSelect.addEventListener('change', () => {
      state.exportFormat = elements.formatSelect.value;
    });

    elements.jpegQualityInput.addEventListener('input', () => {
      state.jpegQuality = clamp(Number(elements.jpegQualityInput.value || 0.95), 0.5, 1);
    });

    elements.previewCanvas.addEventListener('pointerdown', (event) => {
      if (!state.sourceImage) return;
      elements.previewCanvas.setPointerCapture(event.pointerId);
      state.drag.active = true;
      state.drag.startX = event.clientX;
      state.drag.startY = event.clientY;
    });

    elements.previewCanvas.addEventListener('pointermove', (event) => {
      if (!state.drag.active || !state.sourceImage) return;
      const rect = elements.previewCanvas.getBoundingClientRect();
      const scaleX = elements.previewCanvas.width / rect.width;
      const scaleY = elements.previewCanvas.height / rect.height;
      state.transform.offsetX += (event.clientX - state.drag.startX) * scaleX;
      state.transform.offsetY += (event.clientY - state.drag.startY) * scaleY;
      state.drag.startX = event.clientX;
      state.drag.startY = event.clientY;
      queueRender();
    });

    const stopDrag = (event) => {
      if (state.drag.active && elements.previewCanvas.hasPointerCapture(event.pointerId)) {
        elements.previewCanvas.releasePointerCapture(event.pointerId);
      }
      state.drag.active = false;
    };

    elements.previewCanvas.addEventListener('pointerup', stopDrag);
    elements.previewCanvas.addEventListener('pointercancel', stopDrag);
    elements.previewCanvas.addEventListener('pointerleave', () => {
      state.drag.active = false;
    });

    elements.previewCanvas.addEventListener('wheel', (event) => {
      if (!state.sourceImage) return;
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.04 : -0.04;
      state.transform.zoom = clamp(state.transform.zoom + delta, 0.6, 3);
      elements.zoomInput.value = String(state.transform.zoom);
      elements.zoomText.textContent = `${state.transform.zoom.toFixed(2)}x`;
      queueRender();
    }, { passive: false });
  }

  function init() {
    applyStylePreset('formal');
    syncSpecInputs();
    updateSummary();
    elements.scenePresetSelect.value = state.scenePreset;
    enableImageActions(false);
    queueRender();
    bindEvents();
    setStatus('请先上传一张正面人像照片。', 'idle');
  }

  init();
})();
