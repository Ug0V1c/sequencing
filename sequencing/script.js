// Genetic code map (RNA codons to amino acids)
const geneticCode = {
    'UUU': 'F', 'UUC': 'F', 'UUA': 'L', 'UUG': 'L',
    'UCU': 'S', 'UCC': 'S', 'UCA': 'S', 'UCG': 'S',
    'UAU': 'Y', 'UAC': 'Y', 'UAA': '*', 'UAG': '*',
    'UGU': 'C', 'UGC': 'C', 'UGA': '*', 'UGG': 'W',
    'CUU': 'L', 'CUC': 'L', 'CUA': 'L', 'CUG': 'L',
    'CCU': 'P', 'CCC': 'P', 'CCA': 'P', 'CCG': 'P',
    'CAU': 'H', 'CAC': 'H', 'CAA': 'Q', 'CAG': 'Q',
    'CGU': 'R', 'CGC': 'R', 'CGA': 'R', 'CGG': 'R',
    'AUU': 'I', 'AUC': 'I', 'AUA': 'I', 'AUG': 'M',
    'ACU': 'T', 'ACC': 'T', 'ACA': 'T', 'ACG': 'T',
    'AAU': 'N', 'AAC': 'N', 'AAA': 'K', 'AAG': 'K',
    'AGU': 'S', 'AGC': 'S', 'AGA': 'R', 'AGG': 'R',
    'GUU': 'V', 'GUC': 'V', 'GUA': 'V', 'GUG': 'V',
    'GCU': 'A', 'GCC': 'A', 'GCA': 'A', 'GCG': 'A',
    'GAU': 'D', 'GAC': 'D', 'GAA': 'E', 'GAG': 'E',
    'GGU': 'G', 'GGC': 'G', 'GGA': 'G', 'GGG': 'G'
};

function normalizeSequence(sequence) {
    return sequence.replace(/\s/g, '').toUpperCase();
}

function isRnaSequence(sequence) {
    const normalized = normalizeSequence(sequence);
    return normalized.includes('U') && !normalized.includes('T');
}

function parseCSV(csvText) {
    return csvText
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .flatMap(line => line.split(','))
        .map(value => value.trim())
        .filter(value => value.length > 0);
}

function translateSequence(sequence) {
    const normalized = normalizeSequence(sequence).replace(/T/g, 'U');
    let aminoAcids = '';

    for (let i = 0; i + 2 < normalized.length; i += 3) {
        const codon = normalized.slice(i, i + 3);
        aminoAcids += geneticCode[codon] || '?';
    }

    return aminoAcids || '(no complete codons)';
}

// Function to get reverse complement while preserving DNA/RNA alphabet
function reverseComplement(sequence) {
    const normalized = normalizeSequence(sequence);
    const complement = isRnaSequence(normalized)
        ? { 'A': 'U', 'U': 'A', 'C': 'G', 'G': 'C' }
        : { 'A': 'T', 'T': 'A', 'C': 'G', 'G': 'C', 'U': 'A' };

    return normalized
        .split('')
        .reverse()
        .map(base => complement[base] || base)
        .join('');
}

// Function to calculate GC content percentage
function calculateGCContent(sequence) {
    const normalized = normalizeSequence(sequence);
    const gcCount = (normalized.match(/[GC]/g) || []).length;
    return normalized.length === 0 ? '0.00' : ((gcCount / normalized.length) * 100).toFixed(2);
}

// Function to get amino acid composition
function getAminoAcidComposition(aminoAcids) {
    const composition = {};
    for (let aa of aminoAcids) {
        composition[aa] = (composition[aa] || 0) + 1;
    }
    return composition;
}

// Function to export results as FASTA format
function exportAsFASTA(sequences, translations) {
    let fasta = '';
    sequences.forEach((seq, index) => {
        fasta += `>Sequence_${index + 1}\n`;
        fasta += `${translations[index]}\n`;
    });
    return fasta;
}

// Function to validate nucleotide sequence
function validateSequence(sequence) {
    const validBases = /^[ATCGUatcgu]+$/;
    return validBases.test(normalizeSequence(sequence));
}

function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ===== File Drop Zone Handling =====
const dropZone = document.getElementById('file-drop-zone');
const fileInput = document.getElementById('file-input');
const fileSelected = document.getElementById('file-selected');
const fileName = document.getElementById('file-name');
const fileRemove = document.getElementById('file-remove');

dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length > 0) {
        fileInput.files = e.dataTransfer.files;
        showSelectedFile(e.dataTransfer.files[0].name);
    }
});

fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
        showSelectedFile(fileInput.files[0].name);
    }
});

fileRemove.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.value = '';
    fileSelected.hidden = true;
    dropZone.querySelector('.drop-content').hidden = false;
});

function showSelectedFile(name) {
    fileName.textContent = name;
    fileSelected.hidden = false;
    dropZone.querySelector('.drop-content').hidden = true;
}

// ===== Translation Logic =====
document.getElementById('translate-btn').addEventListener('click', function() {
    let sequences = [];

    // Check if file is uploaded
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        const reader = new FileReader();
        reader.onload = function(e) {
            const csvText = e.target.result;
            sequences = parseCSV(csvText);
            processSequences(sequences);
        };
        reader.readAsText(file);
    } else {
        // Get from textarea
        const text = document.getElementById('sequence-text').value;
        sequences = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        processSequences(sequences);
    }
});

function processSequences(sequences) {
    const output = document.getElementById('output');
    output.innerHTML = '';

    if (sequences.length === 0) {
        output.innerHTML = `
            <div class="result-item result-error" style="animation-delay: 0s">
                <div class="result-error-msg">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="8" stroke="currentColor" stroke-width="1.5"/><path d="M9 5.5V9.5M9 12.5H9.007" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                    Please upload a CSV or enter at least one sequence.
                </div>
            </div>`;
        return;
    }

    const exportRows = [];
    sequences.forEach((seq, index) => {
        const delay = `${index * 0.08}s`;

        if (!validateSequence(seq)) {
            output.innerHTML += `
                <div class="result-item result-error" style="animation-delay: ${delay}">
                    <div class="result-header">
                        <span class="result-title">
                            Sequence ${index + 1}
                            <span class="result-badge result-badge-error">Invalid</span>
                        </span>
                    </div>
                    <div class="result-error-msg">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="7" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.5V8.5M8 11.5H8.007" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
                        Invalid sequence — only A, T, C, G, U characters are allowed.
                    </div>
                </div>`;
            return;
        }

        const aminoAcids = translateSequence(seq);
        const revComp = reverseComplement(seq);
        const gcContent = calculateGCContent(seq);
        const composition = getAminoAcidComposition(aminoAcids);
        const seqType = isRnaSequence(normalizeSequence(seq)) ? 'RNA' : 'DNA';

        exportRows.push({
            sequence: normalizeSequence(seq),
            translation: aminoAcids
        });

        // Build composition tags
        const compositionHtml = Object.entries(composition)
            .sort((a, b) => b[1] - a[1])
            .map(([aa, count]) => `<span class="composition-tag"><span class="aa-name">${escapeHtml(aa)}</span><span class="aa-count">×${count}</span></span>`)
            .join('');

        output.innerHTML += `
            <div class="result-item" style="animation-delay: ${delay}">
                <div class="result-header">
                    <span class="result-title">
                        Sequence ${index + 1}
                        <span class="result-badge result-badge-valid">${seqType}</span>
                    </span>
                </div>
                <div class="result-row">
                    <span class="result-label">Original</span>
                    <span class="result-value">${escapeHtml(normalizeSequence(seq))}</span>
                </div>
                <div class="result-row">
                    <span class="result-label">Rev. Complement</span>
                    <span class="result-value">${escapeHtml(revComp)}</span>
                </div>
                <div class="result-row">
                    <span class="result-label">GC Content</span>
                    <span class="result-value">
                        <div class="gc-bar-container">
                            <div class="gc-bar"><div class="gc-bar-fill" style="width: ${gcContent}%"></div></div>
                            <span class="gc-value">${gcContent}%</span>
                        </div>
                    </span>
                </div>
                <div class="result-row">
                    <span class="result-label">Amino Acids</span>
                    <span class="result-value result-value-highlight">${escapeHtml(aminoAcids)}</span>
                </div>
                <div class="result-row">
                    <span class="result-label">AA Composition</span>
                    <span class="result-value"><div class="composition-grid">${compositionHtml}</div></span>
                </div>
            </div>`;
    });

    // Add export button only if there are valid sequences
    if (exportRows.length > 0) {
        output.innerHTML += `
            <button id="export-fasta-btn" class="btn-export">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14 10V12.6667C14 13.0203 13.8595 13.3594 13.6095 13.6095C13.3594 13.8595 13.0203 14 12.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.66667 6.66667L8 10L11.3333 6.66667" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10V2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                Export as FASTA
            </button>`;

        // Add event listener for export
        document.getElementById('export-fasta-btn').addEventListener('click', function() {
            const fasta = exportAsFASTA(
                exportRows.map(row => row.sequence),
                exportRows.map(row => row.translation)
            );
            const blob = new Blob([fasta], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'sequences.fasta';
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    // Scroll to output
    document.getElementById('output-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== Smooth scroll for nav links =====
document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
        const target = document.querySelector(link.getAttribute('href'));
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// ===== Navbar scroll effect =====
let lastScrollY = 0;
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (window.scrollY > 60) {
        navbar.style.borderBottomColor = 'rgba(148, 163, 184, 0.12)';
        navbar.style.background = 'rgba(10, 14, 26, 0.9)';
    } else {
        navbar.style.borderBottomColor = 'rgba(148, 163, 184, 0.08)';
        navbar.style.background = 'rgba(10, 14, 26, 0.75)';
    }
    lastScrollY = window.scrollY;
});
