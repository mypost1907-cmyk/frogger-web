/**
 * Frogger PWA - Main Application Logic
 */

// --- Utilities ---

// Generates a synthetic "Vırak" sound for demo purposes
class SynthAudio {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }

    playTone(duration = 0.1, type = 'sine', freq = 440) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    // Simulates a "voice" pattern
    playVoiceSimulation(duration) {
        // In a real app, this would play the recorded Blob
        // Here we just let the progress bar move, but we could add noise
        // For now, we'll just return a promise that resolves after duration
        return new Promise(resolve => setTimeout(resolve, duration * 1000));
    }
}

// --- Data ---

const MOCK_POSTS = [
    {
        id: 1,
        user: { name: "Gökhan", handle: "@gokhan", avatar: "🐸" },
        text: "Merhaba dünya! Bu benim ilk vıraklamam. Frogger harika görünüyor!",
        duration: 5,
        likes: 120
    },
    {
        id: 2,
        user: { name: "Zeynep", handle: "@zeynep", avatar: "🦊" },
        text: "Bugün hava çok güzel, tam gölette yüzmelik bir gün.",
        duration: 4,
        likes: 85
    },
    {
        id: 3,
        user: { name: "Mehmet", handle: "@memo", avatar: "🐻" },
        text: "Sesli mikro-blog fikri gerçekten devrimsel. Klavyeye dokunmadan iletişim kurmak çok rahat.",
        duration: 8,
        likes: 240
    }
];

// --- Components ---

class PostItem {
    constructor(data) {
        this.data = data;
        this.isPlaying = false;
        this.element = this.render();
        this.audioCtx = new SynthAudio();
        this.progressInterval = null;
    }

    render() {
        const div = document.createElement('div');
        div.className = 'post-item';
        div.innerHTML = `
            <div class="post-header">
                <div class="post-avatar">${this.data.user.avatar}</div>
                <div class="post-user-info">
                    <span class="username">${this.data.user.name}</span>
                    <span class="handle">${this.data.user.handle}</span>
                </div>
            </div>

            <div class="karaoke-container">
                <div class="karaoke-text" id="text-${this.data.id}">
                    ${this.data.text.split(' ').map((word, i) =>
            `<span class="karaoke-word" data-index="${i}">${word}</span>`
        ).join(' ')}
                </div>
            </div>

            <div class="post-actions">
                <button class="action-btn" onclick="this.classList.toggle('liked')">
                    <i data-lucide="heart"></i>
                    <span>${this.data.likes}</span>
                </button>
                <button class="action-btn">
                    <i data-lucide="message-circle"></i>
                    <span>Yorum</span>
                </button>
                <button class="action-btn">
                    <i data-lucide="share-2"></i>
                    <span>Zıplat</span>
                </button>
            </div>

            <div class="audio-controls">
                <button class="play-btn" id="play-${this.data.id}">
                    <i data-lucide="play" fill="currentColor"></i>
                </button>
                <div class="progress-bar">
                    <div class="progress-fill" id="progress-${this.data.id}"></div>
                </div>
            </div>
        `;

        // Bind events
        const playBtn = div.querySelector(`#play-${this.data.id}`);
        playBtn.addEventListener('click', () => this.togglePlay());

        return div;
    }

    togglePlay() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        this.isPlaying = true;
        const btn = this.element.querySelector(`#play-${this.data.id}`);
        btn.innerHTML = `<i data-lucide="pause" fill="currentColor"></i>`;
        lucide.createIcons();

        const words = this.element.querySelectorAll('.karaoke-word');
        const progressFill = this.element.querySelector(`#progress-${this.data.id}`);
        const totalDuration = this.data.duration * 1000;
        const wordDuration = totalDuration / words.length;

        let startTime = Date.now();

        this.progressInterval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min((elapsed / totalDuration) * 100, 100);

            // Update Progress Bar
            progressFill.style.width = `${progress}%`;

            // Update Karaoke
            const currentWordIndex = Math.floor(elapsed / wordDuration);
            words.forEach((w, i) => {
                if (i === currentWordIndex) w.classList.add('active');
                else w.classList.remove('active');
            });

            // End
            if (elapsed >= totalDuration) {
                this.pause();
                progressFill.style.width = '0%';
                words.forEach(w => w.classList.remove('active'));
            }
        }, 50);

        // Play dummy sound
        this.audioCtx.playTone(0.1, 'triangle', 200);
    }

    pause() {
        this.isPlaying = false;
        clearInterval(this.progressInterval);
        const btn = this.element.querySelector(`#play-${this.data.id}`);
        btn.innerHTML = `<i data-lucide="play" fill="currentColor"></i>`;
        lucide.createIcons();
    }
}

class Feed {
    constructor(container) {
        this.container = container;
        this.posts = [];
    }

    addPost(data) {
        const post = new PostItem(data);
        this.container.appendChild(post.element);
        this.posts.push(post);
        lucide.createIcons();
    }

    loadMockData() {
        this.container.innerHTML = ''; // Clear loading
        MOCK_POSTS.forEach(data => this.addPost(data));
    }
}

class FroggerApp {
    constructor() {
        this.state = {
            isRecording: false,
            recordingStartTime: null,
            timerInterval: null,
            mediaRecorder: null,
            audioChunks: []
        };

        this.elements = {
            frogBtn: document.getElementById('frog-btn'),
            recorderOverlay: document.getElementById('recorder-overlay'),
            timerDisplay: document.querySelector('.timer'),
            statusText: document.querySelector('.status-text'),
            feed: document.getElementById('feed')
        };

        this.feed = new Feed(this.elements.feed);
        this.init();
    }

    init() {
        console.log('🐸 Frogger Initializing...');
        this.setupEventListeners();
        this.feed.loadMockData();
    }

    setupEventListeners() {
        const btn = this.elements.frogBtn;

        // Mouse/Touch events for "Hold to Record"
        btn.addEventListener('mousedown', (e) => this.startRecording(e));
        btn.addEventListener('touchstart', (e) => this.startRecording(e));

        btn.addEventListener('mouseup', (e) => this.stopRecording(e));
        btn.addEventListener('touchend', (e) => this.stopRecording(e));
        btn.addEventListener('mouseleave', (e) => this.stopRecording(e));
    }

    async startRecording(e) {
        e.preventDefault();
        if (this.state.isRecording) return;

        try {
            // Try to get microphone stream
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.state.mediaRecorder = new MediaRecorder(stream);
            this.state.audioChunks = [];

            this.state.mediaRecorder.ondataavailable = (event) => {
                this.state.audioChunks.push(event.data);
            };

            this.state.mediaRecorder.start();
            this.onRecordStart();

        } catch (err) {
            console.warn("Microphone access failed (likely due to file:// protocol or no mic). Starting Simulation Mode.");
            // Fallback to simulation
            this.onRecordStart(true);
        }
    }

    onRecordStart(isSimulation = false) {
        this.state.isRecording = true;
        this.state.recordingStartTime = Date.now();

        // UI Updates
        this.elements.recorderOverlay.classList.remove('hidden');
        void this.elements.recorderOverlay.offsetWidth;
        this.elements.recorderOverlay.classList.add('active');

        this.elements.frogBtn.style.transform = 'translateX(-50%) scale(1.2)';
        this.elements.statusText.textContent = isSimulation ? "Simülasyon Modu (Mikrofon Yok)" : "Vıraklanıyor...";

        // Start Timer
        this.state.timerInterval = setInterval(() => {
            const elapsed = Date.now() - this.state.recordingStartTime;
            const seconds = Math.floor(elapsed / 1000);
            const ms = Math.floor((elapsed % 1000) / 10);

            if (seconds >= 24) {
                this.stopRecording();
                return;
            }

            this.elements.timerDisplay.textContent =
                `${seconds.toString().padStart(2, '0')}:${ms.toString().padStart(2, '0')}`;
        }, 50);
    }

    stopRecording(e) {
        if (e) e.preventDefault();
        if (!this.state.isRecording) return;

        this.state.isRecording = false;
        clearInterval(this.state.timerInterval);

        if (this.state.mediaRecorder && this.state.mediaRecorder.state !== 'inactive') {
            this.state.mediaRecorder.stop();
            this.state.mediaRecorder.stream.getTracks().forEach(track => track.stop());
        }

        // UI Updates
        this.elements.recorderOverlay.classList.remove('active');
        setTimeout(() => {
            this.elements.recorderOverlay.classList.add('hidden');
            this.elements.timerDisplay.textContent = "00:00";

            // Create a new post from the recording
            this.createNewPost();
        }, 300);

        this.elements.frogBtn.style.transform = '';
    }

    createNewPost() {
        // In a real app, we would process the audio blob and get text from API
        // Here we mock it
        const newPost = {
            id: Date.now(),
            user: { name: "Sen", handle: "@ben", avatar: "🐸" },
            text: "Bu benim az önce kaydettiğim harika vıraklama! Sesim yazıya döküldü.",
            duration: 5,
            likes: 0
        };

        // Add to top of feed
        // Note: Feed.addPost appends, so we might want to prepend in a real implementation
        // For now, let's just reload or append
        // To prepend, we need to modify Feed class or just insertBefore
        const post = new PostItem(newPost);
        this.elements.feed.insertBefore(post.element, this.elements.feed.firstChild);
        lucide.createIcons();
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    window.app = new FroggerApp();
});
