/**
 * app.js — Main application controller.
 *
 * Wires the UI controls, the algorithm generator, and the visualizer
 * together. Manages animation state (idle/running/paused/finished)
 * via requestAnimationFrame for smooth playback.
 */

(() => {
    'use strict';

    // ---- DOM References ----------------------------------------------------
    const $ = id => document.getElementById(id);
    const algorithmSelect = $('algorithmSelect');
    const sizeSlider      = $('sizeSlider');
    const sizeValue       = $('sizeValue');
    const speedSlider     = $('speedSlider');
    const speedValue      = $('speedValue');
    const startBtn        = $('startBtn');
    const pauseBtn        = $('pauseBtn');
    const stepBtn         = $('stepBtn');
    const resetBtn        = $('resetBtn');
    const shuffleBtn      = $('shuffleBtn');
    const statusLabel     = $('statusLabel');
    const statAlgorithm   = $('statAlgorithm');
    const statComplexity  = $('statComplexity');
    const statComparisons = $('statComparisons');
    const statSwaps       = $('statSwaps');
    const statAccesses    = $('statAccesses');
    const statElapsed     = $('statElapsed');
    const algoDescription = $('algoDescription');

    // ---- State -------------------------------------------------------------
    const visualizer = new ArrayVisualizer('visualizer');
    let originalData = [];
    let workingData  = [];
    let generator    = null;
    let animFrameId  = null;
    let lastStepTime = 0;
    let stats        = { comparisons: 0, swaps: 0, accesses: 0 };
    let runStartTime = 0;
    let elapsedAccum = 0;
    let sortedSet    = new Set();
    let highlightedIndices = [];

    const State = { IDLE: 'idle', RUNNING: 'running', PAUSED: 'paused', FINISHED: 'finished' };
    let state = State.IDLE;

    // ---- Initialization ----------------------------------------------------
    function init() {
        generateData();
        updateAlgorithmInfo();
        wireEvents();
        updateButtons();
    }

    function wireEvents() {
        startBtn.addEventListener('click', onStart);
        pauseBtn.addEventListener('click', onPauseResume);
        stepBtn.addEventListener('click', onStep);
        resetBtn.addEventListener('click', onReset);
        shuffleBtn.addEventListener('click', onShuffle);
        algorithmSelect.addEventListener('change', onAlgorithmChange);
        sizeSlider.addEventListener('input', onSizeChange);
        speedSlider.addEventListener('input', () => {
            speedValue.textContent = speedSlider.value;
        });
    }

    // ---- Data generation ---------------------------------------------------
    function generateData() {
        const size = parseInt(sizeSlider.value);
        originalData = [];
        for (let i = 0; i < size; i++) {
            originalData.push(Math.floor(Math.random() * 95) + 5);
        }
        workingData = [...originalData];
        visualizer.setData(workingData);
        resetStats();
        sortedSet.clear();
        highlightedIndices = [];
    }

    // ---- Controls ----------------------------------------------------------
    function onStart() {
        if (state === State.RUNNING) return;

        if (state === State.IDLE || state === State.FINISHED) {
            resetStats();
            sortedSet.clear();
            highlightedIndices = [];
            workingData = [...originalData];
            visualizer.setData(workingData);
            const algoKey = algorithmSelect.value;
            const algo = Algorithms.get(algoKey);
            generator = algo.generator(workingData);
            elapsedAccum = 0;
        }

        state = State.RUNNING;
        runStartTime = performance.now();
        statusLabel.textContent = 'Running…';
        updateButtons();
        lastStepTime = performance.now();
        animFrameId = requestAnimationFrame(animLoop);
    }

    function onPauseResume() {
        if (state === State.RUNNING) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
            elapsedAccum += performance.now() - runStartTime;
            state = State.PAUSED;
            statusLabel.textContent = 'Paused';
        } else if (state === State.PAUSED) {
            state = State.RUNNING;
            runStartTime = performance.now();
            statusLabel.textContent = 'Running…';
            lastStepTime = performance.now();
            animFrameId = requestAnimationFrame(animLoop);
        }
        updateButtons();
    }

    function onStep() {
        if (state === State.FINISHED) return;

        if (state === State.IDLE) {
            resetStats();
            sortedSet.clear();
            highlightedIndices = [];
            workingData = [...originalData];
            visualizer.setData(workingData);
            const algoKey = algorithmSelect.value;
            const algo = Algorithms.get(algoKey);
            generator = algo.generator(workingData);
            elapsedAccum = 0;
            state = State.PAUSED;
            statusLabel.textContent = 'Stepping…';
            updateButtons();
        }

        playOneStep();
    }

    function onReset() {
        stopAnimation();
        workingData = [...originalData];
        visualizer.setData(workingData);
        resetStats();
        sortedSet.clear();
        highlightedIndices = [];
        state = State.IDLE;
        statusLabel.textContent = 'Ready';
        updateButtons();
    }

    function onShuffle() {
        stopAnimation();
        generateData();
        state = State.IDLE;
        statusLabel.textContent = 'Ready';
        updateButtons();
    }

    function onSizeChange() {
        sizeValue.textContent = sizeSlider.value;
        stopAnimation();
        generateData();
        state = State.IDLE;
        statusLabel.textContent = 'Ready';
        updateButtons();
    }

    function onAlgorithmChange() {
        stopAnimation();
        workingData = [...originalData];
        visualizer.setData(workingData);
        resetStats();
        sortedSet.clear();
        highlightedIndices = [];
        state = State.IDLE;
        statusLabel.textContent = 'Ready';
        updateAlgorithmInfo();
        updateButtons();
    }

    // ---- Animation loop ----------------------------------------------------
    function animLoop(timestamp) {
        if (state !== State.RUNNING) return;

        const delay = getStepDelay();
        if (timestamp - lastStepTime >= delay) {
            // Play multiple steps per frame at high speed
            const stepsPerFrame = Math.max(1, Math.floor(1 / (delay / 16)));
            for (let s = 0; s < stepsPerFrame; s++) {
                const done = playOneStep();
                if (done) return;
            }
            lastStepTime = timestamp;
        }

        // Update elapsed time display
        const elapsed = elapsedAccum + (performance.now() - runStartTime);
        statElapsed.textContent = `${Math.round(elapsed)} ms`;

        animFrameId = requestAnimationFrame(animLoop);
    }

    /**
     * Plays a single step from the generator.
     * @returns {boolean} true if the algorithm has finished.
     */
    function playOneStep() {
        // Clear previous transient highlights
        for (const idx of highlightedIndices) {
            if (sortedSet.has(idx)) {
                visualizer.setBarState(idx, 'sorted');
            } else {
                visualizer.setBarState(idx, 'normal');
            }
        }
        highlightedIndices = [];

        if (!generator) { finish(); return true; }

        const result = generator.next();
        if (result.done) { finish(); return true; }

        const step = result.value;
        switch (step.type) {
            case 'compare':
                stats.comparisons++;
                stats.accesses += 2;
                highlight(step.indices, 'comparing');
                break;

            case 'swap':
                stats.swaps++;
                stats.accesses += 4; // 2 reads + 2 writes
                visualizer.swap(step.indices[0], step.indices[1]);
                highlight(step.indices, 'swapping');
                break;

            case 'set':
                stats.accesses += 1;
                visualizer.setValue(step.indices[0], step.values[0]);
                highlight(step.indices, 'swapping');
                break;

            case 'pivot':
                highlight(step.indices, 'pivot');
                break;

            case 'sorted':
                for (const idx of step.indices) {
                    sortedSet.add(idx);
                    visualizer.setBarState(idx, 'sorted');
                }
                break;
        }

        updateStatsDisplay();
        return false;
    }

    function highlight(indices, cssClass) {
        for (const idx of indices) {
            if (sortedSet.has(idx)) continue;
            visualizer.setBarState(idx, cssClass);
            highlightedIndices.push(idx);
        }
    }

    function finish() {
        stopAnimation();
        visualizer.markAllSorted();
        const elapsed = elapsedAccum + (state === State.RUNNING ? performance.now() - runStartTime : 0);
        statElapsed.textContent = `${Math.round(elapsed)} ms`;
        state = State.FINISHED;
        statusLabel.textContent = 'Done ✓';
        updateButtons();
    }

    function stopAnimation() {
        if (animFrameId) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
        }
        if (state === State.RUNNING) {
            elapsedAccum += performance.now() - runStartTime;
        }
    }

    // ---- Speed mapping -----------------------------------------------------
    /**
     * Maps speedSlider (1..100) to delay between steps in ms.
     * 1   = 300ms (slow)
     * 50  = ~20ms (medium)
     * 100 = 0ms   (as fast as possible, multiple steps per frame)
     */
    function getStepDelay() {
        const v = parseInt(speedSlider.value);
        if (v >= 95) return 0;
        return Math.max(0, 300 - (v * 3));
    }

    // ---- Stats -------------------------------------------------------------
    function resetStats() {
        stats = { comparisons: 0, swaps: 0, accesses: 0 };
        elapsedAccum = 0;
        updateStatsDisplay();
        statElapsed.textContent = '0 ms';
    }

    function updateStatsDisplay() {
        statComparisons.textContent = stats.comparisons.toLocaleString();
        statSwaps.textContent = stats.swaps.toLocaleString();
        statAccesses.textContent = stats.accesses.toLocaleString();
    }

    function updateAlgorithmInfo() {
        const algo = Algorithms.get(algorithmSelect.value);
        statAlgorithm.textContent = algo.name;
        statComplexity.textContent = algo.complexity;
        algoDescription.textContent = algo.description;
    }

    // ---- Button state management -------------------------------------------
    function updateButtons() {
        switch (state) {
            case State.IDLE:
                startBtn.disabled = false;
                pauseBtn.disabled = true;
                pauseBtn.textContent = '⏸ Pause';
                stepBtn.disabled = false;
                resetBtn.disabled = true;
                shuffleBtn.disabled = false;
                sizeSlider.disabled = false;
                algorithmSelect.disabled = false;
                break;

            case State.RUNNING:
                startBtn.disabled = true;
                pauseBtn.disabled = false;
                pauseBtn.textContent = '⏸ Pause';
                stepBtn.disabled = true;
                resetBtn.disabled = false;
                shuffleBtn.disabled = true;
                sizeSlider.disabled = true;
                algorithmSelect.disabled = true;
                break;

            case State.PAUSED:
                startBtn.disabled = false;
                startBtn.textContent = '▶ Resume';
                pauseBtn.disabled = true;
                stepBtn.disabled = false;
                resetBtn.disabled = false;
                shuffleBtn.disabled = true;
                sizeSlider.disabled = true;
                algorithmSelect.disabled = true;
                break;

            case State.FINISHED:
                startBtn.disabled = false;
                startBtn.textContent = '▶ Start';
                pauseBtn.disabled = true;
                pauseBtn.textContent = '⏸ Pause';
                stepBtn.disabled = true;
                resetBtn.disabled = false;
                shuffleBtn.disabled = false;
                sizeSlider.disabled = false;
                algorithmSelect.disabled = false;
                break;
        }

        // Reset start button text when appropriate
        if (state === State.IDLE || state === State.FINISHED) {
            startBtn.textContent = '▶ Start';
        }
    }

    // ---- Boot --------------------------------------------------------------
    init();
})();
