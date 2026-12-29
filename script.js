(function () {
    "use strict";

    const config = window.SOLARIS_CONFIG;
    const viewport = document.getElementById("viewport");
    const stage = document.getElementById("canvas-stage");
    const nodeLayer = document.getElementById("node-layer");
    const windowLayer = document.getElementById("window-layer");
    const barActions = document.getElementById("bar-actions");
    const readoutZoom = document.getElementById("readout-zoom");
    const readoutVisited = document.getElementById("readout-visited");
    const timelineRange = document.getElementById("timeline-range");
    const timelineStops = document.getElementById("timeline-stops");
    const scrubberReadout = document.getElementById("scrubber-readout");
    const voyagerPath = document.getElementById("voyager-path");
    const voyagerProgressPath = document.getElementById("voyager-progress-path");
    const probeMarker = document.getElementById("probe-marker");
    const probeTagLine1 = document.getElementById("probe-tag-line1");
    const probeTagLine2 = document.getElementById("probe-tag-line2");
    const btnSound = document.getElementById("btn-sound");

    const WORLD_W = 1800;
    const WORLD_H = 1100;
    const MIN_SCALE = 0.36;
    const MAX_SCALE = 2.6;

    const state = {
        scale: 1,
        tx: 0,
        ty: 0,
        panning: false,
        panStartX: 0,
        panStartY: 0,
        panOriginX: 0,
        panOriginY: 0,
        topZ: 510,
        offsetStep: 0,
        visited: new Set(),
        activeMilestoneId: config.milestones[0].id,
        openWindows: new Map(),
        pathTotalLength: 0,
        milestoneFractions: [],
        remoteEntry: null,
        remoteUi: null,
        remoteWasUnlocked: false,
        soundEnabled: true,
        audioCtx: null,
        noiseBuffer: null
    };

    const sourceMap = new Map();
    config.sources.forEach(function (src) {
        sourceMap.set(src.id, src);
    });

    function ensureAudio() {
        if (!state.soundEnabled) {
            return null;
        }
        try {
            if (!state.audioCtx) {
                const AudioClass = window.AudioContext || window.webkitAudioContext;
                if (!AudioClass) {
                    return null;
                }
                state.audioCtx = new AudioClass();
            }
            if (state.audioCtx.state === "suspended") {
                state.audioCtx.resume();
            }
            if (!state.noiseBuffer) {
                const sr = state.audioCtx.sampleRate;
                const len = Math.floor(sr * 0.35);
                const buf = state.audioCtx.createBuffer(1, len, sr);
                const data = buf.getChannelData(0);
                for (let i = 0; i < len; i++) {
                    data[i] = Math.random() * 2 - 1;
                }
                state.noiseBuffer = buf;
            }
            return state.audioCtx;
        } catch (_err) {
            return null;
        }
    }

    function playNoiseBurst(startFreq, endFreq, duration, volume, filterType) {
        const ctx = ensureAudio();
        if (!ctx || !state.noiseBuffer) {
            return;
        }
        try {
            const now = ctx.currentTime;
            const src = ctx.createBufferSource();
            src.buffer = state.noiseBuffer;

            const filter = ctx.createBiquadFilter();
            filter.type = filterType || "bandpass";
            filter.frequency.setValueAtTime(startFreq, now);
            filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
            filter.Q.value = 1.6;

            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(volume, now + duration * 0.18);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            src.start(now);
            src.stop(now + duration + 0.02);
        } catch (_err) {
        }
    }

    function playTone(startFreq, endFreq, duration, volume, type) {
        const ctx = ensureAudio();
        if (!ctx) {
            return;
        }
        try {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            osc.type = type || "triangle";
            osc.frequency.setValueAtTime(startFreq, now);
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(volume, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            osc.stop(now + duration + 0.02);
        } catch (_err) {
        }
    }

    function playClickSound() {
        playTone(320, 140, 0.045, 0.055, "triangle");
        playNoiseBurst(1600, 900, 0.03, 0.03, "bandpass");
    }

    function playPaperOpenSound() {
        playNoiseBurst(900, 2600, 0.085, 0.075, "bandpass");
        setTimeout(function () {
            playNoiseBurst(1400, 3200, 0.065, 0.05, "highpass");
        }, 38);
    }

    function playPaperCloseSound() {
        playNoiseBurst(2200, 700, 0.075, 0.06, "bandpass");
    }

    function playTapePeelSound() {
        playNoiseBurst(1200, 3600, 0.075, 0.075, "highpass");
        playTone(210, 320, 0.05, 0.03, "sine");
    }

    function playTapeStickSound() {
        playTone(135, 65, 0.055, 0.08, "sine");
        playNoiseBurst(2400, 1100, 0.042, 0.06, "bandpass");
    }

    function playUnlockChime() {
        playTone(587.33, 587.33, 0.16, 0.055, "sine");
        setTimeout(function () {
            playTone(880, 880, 0.24, 0.06, "sine");
        }, 110);
    }

    function clamp(val, min, max) {
        return Math.min(max, Math.max(min, val));
    }

    function applyTransform() {
        stage.style.transform = "translate(" + Math.round(state.tx) + "px, " + Math.round(state.ty) + "px) scale(" + state.scale.toFixed(4) + ")";
        readoutZoom.textContent = "Scale " + state.scale.toFixed(2) + "x";
    }

    function fitChartToViewport() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const topPad = 68;
        const bottomPad = 136;
        const usableH = Math.max(220, vh - topPad - bottomPad);
        const usableW = Math.max(300, vw - 76);
        const fitScale = clamp(Math.min(usableW / WORLD_W, usableH / WORLD_H), MIN_SCALE, 1.05);
        state.scale = fitScale;
        state.tx = (vw - WORLD_W * fitScale) / 2;
        state.ty = topPad + (usableH - WORLD_H * fitScale) / 2;
        applyTransform();
    }

    function zoomAtPoint(factor, clientX, clientY) {
        const nextScale = clamp(state.scale * factor, MIN_SCALE, MAX_SCALE);
        const ratio = nextScale / state.scale;
        state.tx = clientX - (clientX - state.tx) * ratio;
        state.ty = clientY - (clientY - state.ty) * ratio;
        state.scale = nextScale;
        applyTransform();
    }

    function computePathFractions() {
        const total = voyagerPath.getTotalLength();
        state.pathTotalLength = total;
        voyagerProgressPath.style.strokeDasharray = total + " " + total;
        voyagerProgressPath.style.strokeDashoffset = String(total);

        const samples = 600;
        const sampledPoints = [];
        for (let i = 0; i <= samples; i++) {
            const len = (i / samples) * total;
            const pt = voyagerPath.getPointAtLength(len);
            sampledPoints.push({ len: len, x: pt.x, y: pt.y });
        }

        state.milestoneFractions = config.milestones.map(function (m) {
            let bestLen = 0;
            let bestDist = Infinity;
            for (let i = 0; i < sampledPoints.length; i++) {
                const dx = sampledPoints[i].x - m.x;
                const dy = sampledPoints[i].y - m.y;
                const d = dx * dx + dy * dy;
                if (d < bestDist) {
                    bestDist = d;
                    bestLen = sampledPoints[i].len;
                }
            }
            return bestLen / total;
        });
    }

    function formatLightTime(totalMinutes) {
        const mins = Math.max(0, Math.round(totalMinutes));
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return String(h).padStart(2, "0") + "h " + String(m).padStart(2, "0") + "m";
    }

    function updateProbeAtFraction(fraction) {
        const f = clamp(fraction, 0, 1);
        const len = f * state.pathTotalLength;
        const pt = voyagerPath.getPointAtLength(len);
        probeMarker.setAttribute("transform", "translate(" + pt.x.toFixed(1) + ", " + pt.y.toFixed(1) + ")");
        voyagerProgressPath.style.strokeDashoffset = String((state.pathTotalLength * (1 - f)).toFixed(2));

        const fracs = state.milestoneFractions;
        let segIdx = 0;
        for (let i = 0; i < fracs.length - 1; i++) {
            if (f >= fracs[i]) {
                segIdx = i;
            }
        }
        const mA = config.milestones[segIdx];
        const mB = config.milestones[Math.min(segIdx + 1, config.milestones.length - 1)];
        const span = Math.max(0.0001, fracs[Math.min(segIdx + 1, fracs.length - 1)] - fracs[segIdx]);
        const localT = clamp((f - fracs[segIdx]) / span, 0, 1);

        const interpYear = mA.yearNum + (mB.yearNum - mA.yearNum) * localT;
        const interpAu = mA.au + (mB.au - mA.au) * localT;
        const interpLt = mA.lightMinutes + (mB.lightMinutes - mA.lightMinutes) * localT;

        let nearestIdx = 0;
        let nearestDiff = Infinity;
        for (let i = 0; i < fracs.length; i++) {
            const diff = Math.abs(fracs[i] - f);
            if (diff < nearestDiff) {
                nearestDiff = diff;
                nearestIdx = i;
            }
        }
        const nearest = config.milestones[nearestIdx];
        state.activeMilestoneId = nearest.id;

        probeTagLine1.textContent = "Voyager 1 · " + interpYear.toFixed(2);
        probeTagLine2.textContent = interpAu.toFixed(2) + " AU · " + formatLightTime(interpLt);

        if (nearestDiff < 0.015) {
            scrubberReadout.textContent = nearest.date + " · " + nearest.distance + " · Light-time " + nearest.lightTime;
        } else {
            scrubberReadout.textContent = "Year " + interpYear.toFixed(1) + " · " + interpAu.toFixed(2) + " AU · Light-time " + formatLightTime(interpLt);
        }

        syncActiveIndicators();
    }

    function syncActiveIndicators() {
        const nodeEls = nodeLayer.querySelectorAll(".trajectory-node");
        nodeEls.forEach(function (el) {
            const id = el.dataset.milestoneId;
            el.classList.toggle("is-active", id === state.activeMilestoneId);
            el.classList.toggle("is-visited", state.visited.has(id));
            const tag = el.querySelector(".node-visited-tag");
            if (tag) {
                tag.textContent = state.visited.has(id) ? "✓" : "";
            }
        });

        const stopEls = timelineStops.querySelectorAll(".stop-btn");
        stopEls.forEach(function (btn) {
            const id = btn.dataset.milestoneId;
            btn.classList.toggle("is-active", id === state.activeMilestoneId);
            btn.classList.toggle("is-visited", state.visited.has(id));
        });

        readoutVisited.textContent = "Pins " + state.visited.size + " of " + config.milestones.length;
        updateRemoteProgressUi();
    }

    function markMilestoneVisited(milestoneId) {
        if (!state.visited.has(milestoneId)) {
            state.visited.add(milestoneId);
        }
        syncActiveIndicators();
    }

    function renderTrajectoryNodes() {
        nodeLayer.textContent = "";
        config.milestones.forEach(function (m, index) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "trajectory-node" + (m.labelAbove ? " label-above" : "");
            btn.style.left = m.x + "px";
            btn.style.top = m.y + "px";
            btn.dataset.milestoneId = m.id;
            btn.setAttribute("aria-label", m.yearLabel + " " + m.title);

            const pin = document.createElement("span");
            pin.className = "node-pin";

            const callout = document.createElement("span");
            callout.className = "node-callout";

            const yearSpan = document.createElement("span");
            yearSpan.className = "node-callout-year";
            yearSpan.textContent = m.yearLabel + " · " + m.catalog;

            const visitedTag = document.createElement("span");
            visitedTag.className = "node-visited-tag";
            yearSpan.appendChild(visitedTag);

            const titleSpan = document.createElement("span");
            titleSpan.className = "node-callout-title";
            titleSpan.textContent = m.title;

            callout.appendChild(yearSpan);
            callout.appendChild(titleSpan);

            btn.appendChild(pin);
            btn.appendChild(callout);

            btn.addEventListener("pointerdown", function (e) {
                e.stopPropagation();
            });

            btn.addEventListener("click", function (e) {
                e.stopPropagation();
                selectMilestone(index, true);
            });

            nodeLayer.appendChild(btn);
        });
    }

    function renderTimelineStops() {
        timelineStops.textContent = "";
        config.milestones.forEach(function (m, index) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "stop-btn";
            btn.dataset.milestoneId = m.id;
            btn.textContent = m.shortLabel;
            btn.addEventListener("click", function () {
                selectMilestone(index, true);
            });
            timelineStops.appendChild(btn);
        });
    }

    function selectMilestone(index, shouldOpenWindow) {
        const m = config.milestones[index];
        if (!m) {
            return;
        }
        const frac = state.milestoneFractions[index] || 0;
        timelineRange.value = String(Math.round(frac * 1000));
        updateProbeAtFraction(frac);
        if (shouldOpenWindow) {
            markMilestoneVisited(m.id);
            openMilestoneWindow(m);
        }
    }

    function focusWindow(winEl) {
        state.topZ += 1;
        winEl.style.zIndex = String(state.topZ);
        windowLayer.querySelectorAll(".floating-window").forEach(function (el) {
            el.classList.toggle("is-focused", el === winEl);
        });
    }

    function computeNextWindowPosition(widthEstimate) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const step = 28;
        const maxSteps = 5;
        const slot = state.offsetStep % maxSteps;
        state.offsetStep += 1;
        const left = clamp(Math.round(34 + slot * step), 12, Math.max(12, vw - widthEstimate - 12));
        const top = clamp(Math.round(66 + slot * step), 58, Math.max(58, vh - 460));
        return { left: left, top: top };
    }

    function makeWindowDraggable(winEl, handleEl) {
        let dragging = false;
        let startX = 0;
        let startY = 0;
        let origLeft = 0;
        let origTop = 0;

        handleEl.addEventListener("pointerdown", function (e) {
            if (e.target.closest("button")) {
                return;
            }
            e.preventDefault();
            focusWindow(winEl);
            dragging = true;
            startX = e.clientX;
            startY = e.clientY;
            const rect = winEl.getBoundingClientRect();
            origLeft = rect.left;
            origTop = rect.top;
            winEl.classList.add("is-dragging");
            playTapePeelSound();
            handleEl.setPointerCapture(e.pointerId);
        });

        handleEl.addEventListener("pointermove", function (e) {
            if (!dragging) {
                return;
            }
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const maxLeft = Math.max(8, window.innerWidth - 120);
            const maxTop = Math.max(52, window.innerHeight - 90);
            const nextLeft = Math.round(clamp(origLeft + dx, -winEl.offsetWidth + 120, maxLeft));
            const nextTop = Math.round(clamp(origTop + dy, 52, maxTop));
            winEl.style.left = nextLeft + "px";
            winEl.style.top = nextTop + "px";
        });

        function finishDrag(e) {
            if (!dragging) {
                return;
            }
            dragging = false;
            winEl.classList.remove("is-dragging");
            playTapeStickSound();
            try {
                handleEl.releasePointerCapture(e.pointerId);
            } catch (_err) {
            }
        }

        handleEl.addEventListener("pointerup", finishDrag);
        handleEl.addEventListener("pointercancel", finishDrag);
    }

    function createFloatingWindow(options) {
        if (state.openWindows.has(options.key)) {
            const existing = state.openWindows.get(options.key);
            focusWindow(existing);
            playClickSound();
            return existing;
        }

        const win = document.createElement("section");
        const styleType = options.noteStyle || "paper-note";
        win.className = "floating-window " + styleType + (options.extraClass ? " " + options.extraClass : "");
        if (options.domId) {
            win.id = options.domId;
        }
        win.dataset.windowKey = options.key;

        const pos = options.position || computeNextWindowPosition(options.widthEstimate || 490);
        win.style.left = Math.round(pos.left) + "px";
        win.style.top = Math.round(pos.top) + "px";

        const surface = document.createElement("div");
        surface.className = "note-surface";

        const tape = document.createElement("span");
        tape.className = "note-tape";
        tape.setAttribute("aria-hidden", "true");

        const pin = document.createElement("span");
        pin.className = "note-pin";
        pin.setAttribute("aria-hidden", "true");

        const titlebar = document.createElement("div");
        titlebar.className = "window-titlebar";

        const titleText = document.createElement("span");
        titleText.className = "window-title-text";
        titleText.textContent = options.title;

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "window-close-btn";
        closeBtn.textContent = "×";
        closeBtn.setAttribute("aria-label", "Close note");

        closeBtn.addEventListener("click", function () {
            playPaperCloseSound();
            if (typeof options.onClose === "function") {
                options.onClose();
            }
            win.remove();
            state.openWindows.delete(options.key);
        });

        titlebar.appendChild(titleText);
        titlebar.appendChild(closeBtn);

        const body = document.createElement("div");
        body.className = "window-body";
        options.buildBody(body);

        surface.appendChild(tape);
        surface.appendChild(pin);
        surface.appendChild(titlebar);
        surface.appendChild(body);

        const tearEdge = document.createElement("div");
        tearEdge.className = "paper-tear-edge";
        tearEdge.setAttribute("aria-hidden", "true");

        win.appendChild(surface);
        win.appendChild(tearEdge);

        win.addEventListener("pointerdown", function () {
            focusWindow(win);
        });

        makeWindowDraggable(win, titlebar);
        windowLayer.appendChild(win);
        state.openWindows.set(options.key, win);
        focusWindow(win);
        playPaperOpenSound();
        return win;
    }

    function buildArchivalMedia(milestone) {
        const figure = document.createElement("figure");
        figure.className = "archival-figure";

        const img = document.createElement("img");
        img.className = "archival-photo";
        img.src = milestone.image;
        img.alt = milestone.imageCaption;
        img.loading = "lazy";

        img.addEventListener("error", function () {
            const fallback = document.createElement("div");
            fallback.className = "archival-fallback";

            const code = document.createElement("span");
            code.className = "archival-fallback-code";
            code.textContent = "Archival Photo Offline (" + milestone.catalog + ")";

            const caption = document.createElement("span");
            caption.className = "archival-fallback-text";
            caption.textContent = milestone.imageCaption;

            fallback.appendChild(code);
            fallback.appendChild(caption);
            img.replaceWith(fallback);
        });

        const figcaption = document.createElement("figcaption");
        figcaption.className = "archival-figcaption";

        const leftCap = document.createElement("span");
        leftCap.textContent = milestone.imageCaption;

        const rightCap = document.createElement("span");
        rightCap.textContent = milestone.catalog + " (" + milestone.credit + ")";

        figcaption.appendChild(leftCap);
        figcaption.appendChild(rightCap);

        figure.appendChild(img);
        figure.appendChild(figcaption);
        return figure;
    }

    function openMilestoneWindow(milestone) {
        createFloatingWindow({
            key: "milestone:" + milestone.id,
            title: milestone.yearLabel + " — " + milestone.title,
            noteStyle: "paper-note",
            widthEstimate: 490,
            buildBody: function (body) {
                body.appendChild(buildArchivalMedia(milestone));

                const metaGrid = document.createElement("div");
                metaGrid.className = "meta-grid";
                const metaPairs = [
                    { label: "DATE", value: milestone.date },
                    { label: "DISTANCE FROM SUN", value: milestone.distance },
                    { label: "LIGHT-TIME", value: milestone.lightTime }
                ];
                metaPairs.forEach(function (pair) {
                    const cell = document.createElement("div");
                    cell.className = "meta-cell";
                    const lbl = document.createElement("span");
                    lbl.className = "meta-label";
                    lbl.textContent = pair.label;
                    const val = document.createElement("span");
                    val.className = "meta-value";
                    val.textContent = pair.value;
                    cell.appendChild(lbl);
                    cell.appendChild(val);
                    metaGrid.appendChild(cell);
                });
                body.appendChild(metaGrid);

                const quotesWrap = document.createElement("div");
                quotesWrap.className = "window-quotes";

                milestone.quotes.forEach(function (q) {
                    const src = sourceMap.get(q.sourceId);
                    const block = document.createElement("blockquote");
                    block.className = "quote-block";
                    block.dataset.sourceId = q.sourceId;

                    const p = document.createElement("p");
                    p.className = "quote-text";
                    p.dataset.sourceId = q.sourceId;
                    p.textContent = q.text;

                    const attr = document.createElement("div");
                    attr.className = "quote-attribution";

                    const spk = document.createElement("span");
                    spk.textContent = "— " + q.speaker;

                    const citeBtn = document.createElement("button");
                    citeBtn.type = "button";
                    citeBtn.className = "cite-btn";
                    citeBtn.textContent = src ? src.code : "SRC";
                    citeBtn.addEventListener("click", function () {
                        openSourcesWindow(q.sourceId);
                    });

                    attr.appendChild(spk);
                    attr.appendChild(citeBtn);
                    block.appendChild(p);
                    block.appendChild(attr);
                    quotesWrap.appendChild(block);
                });

                body.appendChild(quotesWrap);
            }
        });
    }

    function highlightSource(sourceId) {
        clearSourceHighlights();
        if (!sourceId) {
            return;
        }
        const selector = '.quote-block[data-source-id="' + sourceId + '"]';
        windowLayer.querySelectorAll(selector).forEach(function (el) {
            el.classList.add("is-highlighted");
        });
    }

    function clearSourceHighlights() {
        windowLayer.querySelectorAll(".quote-block.is-highlighted").forEach(function (el) {
            el.classList.remove("is-highlighted");
        });
    }

    function openSourcesWindow(focusSourceId) {
        const vw = window.innerWidth;
        const win = createFloatingWindow({
            key: "utility:sources",
            domId: "win-sources",
            title: "Primary Sources & Citations",
            noteStyle: "sticky-note",
            extraClass: "sources-window",
            widthEstimate: 505,
            position: {
                left: Math.max(12, vw - 525),
                top: 66
            },
            onClose: function () {
                clearSourceHighlights();
            },
            buildBody: function (body) {
                const intro = document.createElement("div");
                intro.className = "sources-intro";
                intro.textContent = "Hover over any source below to highlight its matching quotes in open notes. Click a source to open the archive page.";
                body.appendChild(intro);

                const list = document.createElement("div");
                list.className = "sources-list";

                config.sources.forEach(function (src) {
                    const link = document.createElement("a");
                    link.className = "source-item";
                    link.href = src.url;
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                    link.dataset.sourceId = src.id;

                    const top = document.createElement("div");
                    top.className = "source-item-top";

                    const code = document.createElement("span");
                    code.className = "source-code";
                    code.textContent = src.code + " · " + src.author;

                    const year = document.createElement("span");
                    year.className = "source-year";
                    year.textContent = src.year;

                    top.appendChild(code);
                    top.appendChild(year);

                    const title = document.createElement("div");
                    title.className = "source-title";
                    title.textContent = src.title;

                    const urlText = document.createElement("div");
                    urlText.className = "source-meta";
                    urlText.textContent = src.url;

                    link.appendChild(top);
                    link.appendChild(title);
                    link.appendChild(urlText);

                    link.addEventListener("mouseenter", function () {
                        highlightSource(src.id);
                    });
                    link.addEventListener("mouseleave", function () {
                        clearSourceHighlights();
                    });
                    link.addEventListener("focus", function () {
                        highlightSource(src.id);
                    });
                    link.addEventListener("blur", function () {
                        clearSourceHighlights();
                    });

                    list.appendChild(link);
                });

                body.appendChild(list);
            }
        });

        if (focusSourceId && win) {
            win.querySelectorAll(".source-item").forEach(function (item) {
                const match = item.dataset.sourceId === focusSourceId;
                item.classList.toggle("is-selected", match);
                if (match) {
                    item.scrollIntoView({ block: "nearest" });
                }
            });
            highlightSource(focusSourceId);
        }
    }

    function appendRemoteHintToHelpBody(bodyEl) {
        if (!state.remoteEntry || typeof state.remoteEntry.readme_hint !== "string" || !state.remoteEntry.readme_hint.trim()) {
            return;
        }
        if (bodyEl.querySelector(".remote-readme-line")) {
            return;
        }
        const hintEl = document.createElement("div");
        hintEl.className = "doc-callout remote-readme-line";
        hintEl.textContent = state.remoteEntry.readme_hint;
        bodyEl.appendChild(hintEl);
    }

    function openHelpWindow() {
        createFloatingWindow({
            key: "utility:help",
            domId: "win-help",
            title: "Field Guide & Map Legend",
            noteStyle: "sticky-note",
            widthEstimate: 450,
            buildBody: function (body) {
                const list = document.createElement("ul");
                list.className = "help-list";

                const instructions = [
                    { key: "PAN", text: "Click and drag across the pinboard to move around the paper map." },
                    { key: "ZOOM", text: "Use the mouse wheel or the bottom-right +, -, and FIT buttons to inspect orbital rings." },
                    { key: "PINS", text: "Click any red map pin to unroll a taped field note with NASA/JPL photos and primary-source quotes." },
                    { key: "DRAG", text: "Grab a note header to peel off its tape and reposition it anywhere on the board." },
                    { key: "TIMELINE", text: "Slide the bottom Mission Flight Timeline or click a milestone tab to track Voyager 1 along its path." },
                    { key: "SOURCES", text: "Open Sources and hover any citation to highlight matching verbatim passages across all pinned notes." }
                ];

                instructions.forEach(function (item) {
                    const li = document.createElement("li");
                    const k = document.createElement("span");
                    k.className = "help-key";
                    k.textContent = item.key;
                    li.appendChild(k);
                    li.appendChild(document.createTextNode(item.text));
                    list.appendChild(li);
                });

                body.appendChild(list);
                appendRemoteHintToHelpBody(body);
            }
        });
    }

    function closeAllWindows() {
        if (state.openWindows.size > 0) {
            playPaperCloseSound();
        } else {
            playClickSound();
        }
        clearSourceHighlights();
        state.openWindows.forEach(function (win) {
            win.remove();
        });
        state.openWindows.clear();
        state.offsetStep = 0;
    }

    function createJuiceSvgFallback() {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 180 230");
        svg.setAttribute("class", "doc-sticker-img");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", "Mango Juice 125 mL carton");

        const g = document.createElementNS(ns, "g");
        g.setAttribute("stroke-linecap", "round");
        g.setAttribute("stroke-linejoin", "round");

        const els = [
            { tag: "polygon", attrs: { points: "36,24 62,12 142,20 144,205 114,222 32,206", fill: "#ffffff", stroke: "#ffffff", "stroke-width": "7" } },
            { tag: "polygon", attrs: { points: "40,26 64,15 138,23 114,35", fill: "#a3e635", stroke: "#1f2937", "stroke-width": "1.2" } },
            { tag: "line", attrs: { x1: "52", y1: "21", x2: "123", y2: "28", stroke: "#1f2937", "stroke-width": "1.6" } },
            { tag: "ellipse", attrs: { cx: "122", cy: "23", rx: "6", ry: "3", fill: "#ffffff", stroke: "#84cc16", "stroke-width": "1" } },
            { tag: "polygon", attrs: { points: "36,28 114,36 114,218 36,204", fill: "#ffffff" } },
            { tag: "polygon", attrs: { points: "36,174 114,188 114,218 36,204", fill: "#a3e635" } },
            { tag: "polygon", attrs: { points: "114,36 140,24 140,204 114,218", fill: "#f59e0b" } },
            { tag: "path", attrs: { d: "M115,44 Q126,38 138,44 M115,62 Q126,56 138,62 M115,172 Q126,166 138,172 M115,190 Q126,184 138,190", fill: "none", stroke: "#fde047", "stroke-width": "2.4" } },
            { tag: "polygon", attrs: { points: "118,62 136,54 136,164 118,173", fill: "#f3f4f6", stroke: "#6b7280", "stroke-width": "2.2" } },
            { tag: "polygon", attrs: { points: "118,62 136,54 136,72 118,80", fill: "#9ca3af" } },
            { tag: "path", attrs: { d: "M121,88 L133,82 M121,98 L133,92 M121,108 L133,102 M121,118 L133,112 M121,128 L133,122 M121,138 L133,132 M121,148 L133,142", stroke: "#374151", "stroke-width": "1.6" } },
            { tag: "path", attrs: { d: "M42,155 C34,132 45,108 72,110 C96,112 110,136 105,164 C96,174 52,170 42,155 Z", fill: "#dc2626" } },
            { tag: "path", attrs: { d: "M76,112 C90,126 88,154 68,166 L54,162 C64,142 64,122 76,112 Z", fill: "#facc15" } },
            { tag: "path", attrs: { d: "M66,112 C78,96 98,94 111,103 C97,114 82,115 66,112 Z", fill: "#3f6212" } },
            { tag: "path", attrs: { d: "M72,113 C86,102 104,105 112,117 C98,124 83,120 72,113 Z", fill: "#4d7c0f" } },
            { tag: "line", attrs: { x1: "72", y1: "110", x2: "105", y2: "104", stroke: "#bef264", "stroke-width": "1.5" } },
            { tag: "polygon", attrs: { points: "44,162 110,173 108,186 43,174", fill: "#facc15" } },
            { tag: "path", attrs: { d: "M44,86 Q50,80 56,86 Q62,92 68,86", fill: "none", stroke: "#a3e635", "stroke-width": "2.4" } }
        ];

        els.forEach(function (item) {
            const node = document.createElementNS(ns, item.tag);
            Object.keys(item.attrs).forEach(function (k) {
                node.setAttribute(k, item.attrs[k]);
            });
            g.appendChild(node);
        });

        const texts = [
            { x: "83", y: "50", text: "100%", fill: "#84cc16", size: "15", weight: "700" },
            { x: "83", y: "62", text: "juice", fill: "#84cc16", size: "12", weight: "700" },
            { x: "44", y: "74", text: "mango", fill: "#f59e0b", size: "19", weight: "700" },
            { x: "48", y: "88", text: "juice", fill: "#f59e0b", size: "17", weight: "700" },
            { x: "66", y: "200", text: "125 mL", fill: "#ffffff", size: "15", weight: "700" }
        ];

        texts.forEach(function (t) {
            const el = document.createElementNS(ns, "text");
            el.setAttribute("x", t.x);
            el.setAttribute("y", t.y);
            el.setAttribute("fill", t.fill);
            el.setAttribute("font-family", "Caveat, cursive, sans-serif");
            el.setAttribute("font-size", t.size);
            el.setAttribute("font-weight", t.weight);
            el.textContent = t.text;
            g.appendChild(el);
        });

        svg.appendChild(g);
        return svg;
    }

    function createJuiceSticker() {
        const wrap = document.createElement("div");
        wrap.className = "doc-sticker-wrap";

        const img = document.createElement("img");
        img.className = "doc-sticker-img";
        img.src = "mango-juice.png";
        img.alt = "Mango Juice 125 mL";
        img.addEventListener("error", function () {
            img.replaceWith(createJuiceSvgFallback());
        });

        wrap.appendChild(img);
        return wrap;
    }

    function getRemoteMinPlaces(entry) {
        const n = Number(entry.min_places);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }

    function updateRemoteProgressUi() {
        if (!state.remoteEntry || !state.remoteUi) {
            return;
        }
        const entry = state.remoteEntry;
        const minReq = getRemoteMinPlaces(entry);
        const count = state.visited.size;
        const ready = count >= minReq;

        if (ready) {
            state.remoteUi.statusEl.hidden = true;
            state.remoteUi.triggerBtn.textContent = "You've Got Mail";
            state.remoteUi.triggerBtn.classList.add("util-btn-gold");
            if (!state.remoteWasUnlocked) {
                state.remoteWasUnlocked = true;
                playUnlockChime();
            }
        } else {
            state.remoteUi.statusEl.hidden = false;
            state.remoteUi.statusEl.textContent = "Visited: " + count + " / " + minReq;
            state.remoteUi.triggerBtn.textContent = "Letter";
            state.remoteUi.triggerBtn.classList.remove("util-btn-gold");
        }

        const lockedWin = state.openWindows.get("remote:locked");
        if (lockedWin) {
            if (ready) {
                lockedWin.remove();
                state.openWindows.delete("remote:locked");
                openRemoteDocumentWindow(entry);
            } else {
                const countNode = lockedWin.querySelector(".remote-progress-count");
                const fillNode = lockedWin.querySelector(".doc-progress-fill");
                if (countNode) {
                    countNode.textContent = "Visited: " + count + " / " + minReq;
                }
                if (fillNode && minReq > 0) {
                    fillNode.style.width = Math.min(100, Math.round((count / minReq) * 100)) + "%";
                }
            }
        }
    }

    function openRemoteLockedDialog(entry) {
        const minReq = getRemoteMinPlaces(entry);
        const count = state.visited.size;
        createFloatingWindow({
            key: "remote:locked",
            title: "Letter",
            noteStyle: "sticky-note",
            widthEstimate: 420,
            buildBody: function (body) {
                const counter = document.createElement("div");
                counter.className = "meta-value remote-progress-count";
                counter.textContent = "Visited: " + count + " / " + minReq;
                body.appendChild(counter);

                const bar = document.createElement("div");
                bar.className = "doc-progress-bar";
                const fill = document.createElement("div");
                fill.className = "doc-progress-fill";
                fill.style.width = (minReq > 0 ? Math.min(100, Math.round((count / minReq) * 100)) : 0) + "%";
                bar.appendChild(fill);
                body.appendChild(bar);

                if (typeof entry.readme_hint === "string" && entry.readme_hint) {
                    const hint = document.createElement("div");
                    hint.className = "doc-callout";
                    hint.textContent = entry.readme_hint;
                    body.appendChild(hint);
                }
            }
        });
    }

    function openRemoteDocumentWindow(entry) {
        createFloatingWindow({
            key: "remote:doc",
            domId: "win-note",
            title: "Letter",
            noteStyle: "letter-note",
            widthEstimate: 495,
            buildBody: function (body) {
                const sheet = document.createElement("div");
                sheet.className = "doc-sheet";

                const greetingEl = document.createElement("h2");
                greetingEl.className = "doc-greeting";
                greetingEl.textContent = entry.greeting;
                sheet.appendChild(greetingEl);

                entry.paragraphs.forEach(function (paraText) {
                    if (typeof paraText === "string") {
                        const p = document.createElement("p");
                        p.className = "doc-paragraph";
                        p.textContent = paraText;
                        sheet.appendChild(p);
                    }
                });

                const footerRow = document.createElement("div");
                footerRow.className = "doc-footer-row";

                if (typeof entry.signoff === "string" && entry.signoff) {
                    const signoffEl = document.createElement("div");
                    signoffEl.className = "doc-signoff";
                    signoffEl.textContent = entry.signoff;
                    footerRow.appendChild(signoffEl);
                } else {
                    footerRow.appendChild(document.createElement("div"));
                }

                footerRow.appendChild(createJuiceSticker());
                sheet.appendChild(footerRow);

                body.appendChild(sheet);
            }
        });
    }

    function activateRemoteEntry(entry) {
        if (state.remoteEntry) {
            return;
        }
        state.remoteEntry = entry;

        const statusEl = document.createElement("span");
        statusEl.className = "toolbar-aux-status";

        const triggerBtn = document.createElement("button");
        triggerBtn.type = "button";
        triggerBtn.className = "util-btn";
        triggerBtn.textContent = "Letter";

        triggerBtn.addEventListener("click", function () {
            const minReq = getRemoteMinPlaces(entry);
            if (state.visited.size >= minReq) {
                const lockedWin = state.openWindows.get("remote:locked");
                if (lockedWin) {
                    lockedWin.remove();
                    state.openWindows.delete("remote:locked");
                }
                openRemoteDocumentWindow(entry);
            } else {
                openRemoteLockedDialog(entry);
            }
        });

        barActions.appendChild(statusEl);
        barActions.appendChild(triggerBtn);
        state.remoteUi = { statusEl: statusEl, triggerBtn: triggerBtn };
        updateRemoteProgressUi();

        const helpWin = state.openWindows.get("utility:help");
        if (helpWin) {
            const helpBody = helpWin.querySelector(".window-body");
            if (helpBody) {
                appendRemoteHintToHelpBody(helpBody);
            }
        }
    }

    async function checkRemoteEntries() {
        if (!window.location.search) {
            return;
        }
        const params = new URLSearchParams(window.location.search);
        const tokens = [];
        const seen = new Set();

        params.forEach(function (value, key) {
            const k = key.trim();
            const v = value.trim();
            if (k && !seen.has(k)) {
                seen.add(k);
                tokens.push(k);
            }
            if (v && !seen.has(v)) {
                seen.add(v);
                tokens.push(v);
            }
        });

        if (tokens.length === 0) {
            return;
        }

        const endpoint = config.remote && config.remote.endpoint;
        const remoteId = config.remote && config.remote.id;
        if (!endpoint || !remoteId) {
            return;
        }

        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            try {
                const response = await fetch(endpoint + encodeURIComponent(token), {
                    method: "GET",
                    headers: { Accept: "application/json" }
                });
                if (!response.ok) {
                    continue;
                }
                const raw = await response.json();
                let payload = raw && raw.data !== undefined ? raw.data : raw;
                if (typeof payload === "string") {
                    try {
                        payload = JSON.parse(payload);
                    } catch (_parseErr) {
                        continue;
                    }
                }
                if (!payload || typeof payload !== "object") {
                    continue;
                }
                const entry = payload[remoteId];
                if (
                    entry &&
                    typeof entry === "object" &&
                    typeof entry.title === "string" &&
                    typeof entry.greeting === "string" &&
                    Array.isArray(entry.paragraphs)
                ) {
                    activateRemoteEntry(entry);
                    return;
                }
            } catch (_err) {
            }
        }
    }

    function bindCanvasEvents() {
        viewport.addEventListener("pointerdown", function (e) {
            if (e.target.closest(".floating-window") || e.target.closest("#zoom-controls") || e.target.closest(".trajectory-node")) {
                return;
            }
            state.panning = true;
            state.panStartX = e.clientX;
            state.panStartY = e.clientY;
            state.panOriginX = state.tx;
            state.panOriginY = state.ty;
            viewport.classList.add("is-panning");
            viewport.setPointerCapture(e.pointerId);
        });

        viewport.addEventListener("pointermove", function (e) {
            if (!state.panning) {
                return;
            }
            state.tx = state.panOriginX + (e.clientX - state.panStartX);
            state.ty = state.panOriginY + (e.clientY - state.panStartY);
            applyTransform();
        });

        viewport.addEventListener("pointerup", function (e) {
            if (!state.panning) {
                return;
            }
            state.panning = false;
            viewport.classList.remove("is-panning");
            try {
                viewport.releasePointerCapture(e.pointerId);
            } catch (_err) {
            }
        });

        viewport.addEventListener("wheel", function (e) {
            if (e.target.closest(".floating-window")) {
                return;
            }
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
            zoomAtPoint(factor, e.clientX, e.clientY);
        }, { passive: false });
    }

    function bindControlEvents() {
        document.getElementById("btn-reset").addEventListener("click", function () {
            playClickSound();
            fitChartToViewport();
        });
        document.getElementById("btn-close-all").addEventListener("click", closeAllWindows);
        document.getElementById("btn-sources").addEventListener("click", function () {
            openSourcesWindow(null);
        });
        document.getElementById("btn-help").addEventListener("click", openHelpWindow);

        btnSound.addEventListener("click", function () {
            state.soundEnabled = !state.soundEnabled;
            btnSound.textContent = state.soundEnabled ? "Sound: On" : "Sound: Off";
            btnSound.setAttribute("aria-pressed", state.soundEnabled ? "true" : "false");
            btnSound.classList.toggle("util-btn-muted", !state.soundEnabled);
            if (state.soundEnabled) {
                playClickSound();
            }
        });

        document.getElementById("btn-zoom-in").addEventListener("click", function () {
            playClickSound();
            zoomAtPoint(1.2, window.innerWidth / 2, window.innerHeight / 2);
        });
        document.getElementById("btn-zoom-out").addEventListener("click", function () {
            playClickSound();
            zoomAtPoint(1 / 1.2, window.innerWidth / 2, window.innerHeight / 2);
        });
        document.getElementById("btn-zoom-fit").addEventListener("click", function () {
            playClickSound();
            fitChartToViewport();
        });

        timelineRange.addEventListener("input", function () {
            const frac = Number(timelineRange.value) / 1000;
            updateProbeAtFraction(frac);
        });

        window.addEventListener("resize", fitChartToViewport);
    }

    function init() {
        computePathFractions();
        renderTrajectoryNodes();
        renderTimelineStops();
        bindCanvasEvents();
        bindControlEvents();
        fitChartToViewport();
        updateProbeAtFraction(0);
        checkRemoteEntries();
    }

    init();
})();