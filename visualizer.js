/**
 * visualizer.js — Renders the array as vertical bars in the DOM.
 *
 * Manages bar creation, height updates, and color state transitions.
 * All DOM manipulation is isolated here to keep other modules clean.
 */

class ArrayVisualizer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.bars = [];
        this.values = [];
        this.maxValue = 1;
    }

    /**
     * Replaces the displayed data and rebuilds all bar elements.
     * @param {number[]} data - Array of positive integers to visualize.
     */
    setData(data) {
        this.values = [...data];
        this.maxValue = Math.max(...data, 1);
        this.rebuild();
    }

    /** Recreates all bar DOM elements from scratch. */
    rebuild() {
        this.container.innerHTML = '';
        this.bars = [];
        const showLabels = this.values.length <= 50;

        for (let i = 0; i < this.values.length; i++) {
            const bar = document.createElement('div');
            bar.className = 'bar normal';
            bar.style.height = this.heightPercent(this.values[i]);

            if (showLabels) {
                const label = document.createElement('span');
                label.className = 'bar-label';
                label.textContent = this.values[i];
                bar.appendChild(label);
            }

            this.container.appendChild(bar);
            this.bars.push(bar);
        }
    }

    /** Swaps the heights/values of two bars visually. */
    swap(i, j) {
        // Swap internal values
        [this.values[i], this.values[j]] = [this.values[j], this.values[i]];
        // Update DOM
        this.bars[i].style.height = this.heightPercent(this.values[i]);
        this.bars[j].style.height = this.heightPercent(this.values[j]);
        // Update labels if present
        this.updateLabel(i);
        this.updateLabel(j);
    }

    /** Sets a single bar's value. */
    setValue(index, value) {
        this.values[index] = value;
        this.bars[index].style.height = this.heightPercent(value);
        this.updateLabel(index);
    }

    /** Sets the CSS class (color state) of a bar. */
    setBarState(index, state) {
        if (index < 0 || index >= this.bars.length) return;
        this.bars[index].className = `bar ${state}`;
    }

    /** Resets all bars to 'normal' state. */
    resetAllStates() {
        for (const bar of this.bars) {
            bar.className = 'bar normal';
        }
    }

    /** Marks all bars as sorted (green). */
    markAllSorted() {
        for (const bar of this.bars) {
            bar.className = 'bar sorted';
        }
    }

    /** Highlights specific indices with a given state, resetting others. */
    highlightIndices(indices, state) {
        for (const idx of indices) {
            if (idx >= 0 && idx < this.bars.length) {
                this.bars[idx].className = `bar ${state}`;
            }
        }
    }

    // ---- Helpers -----------------------------------------------------------

    heightPercent(value) {
        return `${(value / this.maxValue) * 100}%`;
    }

    updateLabel(index) {
        const bar = this.bars[index];
        const label = bar.querySelector('.bar-label');
        if (label) {
            label.textContent = this.values[index];
        }
    }

    get size() {
        return this.values.length;
    }
}
