(function () {
  "use strict";

  var catalog = window.COURSE_CATALOG;
  var UNIT_NAMES = ["", "第一单元", "第二单元", "第三单元", "第四单元", "第五单元", "第六单元"];
  var RATE_KEY = "grad06english-playback-rate";
  var ROTATION_KEY = "grad06english-video-rotations";
  var DOWNLOAD_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
  var MEDIA_BASE = typeof window.COURSE_MEDIA_BASE === "string" && window.COURSE_MEDIA_BASE
    ? window.COURSE_MEDIA_BASE.replace(/\/+$/, "") + "/"
    : "";

  var video = document.getElementById("video");
  var videoStage = document.getElementById("videoStage");
  var videoError = document.getElementById("videoError");
  var videoControls = document.getElementById("videoControls");
  var rotateBtn = document.getElementById("rotateBtn");
  var vcPlay = document.getElementById("vcPlay");
  var vcSeek = document.getElementById("vcSeek");
  var vcTime = document.getElementById("vcTime");
  var vcDuration = document.getElementById("vcDuration");
  var vcMute = document.getElementById("vcMute");
  var vcFullscreen = document.getElementById("vcFullscreen");
  var vcIconPlay = vcPlay.querySelector(".vc-icon-play");
  var vcIconPause = vcPlay.querySelector(".vc-icon-pause");
  var vcIconVolume = vcMute.querySelector(".vc-icon-volume");
  var vcIconMuted = vcMute.querySelector(".vc-icon-muted");
  var unitTabs = document.getElementById("unitTabs");
  var lessonList = document.getElementById("lessonList");
  var currentUnit = document.getElementById("currentUnit");
  var currentTitle = document.getElementById("currentTitle");
  var currentMeta = document.getElementById("currentMeta");
  var listUnit = document.getElementById("listUnit");
  var listCount = document.getElementById("listCount");
  var prevBtn = document.getElementById("prevBtn");
  var nextBtn = document.getElementById("nextBtn");
  var downloadBtn = document.getElementById("downloadBtn");
  var playState = document.getElementById("playState");
  var rateButtons = Array.prototype.slice.call(document.querySelectorAll("[data-rate]"));

  if (!catalog || !Array.isArray(catalog.units)) {
    playState.textContent = "课程目录加载失败";
    return;
  }

  var items = [];
  var itemMap = new Map();
  var unitMap = new Map();
  catalog.units.forEach(function (unit) {
    unitMap.set(unit.number, unit);
    unit.items.forEach(function (item) {
      items.push(item);
      itemMap.set(item.id, item);
    });
  });

  var savedRate = 1;
  try {
    var parsedRate = parseFloat(localStorage.getItem(RATE_KEY));
    if ([0.75, 1, 1.25].indexOf(parsedRate) >= 0) savedRate = parsedRate;
  } catch (error) {}

  var rotations = {};
  try {
    var parsedRotations = JSON.parse(localStorage.getItem(ROTATION_KEY) || "{}");
    if (parsedRotations && typeof parsedRotations === "object") {
      items.forEach(function (item) {
        var angle = Number(parsedRotations[item.id]);
        if ([90, 180, 270].indexOf(angle) >= 0) rotations[item.id] = angle;
      });
    }
  } catch (error) {}

  var state = {
    unit: 0,
    itemId: null,
    rate: savedRate,
    rotation: 0
  };
  var activeDownload = null;

  document.getElementById("headerUnits").textContent = String(catalog.units.length);
  document.getElementById("headerVideos").textContent = String(items.length);
  document.getElementById("footerSummary").textContent =
    catalog.units.length + " 个单元 · " + items.length + " 条跟读视频";

  function formatClock(seconds) {
    var whole = Math.max(0, Math.round(seconds));
    var minutes = Math.floor(whole / 60);
    var rest = whole % 60;
    return minutes + ":" + String(rest).padStart(2, "0");
  }

  function formatDuration(seconds) {
    var whole = Math.max(0, Math.round(seconds));
    if (whole < 60) return whole + " 秒";
    var minutes = Math.floor(whole / 60);
    var rest = whole % 60;
    return rest ? minutes + " 分 " + rest + " 秒" : minutes + " 分钟";
  }

  function formatSize(bytes) {
    return (bytes / 1024 / 1024).toFixed(1) + " MB";
  }

  function assetUrl(path) {
    return MEDIA_BASE ? MEDIA_BASE + path.replace(/^\/+/, "") : path;
  }

  function buildUnitTabs() {
    unitTabs.innerHTML = catalog.units.map(function (unit) {
      return '<button type="button" class="unit-tab" data-unit="' + unit.number +
        '" aria-pressed="false"><span class="unit-number">' +
        String(unit.number).padStart(2, "0") + '</span><span class="unit-name">' +
        UNIT_NAMES[unit.number] + '</span></button>';
    }).join("");
  }

  function markUnitTab() {
    unitTabs.querySelectorAll(".unit-tab").forEach(function (button) {
      var active = button.dataset.unit === String(state.unit);
      button.setAttribute("aria-pressed", active ? "true" : "false");
      if (active && window.matchMedia("(max-width: 640px)").matches) {
        button.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
  }

  function renderLessons() {
    var unit = unitMap.get(state.unit);
    listUnit.textContent = "Unit " + state.unit;
    listCount.textContent = unit.items.length + " 条";
    lessonList.innerHTML = unit.items.map(function (item, index) {
      var external = MEDIA_BASE ? ' target="_blank" rel="noopener"' : "";
      return '<li class="lesson-item" data-id="' + item.id + '">' +
        '<button type="button" class="lesson-select" aria-label="播放 ' + item.label + '">' +
        '<span class="lesson-index">' + String(index + 1).padStart(2, "0") + '</span>' +
        '<span class="lesson-copy"><strong>' + item.label + '</strong><small>' + item.subtitle + '</small></span>' +
        '<span class="lesson-time">' + formatClock(item.duration) + '</span></button>' +
        '<a class="lesson-download" href="' + assetUrl(item.file) + '" download="' + item.id + '.mp4"' + external + ' ' +
        'aria-label="下载 ' + item.label + '" title="下载 ' + item.label + '">' + DOWNLOAD_ICON + '</a></li>';
    }).join("");
  }

  function markActiveLesson() {
    lessonList.querySelectorAll(".lesson-item").forEach(function (row) {
      var active = row.dataset.id === state.itemId;
      row.classList.toggle("active", active);
      var button = row.querySelector(".lesson-select");
      if (active) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  function markRateButtons() {
    rateButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", parseFloat(button.dataset.rate) === state.rate ? "true" : "false");
    });
  }

  function updateRotateButton() {
    var angle = state.rotation;
    rotateBtn.dataset.rotation = String(angle);
    rotateBtn.title = angle
      ? "当前已旋转 " + angle + "°，点击继续顺时针旋转 90°"
      : "顺时针旋转视频 90°";
    rotateBtn.setAttribute("aria-label", rotateBtn.title);
  }

  function syncCustomControls() {
    var playing = !video.paused && !video.ended;
    vcIconPlay.hidden = playing;
    vcIconPause.hidden = !playing;
    vcPlay.setAttribute("aria-label", playing ? "暂停" : "播放");
    vcMute.setAttribute("aria-label", video.muted ? "取消静音" : "静音");
    vcMute.title = video.muted ? "取消静音" : "静音";
    vcIconVolume.hidden = video.muted;
    vcIconMuted.hidden = !video.muted;
    vcTime.textContent = formatClock(video.currentTime || 0);
    vcDuration.textContent = formatClock(Number.isFinite(video.duration) ? video.duration : 0);
    if (Number.isFinite(video.duration) && video.duration > 0) {
      vcSeek.value = String(Math.round(Math.min(1, video.currentTime / video.duration) * 1000));
    } else {
      vcSeek.value = "0";
    }
  }

  function configureStage(item, rotation) {
    var quarterTurn = rotation === 90 || rotation === 270;
    var displayWidth = quarterTurn ? item.height : item.width;
    var displayHeight = quarterTurn ? item.width : item.height;
    var ratio = displayWidth / displayHeight;
    var cap = ratio < 0.9 ? 350 : ratio < 1.2 ? 520 : 760;
    videoStage.style.setProperty("--ratio", displayWidth + " / " + displayHeight);
    videoStage.style.setProperty("--stage-max", cap + "px");
    videoStage.style.setProperty("--rotation", rotation + "deg");
    videoStage.dataset.rotation = String(rotation);
    videoControls.hidden = rotation === 0;
    video.controls = rotation === 0;
    updateRotateButton();
  }

  function updateHash(item) {
    var nextHash = "#" + item.id;
    if (location.hash === nextHash) return;
    try {
      history.replaceState(null, "", nextHash);
    } catch (error) {
      location.hash = item.id;
    }
  }

  function playCurrent() {
    var promise = video.play();
    if (promise && typeof promise.catch === "function") {
      promise.catch(function () {
        playState.textContent = "点击播放按钮开始";
      });
    }
  }

  function togglePlayback() {
    if (video.paused || video.ended) playCurrent();
    else video.pause();
  }

  function rotateCurrent() {
    if (!state.itemId) return;
    var item = itemMap.get(state.itemId);
    state.rotation = (state.rotation + 90) % 360;
    if (state.rotation) rotations[state.itemId] = state.rotation;
    else delete rotations[state.itemId];
    try {
      localStorage.setItem(ROTATION_KEY, JSON.stringify(rotations));
    } catch (error) {}
    configureStage(item, state.rotation);
    syncCustomControls();
  }

  function selectItem(item, options) {
    options = options || {};
    var unitChanged = item.unit !== state.unit;
    var sourceChanged = state.itemId !== item.id;
    state.unit = item.unit;
    state.itemId = item.id;
    state.rotation = rotations[item.id] || 0;

    if (unitChanged) {
      markUnitTab();
      renderLessons();
    }
    markActiveLesson();

    currentUnit.textContent = "Unit " + item.unit + " · " + UNIT_NAMES[item.unit];
    currentTitle.textContent = item.label;
    currentMeta.textContent = formatDuration(item.duration) + " · " + formatSize(item.size) + " · H.264";
    downloadBtn.href = assetUrl(item.file);
    downloadBtn.setAttribute("download", item.id + ".mp4");
    document.title = item.label + " · Unit " + item.unit + " | 六年级上册英语";
    configureStage(item, state.rotation);

    var unit = unitMap.get(item.unit);
    var index = unit.items.findIndex(function (entry) { return entry.id === item.id; });
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= unit.items.length - 1;

    if (sourceChanged) {
      videoError.hidden = true;
      video.pause();
      video.poster = assetUrl(item.poster);
      video.defaultPlaybackRate = state.rate;
      video.playbackRate = state.rate;
      video.src = assetUrl(item.file);
      video.dataset.itemId = item.id;
      playState.textContent = "正在载入";
      video.load();
    }

    if (options.updateHash !== false) updateHash(item);
    if (options.autoplay) playCurrent();
  }

  function selectLesson(itemId, autoplay) {
    var item = itemMap.get(itemId);
    if (!item) return;
    if (item.id === state.itemId) {
      if (autoplay) playCurrent();
      return;
    }
    selectItem(item, { autoplay: autoplay });
    if (autoplay && window.matchMedia("(max-width: 980px)").matches) {
      document.querySelector(".player-card").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function selectRelative(delta) {
    var unit = unitMap.get(state.unit);
    var index = unit.items.findIndex(function (entry) { return entry.id === state.itemId; });
    var item = unit.items[index + delta];
    if (item) selectItem(item, { autoplay: true });
  }

  function selectUnit(unitNumber) {
    var unit = unitMap.get(unitNumber);
    if (!unit) return;
    if (unitNumber === state.unit) return;
    selectItem(unit.items[0], { autoplay: false });
  }

  function applyRate(rate) {
    state.rate = rate;
    video.defaultPlaybackRate = rate;
    video.playbackRate = rate;
    markRateButtons();
    try {
      localStorage.setItem(RATE_KEY, String(rate));
    } catch (error) {}
  }

  function startExternalDownload(item, trigger, event) {
    if (!MEDIA_BASE) return;
    event.preventDefault();
    if (activeDownload) return;
    activeDownload = trigger;
    var label = trigger.querySelector("span");
    var oldLabel = label ? label.textContent : "";
    trigger.setAttribute("aria-busy", "true");
    if (label) label.textContent = "下载中…";

    fetch(assetUrl(item.file))
      .then(function (response) {
        if (!response.ok) throw new Error("download failed");
        return response.blob();
      })
      .then(function (blob) {
        var objectUrl = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.href = objectUrl;
        link.download = item.id + ".mp4";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 60000);
      })
      .catch(function () {
        window.open(assetUrl(item.file), "_blank", "noopener");
      })
      .finally(function () {
        trigger.removeAttribute("aria-busy");
        if (label) label.textContent = oldLabel;
        activeDownload = null;
      });
  }

  unitTabs.addEventListener("click", function (event) {
    var button = event.target.closest(".unit-tab");
    if (button) selectUnit(Number(button.dataset.unit));
  });

  lessonList.addEventListener("click", function (event) {
    var download = event.target.closest(".lesson-download");
    if (download) {
      var item = itemMap.get(download.closest(".lesson-item").dataset.id);
      if (item) startExternalDownload(item, download, event);
      return;
    }
    var button = event.target.closest(".lesson-select");
    if (button) selectLesson(button.closest(".lesson-item").dataset.id, true);
  });

  downloadBtn.addEventListener("click", function (event) {
    var item = itemMap.get(state.itemId);
    if (item) startExternalDownload(item, downloadBtn, event);
  });

  prevBtn.addEventListener("click", function () { selectRelative(-1); });
  nextBtn.addEventListener("click", function () { selectRelative(1); });

  rateButtons.forEach(function (button) {
    button.addEventListener("click", function () { applyRate(parseFloat(button.dataset.rate)); });
  });

  rotateBtn.addEventListener("click", rotateCurrent);
  vcPlay.addEventListener("click", togglePlayback);
  video.addEventListener("click", function () {
    if (state.rotation !== 0) togglePlayback();
  });
  vcSeek.addEventListener("input", function () {
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    video.currentTime = Number(vcSeek.value) / 1000 * video.duration;
    vcTime.textContent = formatClock(video.currentTime);
  });
  vcMute.addEventListener("click", function () {
    video.muted = !video.muted;
    syncCustomControls();
  });
  vcFullscreen.addEventListener("click", function () {
    if (document.fullscreenElement === videoStage) {
      document.exitFullscreen();
    } else if (videoStage.requestFullscreen) {
      videoStage.requestFullscreen().catch(function () {
        if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      });
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  });
  document.addEventListener("fullscreenchange", function () {
    var active = document.fullscreenElement === videoStage;
    vcFullscreen.title = active ? "退出全屏" : "全屏播放";
    vcFullscreen.setAttribute("aria-label", vcFullscreen.title);
  });

  document.getElementById("retryBtn").addEventListener("click", function () {
    videoError.hidden = true;
    playState.textContent = "正在重新载入";
    video.load();
    playCurrent();
  });

  video.addEventListener("loadstart", function () {
    videoError.hidden = true;
  });
  video.addEventListener("loadedmetadata", function () {
    video.defaultPlaybackRate = state.rate;
    video.playbackRate = state.rate;
    if (video.paused) playState.textContent = "准备播放";
    syncCustomControls();
  });
  video.addEventListener("playing", function () {
    videoError.hidden = true;
    playState.textContent = "正在播放";
    syncCustomControls();
  });
  video.addEventListener("waiting", function () {
    playState.textContent = "正在缓冲";
  });
  video.addEventListener("pause", function () {
    if (!video.ended && video.readyState >= 2) playState.textContent = "已暂停";
    syncCustomControls();
  });
  video.addEventListener("ended", function () {
    playState.textContent = "播放完成";
    syncCustomControls();
  });
  video.addEventListener("timeupdate", syncCustomControls);
  video.addEventListener("durationchange", syncCustomControls);
  video.addEventListener("volumechange", syncCustomControls);
  video.addEventListener("error", function () {
    if (!video.dataset.itemId) return;
    videoError.hidden = false;
    playState.textContent = "加载失败";
  });

  window.addEventListener("hashchange", function () {
    var item = itemMap.get(location.hash.slice(1));
    if (item && item.id !== state.itemId) selectItem(item, { autoplay: false, updateHash: false });
  });

  buildUnitTabs();
  markRateButtons();
  var initialItem = itemMap.get(location.hash.slice(1)) || unitMap.get(1).items[0];
  selectItem(initialItem, { autoplay: false });
})();
