/**
 * algorithms.js — Pure sorting algorithm implementations.
 *
 * Each algorithm is a generator function that yields step objects:
 *   { type: 'compare' | 'swap' | 'set' | 'pivot' | 'sorted', indices: [...], values?: [...] }
 *
 * Using generators lets the visualizer pause/resume/step through
 * the algorithm without any threading or async complexity.
 */

const Algorithms = (() => {

    // ---- Bubble Sort -------------------------------------------------------
    function* bubbleSort(arr) {
        const n = arr.length;
        for (let i = 0; i < n - 1; i++) {
            let swapped = false;
            for (let j = 0; j < n - 1 - i; j++) {
                yield { type: 'compare', indices: [j, j + 1] };
                if (arr[j] > arr[j + 1]) {
                    [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
                    yield { type: 'swap', indices: [j, j + 1] };
                    swapped = true;
                }
            }
            yield { type: 'sorted', indices: [n - 1 - i] };
            if (!swapped) {
                for (let k = n - 2 - i; k >= 0; k--) {
                    yield { type: 'sorted', indices: [k] };
                }
                return;
            }
        }
        yield { type: 'sorted', indices: [0] };
    }

    // ---- Selection Sort ----------------------------------------------------
    function* selectionSort(arr) {
        const n = arr.length;
        for (let i = 0; i < n - 1; i++) {
            let minIdx = i;
            yield { type: 'pivot', indices: [minIdx] };
            for (let j = i + 1; j < n; j++) {
                yield { type: 'compare', indices: [j, minIdx] };
                if (arr[j] < arr[minIdx]) {
                    minIdx = j;
                    yield { type: 'pivot', indices: [minIdx] };
                }
            }
            if (minIdx !== i) {
                [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
                yield { type: 'swap', indices: [i, minIdx] };
            }
            yield { type: 'sorted', indices: [i] };
        }
        yield { type: 'sorted', indices: [arr.length - 1] };
    }

    // ---- Insertion Sort ----------------------------------------------------
    function* insertionSort(arr) {
        const n = arr.length;
        yield { type: 'sorted', indices: [0] };
        for (let i = 1; i < n; i++) {
            let key = arr[i];
            yield { type: 'pivot', indices: [i] };
            let j = i - 1;
            while (j >= 0) {
                yield { type: 'compare', indices: [j, j + 1] };
                if (arr[j] > key) {
                    arr[j + 1] = arr[j];
                    yield { type: 'set', indices: [j + 1], values: [arr[j + 1]] };
                    j--;
                } else {
                    break;
                }
            }
            arr[j + 1] = key;
            yield { type: 'set', indices: [j + 1], values: [key] };
            // Mark everything up to i as sorted (visual feedback)
            for (let k = 0; k <= i; k++) {
                yield { type: 'sorted', indices: [k] };
            }
        }
    }

    // ---- Merge Sort --------------------------------------------------------
    function* mergeSort(arr) {
        yield* mergeSortHelper(arr, 0, arr.length - 1);
        for (let i = 0; i < arr.length; i++) {
            yield { type: 'sorted', indices: [i] };
        }
    }

    function* mergeSortHelper(arr, left, right) {
        if (left >= right) return;
        const mid = Math.floor((left + right) / 2);
        yield* mergeSortHelper(arr, left, mid);
        yield* mergeSortHelper(arr, mid + 1, right);
        yield* merge(arr, left, mid, right);
    }

    function* merge(arr, left, mid, right) {
        const leftArr = arr.slice(left, mid + 1);
        const rightArr = arr.slice(mid + 1, right + 1);
        let i = 0, j = 0, k = left;

        while (i < leftArr.length && j < rightArr.length) {
            yield { type: 'compare', indices: [left + i, mid + 1 + j] };
            if (leftArr[i] <= rightArr[j]) {
                arr[k] = leftArr[i];
                yield { type: 'set', indices: [k], values: [leftArr[i]] };
                i++;
            } else {
                arr[k] = rightArr[j];
                yield { type: 'set', indices: [k], values: [rightArr[j]] };
                j++;
            }
            k++;
        }
        while (i < leftArr.length) {
            arr[k] = leftArr[i];
            yield { type: 'set', indices: [k], values: [leftArr[i]] };
            i++; k++;
        }
        while (j < rightArr.length) {
            arr[k] = rightArr[j];
            yield { type: 'set', indices: [k], values: [rightArr[j]] };
            j++; k++;
        }
    }

    // ---- Quick Sort --------------------------------------------------------
    function* quickSort(arr) {
        yield* quickSortHelper(arr, 0, arr.length - 1);
        for (let i = 0; i < arr.length; i++) {
            yield { type: 'sorted', indices: [i] };
        }
    }

    function* quickSortHelper(arr, low, high) {
        if (low < high) {
            const pivotIdx = yield* partition(arr, low, high);
            yield { type: 'sorted', indices: [pivotIdx] };
            yield* quickSortHelper(arr, low, pivotIdx - 1);
            yield* quickSortHelper(arr, pivotIdx + 1, high);
        } else if (low === high) {
            yield { type: 'sorted', indices: [low] };
        }
    }

    function* partition(arr, low, high) {
        const pivot = arr[high];
        yield { type: 'pivot', indices: [high] };
        let i = low - 1;
        for (let j = low; j < high; j++) {
            yield { type: 'compare', indices: [j, high] };
            if (arr[j] <= pivot) {
                i++;
                if (i !== j) {
                    [arr[i], arr[j]] = [arr[j], arr[i]];
                    yield { type: 'swap', indices: [i, j] };
                }
            }
        }
        if (i + 1 !== high) {
            [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
            yield { type: 'swap', indices: [i + 1, high] };
        }
        return i + 1;
    }

    // ---- Heap Sort ---------------------------------------------------------
    function* heapSort(arr) {
        const n = arr.length;

        // Build max heap
        for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
            yield* heapify(arr, n, i);
        }

        // Extract elements from heap one by one
        for (let i = n - 1; i > 0; i--) {
            [arr[0], arr[i]] = [arr[i], arr[0]];
            yield { type: 'swap', indices: [0, i] };
            yield { type: 'sorted', indices: [i] };
            yield* heapify(arr, i, 0);
        }
        yield { type: 'sorted', indices: [0] };
    }

    function* heapify(arr, n, i) {
        let largest = i;
        const left = 2 * i + 1;
        const right = 2 * i + 2;

        if (left < n) {
            yield { type: 'compare', indices: [left, largest] };
            if (arr[left] > arr[largest]) {
                largest = left;
            }
        }
        if (right < n) {
            yield { type: 'compare', indices: [right, largest] };
            if (arr[right] > arr[largest]) {
                largest = right;
            }
        }
        if (largest !== i) {
            [arr[i], arr[largest]] = [arr[largest], arr[i]];
            yield { type: 'swap', indices: [i, largest] };
            yield* heapify(arr, n, largest);
        }
    }

    // ---- Algorithm metadata ------------------------------------------------
    const metadata = {
        bubble: {
            name: 'Bubble Sort',
            complexity: 'O(n²) avg / O(n) best',
            generator: bubbleSort,
            description: 'Repeatedly steps through the list, compares adjacent elements, and swaps them if they are in the wrong order. Simple but inefficient for large datasets.'
        },
        selection: {
            name: 'Selection Sort',
            complexity: 'O(n²) all cases',
            generator: selectionSort,
            description: 'Finds the minimum element from the unsorted part and places it at the beginning. Makes at most O(n) swaps, useful when memory writes are expensive.'
        },
        insertion: {
            name: 'Insertion Sort',
            complexity: 'O(n²) avg / O(n) best',
            generator: insertionSort,
            description: 'Builds the sorted array one element at a time by inserting each new element into its correct position. Efficient for small or nearly-sorted data.'
        },
        merge: {
            name: 'Merge Sort',
            complexity: 'O(n log n) all cases',
            generator: mergeSort,
            description: 'Divides the array into halves, recursively sorts them, and merges the sorted halves. Stable and guaranteed O(n log n) but requires extra space.'
        },
        quick: {
            name: 'Quick Sort',
            complexity: 'O(n log n) avg / O(n²) worst',
            generator: quickSort,
            description: 'Picks a pivot, partitions elements around it, and recursively sorts the sub-arrays. Very fast in practice with good cache performance.'
        },
        heap: {
            name: 'Heap Sort',
            complexity: 'O(n log n) all cases',
            generator: heapSort,
            description: 'Builds a max-heap from the data, then repeatedly extracts the maximum element. In-place and guaranteed O(n log n) with no extra memory.'
        }
    };

    return {
        metadata,
        get(key) { return metadata[key]; }
    };
})();
