(() => {
  const fileInput = document.getElementById("fileInput");
  const uploadArea = document.getElementById("uploadArea");
  const previewCanvas = document.getElementById("previewCanvas");
  const previewCtx = previewCanvas.getContext("2d");
  const optionsPanel = document.getElementById("optionsPanel");
  const sizeSelect = document.getElementById("sizeSelect");
  const frameDelaySelect = document.getElementById("frameDelaySelect");
  const loopModeSelect = document.getElementById("loopModeSelect");
  const cursorTypeSelect = document.getElementById("cursorTypeSelect");
  const outputModeSelect = document.getElementById("outputModeSelect");
  const hotspotMarkerStyle = document.getElementById("hotspotMarkerStyle");
  const hotspotMarkerSize = document.getElementById("hotspotMarkerSize");
  const gifOptions = document.getElementById("gifOptions");
  const loopModeField = document.getElementById("loopModeField");
  const convertBtn = document.getElementById("convertBtn");
  const downloadArea = document.getElementById("downloadArea");
  const downloadBtn = document.getElementById("downloadBtn");
  const errorBox = document.getElementById("errorBox");
  const hotXSpan = document.getElementById("hotX");
  const hotYSpan = document.getElementById("hotY");
  const hotspotMarker = document.getElementById("hotspotMarker");
  const previewOverlay = document.getElementById("previewOverlay");

  let loadedImage = null;
  let cursorBuffer = null;
  let aniBuffer = null;
  let hotspot = { x: 0, y: 0 };
  let drawSize = 32;
  let currentType = "static"; // static: PNG/JPG → CUR, gif: GIF → ANI
  let gifFrames = null; // 存储提取的 GIF 帧数据 [{ canvas, imageData, delay, width, height }]
  let gifImage = null; // GIF 图片对象
  let gifSuperGif = null; // libgif.js 的 SuperGif 对象
  let gifPreviewTimerId = null;
  let gifPreviewFrameIndex = 0;
  let gifPreviewDirection = 1; // bounce 模式使用：1 正向，-1 反向

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  function clearError() {
    errorBox.hidden = true;
    errorBox.textContent = "";
  }

  function applyHotspotMarkerSettings() {
    const style = (hotspotMarkerStyle && hotspotMarkerStyle.value) || "arrow";
    const size = parseInt((hotspotMarkerSize && hotspotMarkerSize.value) || "6", 10) || 6;

    hotspotMarker.classList.remove("arrow", "dot");
    hotspotMarker.classList.add(style);
    hotspotMarker.style.setProperty("--hotspot-size", `${size}px`);
  }

  function resetState() {
    loadedImage = null;
    cursorBuffer = null;
    aniBuffer = null;
    gifFrames = null;
    gifImage = null;
    gifSuperGif = null;
    stopGifPreviewAnimation();
    currentType = "static";
    hotspot = { x: 0, y: 0 };
    drawSize = parseInt(sizeSelect.value, 10) || 32;
    convertBtn.disabled = true;
    downloadArea.hidden = true;
    hotXSpan.textContent = "0";
    hotYSpan.textContent = "0";
    applyHotspotMarkerSettings();
    positionHotspotMarker(0, 0);
    previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  }

  function handleFile(file) {
    if (!file) return;
    const name = (file.name || "").toLowerCase();
    const isGif =
      file.type === "image/gif" || name.endsWith(".gif");
    const isPngJpg =
      file.type === "image/png" ||
      file.type === "image/jpeg" ||
      /\.(png|jpg|jpeg)$/.test(name);

    if (!isGif && !isPngJpg) {
      showError("只支持 PNG、JPG 或 GIF 图片文件。");
      return;
    }

    clearError();
    resetState();

    if (isGif) {
      currentType = "gif";
      // 显示 GIF 专用选项
      gifOptions.hidden = false;
      loopModeField.hidden = false;
      handleGifFile(file);
    } else {
      currentType = "static";
      stopGifPreviewAnimation();
      // 隐藏 GIF 专用选项
      gifOptions.hidden = true;
      loopModeField.hidden = true;
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          loadedImage = img;
          optionsPanel.hidden = false;
          drawPreview();
          convertBtn.disabled = false;
        };
        img.onerror = () => {
          showError("无法读取该图片，请确认文件是否为有效的图片文件。");
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  function drawPreview() {
    if (currentType === "gif") {
      drawGifPreview();
      return;
    }
    if (!loadedImage) return;
    const size = parseInt(sizeSelect.value, 10) || 32;
    drawSize = size;

    const canvasSize = previewCanvas.width;
    previewCtx.clearRect(0, 0, canvasSize, canvasSize);

    // 将 PNG 按比例缩放到指定光标大小，并居中显示
    const scale = size / Math.max(loadedImage.width, loadedImage.height);
    const drawW = loadedImage.width * scale;
    const drawH = loadedImage.height * scale;
    const dx = (canvasSize - drawW) / 2;
    const dy = (canvasSize - drawH) / 2;

    previewCtx.imageSmoothingEnabled = true;
    previewCtx.drawImage(loadedImage, dx, dy, drawW, drawH);
  }

  function drawGifPreview() {
    if (!gifFrames || !gifFrames.length) {
      // 如果还没有提取帧，显示 GIF 的第一帧
      if (gifImage) {
        const size = parseInt(sizeSelect.value, 10) || 32;
        drawSize = size;
        const canvasSize = previewCanvas.width;
        previewCtx.clearRect(0, 0, canvasSize, canvasSize);
        const scale = size / Math.max(gifImage.width, gifImage.height);
        const drawW = gifImage.width * scale;
        const drawH = gifImage.height * scale;
        const dx = (canvasSize - drawW) / 2;
        const dy = (canvasSize - drawH) / 2;
        previewCtx.drawImage(gifImage, dx, dy, drawW, drawH);
      }
      return;
    }
    // 有帧数据时，优先由动画播放器驱动绘制；此处只绘制当前帧（保证尺寸变更时立刻更新）
    renderGifFrame(gifPreviewFrameIndex);
  }

  function stopGifPreviewAnimation() {
    if (gifPreviewTimerId) {
      clearInterval(gifPreviewTimerId);
      gifPreviewTimerId = null;
    }
  }

  function startGifPreviewAnimation() {
    stopGifPreviewAnimation();
    if (currentType !== "gif") return;
    if (!gifFrames || gifFrames.length < 2) return;

    gifPreviewFrameIndex = 0;
    gifPreviewDirection = 1;

    const delayMs = Math.max(20, parseInt(frameDelaySelect.value, 10) || 75);
    gifPreviewTimerId = setInterval(() => {
      // 绘制当前帧
      renderGifFrame(gifPreviewFrameIndex);

      // 推进序列
      const mode = (loopModeSelect && loopModeSelect.value) || "repeat";
      const last = gifFrames.length - 1;

      if (mode === "once") {
        if (gifPreviewFrameIndex >= last) {
          stopGifPreviewAnimation();
          return;
        }
        gifPreviewFrameIndex += 1;
        return;
      }

      if (mode === "bounce") {
        if (gifPreviewFrameIndex >= last) gifPreviewDirection = -1;
        if (gifPreviewFrameIndex <= 0) gifPreviewDirection = 1;
        gifPreviewFrameIndex += gifPreviewDirection;
        return;
      }

      // repeat（默认）
      gifPreviewFrameIndex = (gifPreviewFrameIndex + 1) % gifFrames.length;
    }, delayMs);

    // 立刻绘制第一帧
    renderGifFrame(0);
  }

  function renderGifFrame(index) {
    if (!gifFrames || !gifFrames.length) return;
    const frame = gifFrames[Math.max(0, Math.min(index, gifFrames.length - 1))];
    const size = parseInt(sizeSelect.value, 10) || 32;
    drawSize = size;

    const canvasSize = previewCanvas.width;
    previewCtx.clearRect(0, 0, canvasSize, canvasSize);
    const scale = size / Math.max(frame.width, frame.height);
    const drawW = frame.width * scale;
    const drawH = frame.height * scale;
    const dx = (canvasSize - drawW) / 2;
    const dy = (canvasSize - drawH) / 2;
    previewCtx.drawImage(frame.canvas, dx, dy, drawW, drawH);
  }

  function positionHotspotMarker(x, y) {
    const canvasRect = previewCanvas.getBoundingClientRect();
    const overlayRect = previewOverlay.getBoundingClientRect();

    const relX = overlayRect.width * (x / drawSize);
    const relY = overlayRect.height * (y / drawSize);

    hotspotMarker.style.left = `${relX}px`;
    hotspotMarker.style.top = `${relY}px`;
  }

  function handlePreviewClick(evt) {
    if (currentType === "gif") {
      // GIF 预览也支持设置热点
      if (!gifFrames && !gifImage) return;
    } else {
      if (!loadedImage) return;
    }
    const rect = previewCanvas.getBoundingClientRect();
    const x = evt.clientX - rect.left;
    const y = evt.clientY - rect.top;

    const nx = x / rect.width;
    const ny = y / rect.height;

    const hx = Math.round(nx * (drawSize - 1));
    const hy = Math.round(ny * (drawSize - 1));

    hotspot.x = hx;
    hotspot.y = hy;

    hotXSpan.textContent = String(hx);
    hotYSpan.textContent = String(hy);
    positionHotspotMarker(hx, hy);
  }

  function createCurFromPng() {
    if (!loadedImage) {
      showError("请先选择 PNG 或 JPG 图片。");
      return null;
    }
    clearError();

    const size = parseInt(sizeSelect.value, 10) || 32;

    // 先将 PNG/JPG 绘制到与光标尺寸一致的临时 canvas 上
    const tmpCanvas = document.createElement("canvas");
    tmpCanvas.width = size;
    tmpCanvas.height = size;
    const ctx = tmpCanvas.getContext("2d");

    const scale = size / Math.max(loadedImage.width, loadedImage.height);
    const drawW = loadedImage.width * scale;
    const drawH = loadedImage.height * scale;
    const dx = (size - drawW) / 2;
    const dy = (size - drawH) / 2;

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(loadedImage, dx, dy, drawW, drawH);

    const imgData = ctx.getImageData(0, 0, size, size);
    return buildCurFromImageData(imgData, size, size, hotspot);
  }

  function buildCurFromImageData(imgData, width, height, hs) {
    const pixels = imgData.data;

    // CUR / ICON 文件结构：
    // ICONDIR (6 字节) +
    // ICONDIRENTRY (16 字节) +
    // BITMAPINFOHEADER (40 字节) +
    // XOR bitmap (width * height * 4) +
    // AND bitmap (按 32bit 对齐的 1bpp mask)
    const xorSize = width * height * 4;

    const maskRowBytes = Math.ceil(width / 32) * 4;
    const andSize = maskRowBytes * height;

    const totalSize = 6 + 16 + 40 + xorSize + andSize;
    const buffer = new ArrayBuffer(totalSize);
    const view = new DataView(buffer);

    let offset = 0;

    // ICONDIR
    view.setUint16(offset, 0, true); // reserved
    offset += 2;
    view.setUint16(offset, 2, true); // type: 2 = cursor
    offset += 2;
    view.setUint16(offset, 1, true); // count
    offset += 2;

    // ICONDIRENTRY（对于游标，width/height 字段仍以像素计；hotspotX/Y 使用颜色字段位置）
    view.setUint8(offset, width === 256 ? 0 : width);
    offset += 1;
    view.setUint8(offset, height === 256 ? 0 : height);
    offset += 1;
    view.setUint8(offset, 0); // color count
    offset += 1;
    view.setUint8(offset, 0); // reserved
    offset += 1;

    view.setUint16(offset, hs.x, true); // hotspot x
    offset += 2;
    view.setUint16(offset, hs.y, true); // hotspot y
    offset += 2;

    const imageDataSize = 40 + xorSize + andSize;
    view.setUint32(offset, imageDataSize, true); // size of image data
    offset += 4;
    view.setUint32(offset, 6 + 16, true); // offset of image data
    offset += 4;

    // BITMAPINFOHEADER
    view.setUint32(offset, 40, true); // header size
    offset += 4;
    view.setInt32(offset, width, true);
    offset += 4;
    view.setInt32(offset, height * 2, true); // XOR+AND 总高度
    offset += 4;
    view.setUint16(offset, 1, true); // planes
    offset += 2;
    view.setUint16(offset, 32, true); // bit count
    offset += 2;
    view.setUint32(offset, 0, true); // compression BI_RGB
    offset += 4;
    view.setUint32(offset, xorSize + andSize, true); // image size
    offset += 4;
    view.setInt32(offset, 0, true); // x pixels per meter
    offset += 4;
    view.setInt32(offset, 0, true); // y pixels per meter
    offset += 4;
    view.setUint32(offset, 0, true); // clr used
    offset += 4;
    view.setUint32(offset, 0, true); // clr important
    offset += 4;

    // 写入 XOR 位图（BGRA，倒序行）
    let pixelOffset = 6 + 16 + 40;
    for (let y = height - 1; y >= 0; y--) {
      for (let x = 0; x < width; x++) {
        const srcIndex = (y * width + x) * 4;
        const r = pixels[srcIndex];
        const g = pixels[srcIndex + 1];
        const b = pixels[srcIndex + 2];
        const a = pixels[srcIndex + 3];

        view.setUint8(pixelOffset, b);
        view.setUint8(pixelOffset + 1, g);
        view.setUint8(pixelOffset + 2, r);
        view.setUint8(pixelOffset + 3, a);
        pixelOffset += 4;
      }
    }

    // 写入 AND mask（1bpp，0=不透明，1=透明），同样倒序行
    let maskOffset = 6 + 16 + 40 + xorSize;
    for (let y = height - 1; y >= 0; y--) {
      let bitPos = 0;
      let currentByte = 0;
      for (let x = 0; x < width; x++) {
        const srcIndex = (y * width + x) * 4;
        const alpha = pixels[srcIndex + 3];
        const isTransparent = alpha === 0;
        const bit = isTransparent ? 1 : 0;
        currentByte |= bit << (7 - (bitPos % 8));
        bitPos++;
        if (bitPos % 8 === 0) {
          view.setUint8(maskOffset, currentByte);
          maskOffset++;
          currentByte = 0;
        }
      }
      if (bitPos % 8 !== 0) {
        view.setUint8(maskOffset, currentByte);
        maskOffset++;
      }
      while ((bitPos % 32) !== 0) {
        // 补齐到 32 bit 对齐
        bitPos += 8;
        view.setUint8(maskOffset, 0);
        maskOffset++;
      }
    }

    return buffer;
  }

  function handleConvert() {
    clearError();
    if (currentType === "gif") {
      const buf = createAniFromGif();
      if (!buf) return;
      aniBuffer = buf;
      cursorBuffer = null;
    } else {
      const buf = createCurFromPng();
      if (!buf) return;
      cursorBuffer = buf;
      aniBuffer = null;
    }
    downloadArea.hidden = false;
  }

  // Windows 鼠标指针类型文件名映射
  const cursorTypeNames = {
    normal: "正常选择",
    help: "帮助选择",
    work: "后台运行",
    busy: "忙",
    precision: "精确定位",
    text: "文本选择",
    handwriting: "手写",
    unavailable: "不可用",
    vert: "垂直调整大小",
    horz: "水平调整大小",
    dgn1: "对角线调整大小1",
    dgn2: "对角线调整大小2",
    move: "移动",
    alternate: "候选",
    link: "链接选择"
  };

  // Windows 注册表中的指针类型键名映射（用于 INF 一键安装脚本）
  const cursorRegKeys = {
    normal: "Arrow",
    help: "Help",
    work: "AppStarting",
    busy: "Wait",
    precision: "Crosshair",
    text: "IBeam",
    handwriting: "NWPen",
    unavailable: "No",
    vert: "SizeNS",
    horz: "SizeWE",
    dgn1: "SizeNWSE",
    dgn2: "SizeNESW",
    move: "SizeAll",
    alternate: "UpArrow",
    link: "Hand"
  };

  // 生成 INF 安装脚本内容（参考原始黄泉指针 INF 结构，简化为单指针类型）
  function generateInfFile(cursorType, displayName, fileBaseName, extension) {
    const regKey = cursorRegKeys[cursorType] || "Arrow";
    const schemeName = `${displayName} 指针`;
    const curDir = `Cursors\\${schemeName}`;
    const cursorFile = `${fileBaseName}.${extension}`;
    const escapedFilename = cursorFile.replace(/"/g, '""');

    const infContent = `[Version]
signature="$CHICAGO$"

[DefaultInstall]
CopyFiles = Scheme.Cur
AddReg    = Wreg

[DestinationDirs]
Scheme.Cur = 10,"%CUR_DIR%"

[Wreg]
HKCU,"Control Panel\\Cursors",,0x00020000,"%SCHEME_NAME%"
HKCU,"Control Panel\\Cursors",${regKey},0x00020000,"%10%\\%CUR_DIR%\\%CURSOR_FILE%"
HKLM,"SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Runonce\\Setup\\","",,"rundll32.exe shell32.dll,Control_RunDLL main.cpl @0"

[Scheme.Cur]
"${escapedFilename}"

[Strings]
CUR_DIR     = "${curDir}"
SCHEME_NAME = "${schemeName}"
CURSOR_FILE = "${escapedFilename}"
`;

    return infContent;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleDownload() {
    const cursorType = cursorTypeSelect.value || "normal";
    const typeName = cursorTypeNames[cursorType] || "正常选择";
    const outputMode = (outputModeSelect && outputModeSelect.value) || "single";

    let cursorBlob = null;
    let extension = "cur";

    if (aniBuffer) {
      cursorBlob = new Blob([aniBuffer], { type: "application/octet-stream" });
      extension = "ani";
    } else if (cursorBuffer) {
      cursorBlob = new Blob([cursorBuffer], { type: "image/x-icon" });
      extension = "cur";
    } else {
      return;
    }

    const baseName = typeName;
    const cursorFilename = `${baseName}.${extension}`;

    // 仅生成单个 CUR/ANI 文件
    if (outputMode === "single") {
      triggerDownload(cursorBlob, cursorFilename);
      return;
    }

    // 生成光标文件 + INF 安装脚本：打包到同一文件夹（ZIP 内）
    if (outputMode === "install") {
      try {
        if (typeof JSZip === "undefined") {
          showError("打包库 JSZip 未加载，无法生成安装包。请检查网络后重试。");
          return;
        }

        const zip = new JSZip();
        // 在 ZIP 中创建一个文件夹，名称使用指针类型名
        const folder = zip.folder(typeName) || zip;

        // 添加光标文件
        folder.file(cursorFilename, cursorBlob);

        // 生成并添加 INF 安装脚本
        const infContent = generateInfFile(cursorType, typeName, baseName, extension);
        const infFilename = `${baseName}-安装.inf`;
        folder.file(infFilename, infContent);

        // 生成 ZIP 并下载
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const zipName = `${baseName}_光标安装包.zip`;
        triggerDownload(zipBlob, zipName);
        clearError();
      } catch (err) {
        showError("生成光标安装包失败，请重试。");
        console.error(err);
      }
    }
  }

  // 事件绑定
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    handleFile(file);
  });

  // 避免点击 input 时事件冒泡到 uploadArea，导致重复触发 fileInput.click()
  fileInput.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  uploadArea.addEventListener("click", (e) => {
    // 如果用户直接点击了 input，本次不再手动触发 click
    if (e.target === fileInput) return;
    fileInput.click();
  });

  uploadArea.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.add("dragover");
  });

  uploadArea.addEventListener("dragleave", (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove("dragover");
  });

  uploadArea.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove("dragover");
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    handleFile(file);
  });

  sizeSelect.addEventListener("change", () => {
    drawPreview();
    positionHotspotMarker(hotspot.x, hotspot.y);
  });

  hotspotMarkerStyle.addEventListener("change", () => {
    applyHotspotMarkerSettings();
    positionHotspotMarker(hotspot.x, hotspot.y);
  });

  hotspotMarkerSize.addEventListener("change", () => {
    applyHotspotMarkerSettings();
    positionHotspotMarker(hotspot.x, hotspot.y);
  });

  frameDelaySelect.addEventListener("change", () => {
    if (currentType === "gif") startGifPreviewAnimation();
  });

  loopModeSelect.addEventListener("change", () => {
    if (currentType === "gif") startGifPreviewAnimation();
  });

  previewCanvas.addEventListener("click", handlePreviewClick);
  convertBtn.addEventListener("click", handleConvert);
  downloadBtn.addEventListener("click", handleDownload);

  // 使用 libgif.js 提取 GIF 帧（10-15 张连续变化的 PNG 图像）
  function handleGifFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        gifImage = img;
        // 使用 libgif.js 解析 GIF
        if (typeof SuperGif === 'undefined') {
          showError("GIF 解析库未加载，请刷新页面重试。");
          return;
        }
        
        // 创建 SuperGif 对象
        gifSuperGif = new SuperGif({
          gif: img,
          auto_play: false
        });
        
        gifSuperGif.load(() => {
          const frameCount = gifSuperGif.get_length();
          
          if (frameCount === 0) {
            showError("无法读取 GIF 文件，请确认文件是否为有效的 GIF 图片。");
            return;
          }
          
          // 提取 10-15 张连续变化的 PNG 图像
          extractGifFramesWithLibGif(frameCount);
        });
      };
      img.onerror = () => {
        showError("无法读取 GIF 文件，请确认文件是否为有效的 GIF 图片。");
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // 使用 libgif.js 提取 GIF 帧（10-15 张连续变化的 PNG 图像）
  async function extractGifFramesWithLibGif(totalFrameCount) {
    showError("正在提取 GIF 帧（10-15 张连续变化的 PNG 图像），请稍候...");
    
    // 按照标准流程：提取 10-15 张连续变化的图像
    const minFrames = 10;
    const maxFrames = 15;
    
    // 计算需要提取的帧索引（均匀分布）
    const targetFrameCount = Math.min(maxFrames, Math.max(minFrames, totalFrameCount));
    const step = Math.max(1, Math.floor(totalFrameCount / targetFrameCount));
    
    const frames = [];
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    
    // 设置 canvas 尺寸
    canvas.width = gifSuperGif.get_canvas().width;
    canvas.height = gifSuperGif.get_canvas().height;
    
    // 获取用户设置的帧延迟时间（50-100ms）
    const userDelay = parseInt(frameDelaySelect.value, 10) || 75;
    
    try {
      // 提取指定数量的帧
      const frameIndices = [];
      for (let i = 1; i <= totalFrameCount; i += step) {
        if (frameIndices.length >= maxFrames) break;
        frameIndices.push(i);
      }
      
      // 如果提取的帧数少于最小值，补充一些帧
      while (frameIndices.length < minFrames && frameIndices.length < totalFrameCount) {
        const lastIndex = frameIndices[frameIndices.length - 1];
        if (lastIndex < totalFrameCount) {
          frameIndices.push(lastIndex + 1);
        } else {
          break;
        }
      }
      
      // 确保不超过最大帧数
      if (frameIndices.length > maxFrames) {
        frameIndices.splice(maxFrames);
      }
      
      // 提取每一帧
      for (let i = 0; i < frameIndices.length; i++) {
        const frameIndex = frameIndices[i];
        
        // 移动到指定帧
        gifSuperGif.move_to(frameIndex);
        
        // 等待帧加载
        await waitForGifFrame(frameIndex);
        
        // 绘制当前帧到 canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(gifSuperGif.get_canvas(), 0, 0);
        
        // 创建帧的副本 canvas
        const frameCanvas = document.createElement("canvas");
        frameCanvas.width = canvas.width;
        frameCanvas.height = canvas.height;
        const frameCtx = frameCanvas.getContext("2d");
        frameCtx.drawImage(canvas, 0, 0);
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        frames.push({
          canvas: frameCanvas,
          imageData: imageData,
          width: canvas.width,
          height: canvas.height,
          delay: userDelay // 使用用户设置的延迟时间（50-100ms）
        });
        
        // 更新进度
        const progress = Math.round(((i + 1) / frameIndices.length) * 100);
        showError(`正在提取帧 ${i + 1}/${frameIndices.length} (${progress}%)...`);
      }
      
      // 确保至少提取了最小帧数
      if (frames.length < minFrames) {
        showError(`GIF 动画帧数不足，仅提取了 ${frames.length} 帧，至少需要 ${minFrames} 帧。`);
        return;
      }
      
      finishGifExtraction(frames);
    } catch (error) {
      showError("提取 GIF 帧时出错: " + error.message);
    }
  }
  
  // 等待 GIF 帧加载完成
  function waitForGifFrame(targetFrame) {
    return new Promise((resolve) => {
      let attempts = 0;
      const maxAttempts = 50; // 最多等待 0.5 秒
      
      const checkFrame = () => {
        attempts++;
        const currentFrame = gifSuperGif.get_current_frame();
        
        if (currentFrame === targetFrame || attempts >= maxAttempts) {
          resolve();
        } else {
          setTimeout(checkFrame, 10);
        }
      };
      checkFrame();
    });
  }

  function finishGifExtraction(frames) {
    if (!frames || frames.length === 0) {
      showError("未能从 GIF 中提取到任何帧。");
      return;
    }
    
    // 确保至少提取了 2 帧，否则无法形成动画
    if (frames.length < 2) {
      showError("GIF 动画帧数不足，至少需要 2 帧才能生成动画光标。");
      return;
    }
    
    gifFrames = frames;
    clearError();
    optionsPanel.hidden = false;
    drawGifPreview();
    convertBtn.disabled = false;
    startGifPreviewAnimation();
  }

  function createAniFromGif() {
    if (!gifFrames || !gifFrames.length) {
      showError("请先选择 GIF 动图。");
      return null;
    }

    // 确保至少 2 帧才能形成动画
    if (gifFrames.length < 2) {
      showError("至少需要 2 帧才能生成动画光标。");
      return null;
    }

    const size = parseInt(sizeSelect.value, 10) || 32;
    drawSize = size;

    const curBuffers = [];
    const delays = [];

    for (const frame of gifFrames) {
      const { width, height, canvas, delay } = frame;
      
      // 将帧缩放到目标尺寸
      const dstCanvas = document.createElement("canvas");
      dstCanvas.width = size;
      dstCanvas.height = size;
      const dctx = dstCanvas.getContext("2d");

      const scale = size / Math.max(width, height);
      const drawW = width * scale;
      const drawH = height * scale;
      const dx = (size - drawW) / 2;
      const dy = (size - drawH) / 2;
      dctx.clearRect(0, 0, size, size);
      dctx.drawImage(canvas, dx, dy, drawW, drawH);

      const frameImageData = dctx.getImageData(0, 0, size, size);
      const curBuf = buildCurFromImageData(
        frameImageData,
        size,
        size,
        hotspot
      );
      curBuffers.push(curBuf);

      // 将延迟时间（毫秒）转换为 jiffies (1/60 秒)
      // delay 是毫秒，jiffies = delay * 60 / 1000
      // Windows ANI 文件要求最小延迟为 6 jiffies（约 100ms）才能正常播放动画
      // 如果延迟太小，Windows 可能不会播放动画
      const jiffies = Math.max(6, Math.round((delay * 60) / 1000));
      delays.push(jiffies);
    }

    // 获取循环模式
    const loopMode = loopModeSelect.value || "repeat";
    
    return buildAniFromCurFrames(curBuffers, delays, size, size, loopMode);
  }

  function buildAniFromCurFrames(curBuffers, delays, width, height, loopMode = "repeat") {
    const frameCount = curBuffers.length;
    if (frameCount < 2) {
      showError("ANI 文件至少需要 2 帧才能播放动画");
      return null;
    }
    
    // 根据循环模式生成序列
    let sequence = [];
    let steps = frameCount;
    
    if (loopMode === "once") {
      // 单次播放：0, 1, 2, ..., n-1
      sequence = Array.from({ length: frameCount }, (_, i) => i);
      steps = frameCount;
    } else if (loopMode === "bounce") {
      // 反弹播放：0, 1, 2, ..., n-1, n-2, ..., 1, 0
      sequence = [];
      for (let i = 0; i < frameCount; i++) {
        sequence.push(i);
      }
      for (let i = frameCount - 2; i > 0; i--) {
        sequence.push(i);
      }
      steps = sequence.length;
      // 为反弹序列添加对应的延迟时间
      const extendedDelays = [...delays];
      for (let i = frameCount - 2; i > 0; i--) {
        extendedDelays.push(delays[i]);
      }
      delays = extendedDelays;
    } else {
      // 重复播放（默认）：0, 1, 2, ..., n-1（Windows 会自动循环）
      sequence = Array.from({ length: frameCount }, (_, i) => i);
      steps = frameCount;
    }
    
    const jifRate = 60; // 每秒 60 jiffies（Windows ANI 标准）

    // ANI 文件格式：RIFF ACON 容器
    // 结构：RIFF(ACON anih rate seq LIST(fram icon...))
    
    // anih chunk: 8字节头部 + 36字节数据
    const anihSize = 36;
    const anihChunkSize = 8 + anihSize;
    
    // rate chunk: 8字节头部 + 4字节 * 帧数
    const rateChunkSize = 8 + 4 * steps;
    
    // seq chunk: 8字节头部 + 4字节 * 帧数
    const seqChunkSize = 8 + 4 * steps;
    
    // LIST fram chunk: 8字节头部 + "fram"(4字节) + icon chunks
    let listFramDataSize = 4; // "fram" 字符串
    const iconChunks = [];
    for (let i = 0; i < frameCount; i++) {
      const bufLen = curBuffers[i].byteLength;
      // icon chunk: "icon"(4字节) + size(4字节) + data + padding(如果需要)
      const iconChunkSize = 8 + bufLen;
      const padding = bufLen % 2 === 1 ? 1 : 0; // 2字节对齐
      iconChunks.push({ size: bufLen, totalSize: iconChunkSize + padding });
      listFramDataSize += iconChunkSize + padding;
    }
    const listFramChunkSize = 8 + listFramDataSize;
    
    // RIFF 大小 = "ACON"(4字节) + 所有 chunk 的总大小
    const riffSize = 4 + anihChunkSize + rateChunkSize + seqChunkSize + listFramChunkSize;
    const totalFileSize = 8 + riffSize; // RIFF头部(8字节) + RIFF数据

    const buffer = new ArrayBuffer(totalFileSize);
    const view = new DataView(buffer);
    let offset = 0;

    // RIFF 头
    writeStr(view, offset, "RIFF");
    offset += 4;
    view.setUint32(offset, riffSize, true);
    offset += 4;
    writeStr(view, offset, "ACON");
    offset += 4;

    // anih chunk（动画信息头）
    writeStr(view, offset, "anih");
    offset += 4;
    view.setUint32(offset, anihSize, true); // chunk 数据大小
    offset += 4;

    // ANIHEADER 结构（36字节）
    view.setUint32(offset, anihSize, true); // cbSizeOf (结构大小，通常等于36)
    offset += 4;
    view.setUint32(offset, frameCount, true); // cFrames (实际帧数)
    offset += 4;
    view.setUint32(offset, steps, true); // cSteps (播放步数，根据循环模式可能不同)
    offset += 4;
    view.setUint32(offset, width, true); // cx (宽度，像素)
    offset += 4;
    view.setUint32(offset, height, true); // cy (高度，像素)
    offset += 4;
    view.setUint32(offset, 32, true); // cBitCount (每像素位数，32位ARGB)
    offset += 4;
    view.setUint32(offset, 1, true); // cPlanes (颜色平面数，通常为1)
    offset += 4;
    view.setUint32(offset, jifRate, true); // JifRate (每秒jiffies数，60)
    offset += 4;
    // flags: 
    // 0x01 = AF_ICON (使用图标格式)
    // 0x02 = AF_SEQUENCE (使用序列播放，而不是步进)
    // 必须同时设置这两个标志，否则 Windows 可能只显示静态图像
    view.setUint32(offset, 0x01 | 0x02, true);
    offset += 4;

    // rate chunk（每帧的延迟时间，单位：jiffies，1 jiffy = 1/60 秒）
    // 格式：chunk名称(4字节) + 大小(4字节) + 数据(4字节 * 帧数)
    writeStr(view, offset, "rate");
    offset += 4;
    view.setUint32(offset, 4 * steps, true); // chunk 数据大小
    offset += 4;
    for (let i = 0; i < steps; i++) {
      // 确保每帧延迟至少 6 jiffies（100ms），否则 Windows 可能不播放动画
      // 延迟时间必须是正整数，单位是 jiffies（1/60秒）
      const delayJiffies = Math.max(6, delays[i] || 6);
      view.setUint32(offset, delayJiffies, true);
      offset += 4;
    }

    // seq chunk（帧播放顺序）
    // 格式：chunk名称(4字节，注意是"seq "带空格) + 大小(4字节) + 数据(4字节 * 步数)
    writeStr(view, offset, "seq ");
    offset += 4;
    view.setUint32(offset, 4 * steps, true); // chunk 数据大小
    offset += 4;
    for (let i = 0; i < steps; i++) {
      // 根据循环模式写入序列
      view.setUint32(offset, sequence[i], true);
      offset += 4;
    }

    // LIST fram chunk（包含所有帧数据）
    // 格式：LIST(4字节) + 大小(4字节) + "fram"(4字节) + icon chunks
    writeStr(view, offset, "LIST");
    offset += 4;
    view.setUint32(offset, listFramDataSize, true); // LIST 数据大小（不包括LIST头部8字节）
    offset += 4;
    writeStr(view, offset, "fram"); // LIST 类型标识
    offset += 4;

    // 写入每个 icon chunk（每帧的 CUR 数据）
    for (let i = 0; i < frameCount; i++) {
      const curBuf = new Uint8Array(curBuffers[i]);
      
      // icon chunk 头部
      writeStr(view, offset, "icon");
      offset += 4;
      view.setUint32(offset, curBuf.byteLength, true); // icon 数据大小
      offset += 4;
      
      // 写入 CUR 文件数据
      const curData = new Uint8Array(curBuf);
      for (let j = 0; j < curData.length; j++) {
        view.setUint8(offset, curData[j]);
        offset += 1;
      }
      
      // RIFF chunk 需要2字节对齐（如果数据大小为奇数，添加1字节padding）
      if (curBuf.byteLength % 2 === 1) {
        view.setUint8(offset, 0);
        offset += 1;
      }
    }
    

    return buffer;
  }

  function writeStr(view, offset, str) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }
})();


