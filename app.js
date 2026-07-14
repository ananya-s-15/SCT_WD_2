class Stopwatch {
    constructor() {
        // State management
        this.elapsedTime = 0; // Accumulated time in milliseconds
        this.startTime = null; // High-res timestamp when current session started
        this.isRunning = false;
        this.animationFrameId = null;
        this.laps = [];
        
        // Display elements
        this.hoursEl = document.getElementById('hours');
        this.minutesEl = document.getElementById('minutes');
        this.secondsEl = document.getElementById('seconds');
        this.msEl = document.getElementById('milliseconds');
        this.lapSubtimerEl = document.getElementById('lapSubtimer');
        this.timerStatusEl = document.getElementById('timerStatus');
        
        // Buttons
        this.startPauseBtn = document.getElementById('startPauseBtn');
        this.startPauseText = document.getElementById('startPauseText');
        this.playIcon = this.startPauseBtn.querySelector('.play-icon');
        this.pauseIcon = this.startPauseBtn.querySelector('.pause-icon');
        this.lapBtn = document.getElementById('lapBtn');
        this.resetBtn = document.getElementById('resetBtn');
        
        // Analytics
        this.statTotalLapsEl = document.getElementById('statTotalLaps');
        this.statAvgLapEl = document.getElementById('statAvgLap');
        this.statFastestLapEl = document.getElementById('statFastestLap');
        this.statSlowestLapEl = document.getElementById('statSlowestLap');
        
        // Lap lists
        this.lapsContainer = document.getElementById('lapsContainer');
        this.noLapsPlaceholder = document.getElementById('noLapsPlaceholder');
        this.lapsList = document.getElementById('lapsList');
        this.copyLapsBtn = document.getElementById('copyLapsBtn');
        this.exportLapsBtn = document.getElementById('exportLapsBtn');
        
        // SVG Sweeper Circle Ring (Circumference: 2 * PI * r = 2 * 3.14159 * 135 = 848.23)
        this.indicatorRing = document.querySelector('.progress-ring-indicator');
        this.ringCircumference = 848.23;
        
        // Themes
        this.themeToggleBtn = document.getElementById('themeToggleBtn');
        this.themeDropdown = document.getElementById('themeDropdown');
        this.themeOptions = document.querySelectorAll('.theme-option');
        
        // Shortcuts Helper Dialog
        this.shortcutBtn = document.getElementById('shortcutBtn');
        this.shortcutsModal = document.getElementById('shortcutsModal');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        this.modalOverlay = this.shortcutsModal.querySelector('.modal-overlay');
        
        this.init();
    }
    
    init() {
        // Primary controller listeners
        this.startPauseBtn.addEventListener('click', () => this.toggleStartPause());
        this.lapBtn.addEventListener('click', () => this.recordLap());
        this.resetBtn.addEventListener('click', () => this.reset());
        this.copyLapsBtn.addEventListener('click', () => this.copyLapsToClipboard());
        this.exportLapsBtn.addEventListener('click', () => this.exportLapsAsCSV());
        
        // Dropdown Theme selector listeners
        this.themeToggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.themeDropdown.classList.toggle('hidden');
        });
        
        document.addEventListener('click', (e) => {
            if (!this.themeDropdown.classList.contains('hidden') && !this.themeToggleBtn.contains(e.target)) {
                this.themeDropdown.classList.add('hidden');
            }
        });
        
        this.themeOptions.forEach(option => {
            option.addEventListener('click', () => {
                const theme = option.getAttribute('data-theme');
                this.setTheme(theme);
                this.themeDropdown.classList.add('hidden');
            });
        });
        
        // Keyboard Shortcuts dialog listeners
        this.shortcutBtn.addEventListener('click', () => this.openModal());
        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        this.modalOverlay.addEventListener('click', () => this.closeModal());
        
        // Global Keyboard Shortcut listener
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        
        // Initialize State
        this.loadState();
        
        // Render initial UI values
        const currentTotalTime = this.getCurrentTime();
        this.updateDisplay(currentTotalTime);
        this.updateRing(currentTotalTime);
        this.updateLapSubtimer(currentTotalTime);
        this.updateControlsUI();
    }
    
    // Core Timer Clock Mechanics
    getCurrentTime() {
        if (this.isRunning) {
            return this.elapsedTime + (performance.now() - this.startTime);
        }
        return this.elapsedTime;
    }
    
    toggleStartPause() {
        if (!this.isRunning) {
            // Start
            this.isRunning = true;
            this.startTime = performance.now();
            this.tick();
        } else {
            // Pause
            this.isRunning = false;
            this.elapsedTime += (performance.now() - this.startTime);
            cancelAnimationFrame(this.animationFrameId);
        }
        
        this.updateControlsUI();
        this.saveState();
    }
    
    tick() {
        if (!this.isRunning) return;
        
        const currentTime = this.getCurrentTime();
        this.updateDisplay(currentTime);
        this.updateRing(currentTime);
        this.updateLapSubtimer(currentTime);
        
        this.animationFrameId = requestAnimationFrame(() => this.tick());
    }
    
    reset() {
        this.isRunning = false;
        this.elapsedTime = 0;
        this.startTime = null;
        this.laps = [];
        cancelAnimationFrame(this.animationFrameId);
        
        // Clear views
        this.updateDisplay(0);
        this.updateRing(0);
        this.lapSubtimerEl.textContent = '00:00.00';
        
        this.renderLaps();
        this.updateStats();
        this.updateControlsUI();
        
        this.saveState();
    }
    
    // UI Updating
    updateDisplay(timeMs) {
        const parts = this.splitTime(timeMs);
        this.hoursEl.textContent = parts.hours;
        this.minutesEl.textContent = parts.minutes;
        this.secondsEl.textContent = parts.seconds;
        this.msEl.textContent = parts.centiseconds;
    }
    
    updateRing(timeMs) {
        // Complete sweep represents 60 seconds (one minute)
        const currentSeconds = (timeMs % 60000) / 1000;
        const offset = this.ringCircumference - (this.ringCircumference * (currentSeconds / 60));
        this.indicatorRing.style.strokeDashoffset = offset;
    }
    
    updateLapSubtimer(timeMs) {
        const lastCumulative = this.laps.length > 0 ? this.laps[this.laps.length - 1].cumulative : 0;
        const currentLapTime = timeMs - lastCumulative;
        this.lapSubtimerEl.textContent = this.formatTimeString(currentLapTime);
    }
    
    updateControlsUI() {
        if (this.isRunning) {
            this.playIcon.classList.add('hidden');
            this.pauseIcon.classList.remove('hidden');
            this.startPauseBtn.classList.add('btn-pause');
            this.startPauseBtn.classList.remove('btn-primary');
            this.startPauseText.textContent = 'Pause';
            
            this.resetBtn.disabled = true;
            this.lapBtn.disabled = false;
            
            this.timerStatusEl.textContent = 'RUNNING';
            this.timerStatusEl.className = 'timer-status status-running';
        } else {
            this.playIcon.classList.remove('hidden');
            this.pauseIcon.classList.add('hidden');
            this.startPauseBtn.classList.remove('btn-pause');
            this.startPauseBtn.classList.add('btn-primary');
            
            if (this.elapsedTime > 0) {
                this.startPauseText.textContent = 'Resume';
                this.resetBtn.disabled = false;
                this.timerStatusEl.textContent = 'PAUSED';
                this.timerStatusEl.className = 'timer-status status-paused';
            } else {
                this.startPauseText.textContent = 'Start';
                this.resetBtn.disabled = true;
                this.timerStatusEl.textContent = 'READY';
                this.timerStatusEl.className = 'timer-status';
            }
            
            this.lapBtn.disabled = true;
        }
    }
    
    // Lap Actions
    recordLap() {
        if (!this.isRunning) return;
        
        const currentTime = this.getCurrentTime();
        const lastCumulative = this.laps.length > 0 ? this.laps[this.laps.length - 1].cumulative : 0;
        const lapDuration = currentTime - lastCumulative;
        
        const newLap = {
            id: this.laps.length + 1,
            duration: lapDuration,
            cumulative: currentTime
        };
        
        this.laps.push(newLap);
        
        this.renderLaps();
        this.updateStats();
        
        // Auto scroll to top of laps list (where the newest lap is)
        this.lapsContainer.scrollTop = 0;
        
        this.saveState();
    }
    
    renderLaps() {
        if (this.laps.length === 0) {
            this.noLapsPlaceholder.classList.remove('hidden');
            this.lapsList.classList.add('hidden');
            this.copyLapsBtn.disabled = true;
            this.exportLapsBtn.disabled = true;
            this.lapsList.innerHTML = '';
            return;
        }
        
        this.noLapsPlaceholder.classList.add('hidden');
        this.lapsList.classList.remove('hidden');
        this.copyLapsBtn.disabled = false;
        this.exportLapsBtn.disabled = false;
        
        this.lapsList.innerHTML = '';
        
        // Identify fastest & slowest lap IDs to show visual badges (only for 2+ laps)
        let fastestId = -1;
        let slowestId = -1;
        
        if (this.laps.length >= 2) {
            let minDur = Infinity;
            let maxDur = -Infinity;
            
            this.laps.forEach(lap => {
                if (lap.duration < minDur) {
                    minDur = lap.duration;
                    fastestId = lap.id;
                }
                if (lap.duration > maxDur) {
                    maxDur = lap.duration;
                    slowestId = lap.id;
                }
            });
            
            // If they are all identical, don't badge extremes
            if (minDur === maxDur) {
                fastestId = -1;
                slowestId = -1;
            }
        }
        
        // Render from newest to oldest
        const reversedLaps = [...this.laps].reverse();
        reversedLaps.forEach(lap => {
            const li = document.createElement('li');
            li.className = 'lap-item';
            
            let badgeHtml = '';
            if (lap.id === fastestId) {
                badgeHtml = `<span class="lap-badge fastest">Fastest</span>`;
            } else if (lap.id === slowestId) {
                badgeHtml = `<span class="lap-badge slowest">Slowest</span>`;
            }
            
            li.innerHTML = `
                <div class="lap-left">
                    <span class="lap-num">#${lap.id}</span>
                    ${badgeHtml}
                </div>
                <div class="lap-times">
                    <span class="lap-duration">${this.formatTimeString(lap.duration)}</span>
                    <span class="lap-cumulative">${this.formatTimeString(lap.cumulative)}</span>
                </div>
            `;
            this.lapsList.appendChild(li);
        });
    }
    
    updateStats() {
        const totalLaps = this.laps.length;
        this.statTotalLapsEl.textContent = totalLaps;
        
        if (totalLaps === 0) {
            this.statAvgLapEl.textContent = '--:--.--';
            this.statFastestLapEl.textContent = '--:--.--';
            this.statSlowestLapEl.textContent = '--:--.--';
            return;
        }
        
        let sum = 0;
        let minDur = Infinity;
        let maxDur = -Infinity;
        
        this.laps.forEach(lap => {
            sum += lap.duration;
            if (lap.duration < minDur) minDur = lap.duration;
            if (lap.duration > maxDur) maxDur = lap.duration;
        });
        
        const avgDur = sum / totalLaps;
        
        this.statAvgLapEl.textContent = this.formatTimeString(avgDur);
        this.statFastestLapEl.textContent = this.formatTimeString(minDur);
        this.statSlowestLapEl.textContent = this.formatTimeString(maxDur);
    }
    
    // Exporters
    copyLapsToClipboard() {
        if (this.laps.length === 0) return;
        
        let text = "Lap,Lap Time,Cumulative Time\n";
        this.laps.forEach(lap => {
            text += `#${lap.id},${this.formatTimeString(lap.duration)},${this.formatTimeString(lap.cumulative)}\n`;
        });
        
        navigator.clipboard.writeText(text).then(() => {
            // Provide visual click feedback
            const originalHTML = this.copyLapsBtn.innerHTML;
            this.copyLapsBtn.innerHTML = '<i class="fa-solid fa-check" style="color: var(--success-color)"></i>';
            setTimeout(() => {
                this.copyLapsBtn.innerHTML = originalHTML;
            }, 1500);
        }).catch(err => {
            console.error("Could not copy text: ", err);
        });
    }
    
    exportLapsAsCSV() {
        if (this.laps.length === 0) return;
        
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Lap,Lap Time,Cumulative Time\n";
        this.laps.forEach(lap => {
            csvContent += `"${lap.id}","${this.formatTimeString(lap.duration)}","${this.formatTimeString(lap.cumulative)}"\n`;
        });
        
        const encodedUri = encodeURI(csvContent);
        const downloadLink = document.createElement("a");
        downloadLink.setAttribute("href", encodedUri);
        downloadLink.setAttribute("download", `chronos_laps_${Date.now()}.csv`);
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
    }
    
    // Themes Management
    setTheme(themeName) {
        const bodyClasses = Array.from(document.body.classList);
        bodyClasses.forEach(c => {
            if (c.startsWith('theme-')) {
                document.body.classList.remove(c);
            }
        });
        
        document.body.classList.add(themeName);
        
        this.themeOptions.forEach(opt => {
            if (opt.getAttribute('data-theme') === themeName) {
                opt.classList.add('active');
            } else {
                opt.classList.remove('active');
            }
        });
        
        this.saveState();
    }
    
    cycleThemes() {
        const currentTheme = Array.from(document.body.classList).find(c => c.startsWith('theme-')) || 'theme-midnight-glow';
        const themeList = Array.from(this.themeOptions).map(opt => opt.getAttribute('data-theme'));
        const currentIndex = themeList.indexOf(currentTheme);
        const nextIndex = (currentIndex + 1) % themeList.length;
        this.setTheme(themeList[nextIndex]);
    }
    
    // Keyboard Modal Controls
    openModal() {
        this.shortcutsModal.classList.remove('hidden');
    }
    
    closeModal() {
        this.shortcutsModal.classList.add('hidden');
    }
    
    handleKeyDown(e) {
        if (!this.shortcutsModal.classList.contains('hidden') && e.key === 'Escape') {
            this.closeModal();
            return;
        }
        
        // Prevent hotkeys from firing if focused on inputs (not used currently, but good practice)
        if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') {
            return;
        }
        
        const key = e.key.toLowerCase();
        
        if (e.code === 'Space') {
            e.preventDefault();
            this.toggleStartPause();
        } else if (key === 'l') {
            if (this.isRunning) this.recordLap();
        } else if (key === 'r') {
            if (!this.isRunning && this.elapsedTime > 0) this.reset();
        } else if (key === 't') {
            this.cycleThemes();
        }
    }
    
    // Time helpers
    splitTime(totalMs) {
        const hours = Math.floor(totalMs / 3600000);
        const minutes = Math.floor((totalMs % 3600000) / 60000);
        const seconds = Math.floor((totalMs % 60000) / 1000);
        const centiseconds = Math.floor((totalMs % 1000) / 10);
        
        return {
            hours: String(hours).padStart(2, '0'),
            minutes: String(minutes).padStart(2, '0'),
            seconds: String(seconds).padStart(2, '0'),
            centiseconds: String(centiseconds).padStart(2, '0')
        };
    }
    
    formatTimeString(totalMs) {
        const t = this.splitTime(totalMs);
        // Show hours if total time extends past 1 hour, otherwise just MM:SS.cc
        if (parseInt(t.hours) > 0) {
            return `${t.hours}:${t.minutes}:${t.seconds}.${t.centiseconds}`;
        }
        return `${t.minutes}:${t.seconds}.${t.centiseconds}`;
    }
    
    // Persistence mapping
    saveState() {
        const state = {
            elapsedTime: this.elapsedTime,
            isRunning: this.isRunning,
            laps: this.laps,
            activeTheme: Array.from(document.body.classList).find(c => c.startsWith('theme-')) || 'theme-midnight-glow'
        };
        
        if (this.isRunning) {
            // Log the absolute epoch timestamp matching the start of this performance segment
            state.runStartEpoch = Date.now() - (performance.now() - this.startTime);
        }
        
        localStorage.setItem('chronos_stopwatch_state', JSON.stringify(state));
    }
    
    loadState() {
        const raw = localStorage.getItem('chronos_stopwatch_state');
        if (!raw) {
            this.setTheme('theme-midnight-glow');
            return;
        }
        
        try {
            const state = JSON.parse(raw);
            
            // Restore theme
            const theme = state.activeTheme || 'theme-midnight-glow';
            this.setTheme(theme);
            
            // Restore laps & stats
            this.laps = state.laps || [];
            this.renderLaps();
            this.updateStats();
            
            // Restore run state
            if (state.isRunning && state.runStartEpoch) {
                const elapsedSinceLastRunStart = Date.now() - state.runStartEpoch;
                this.elapsedTime = state.elapsedTime + elapsedSinceLastRunStart;
                this.startTime = performance.now();
                this.isRunning = true;
                this.tick();
            } else {
                this.elapsedTime = state.elapsedTime || 0;
                this.isRunning = false;
            }
        } catch (e) {
            console.error("Failed to restore state:", e);
            this.setTheme('theme-midnight-glow');
        }
    }
}

// Initialise App
document.addEventListener('DOMContentLoaded', () => {
    window.stopwatch = new Stopwatch();
});
