/**
 * Input System: Touch Swiping, Virtual Buttons & Keyboard Controller
 * Built specifically for responsive mobile & desktop Subway Surfers-style controls
 */
class InputManager {
  constructor(game) {
    this.game = game;

    // Touch tracking coordinates
    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchStartTime = 0;
    this.minSwipeDistance = 25; // pixels
    this.maxSwipeTime = 500; // ms

    this.initKeyboard();
    this.initTouch();
    this.initVirtualControls();
  }

  /* Keyboard controls for Desktop testing */
  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (this.game.state === 'gameover') {
        if (e.code === 'Space' || e.code === 'Enter') {
          this.game.startGame();
          e.preventDefault();
        }
        return;
      }

      if (this.game.state === 'start') {
        if (e.code === 'Space' || e.code === 'Enter') {
          this.game.startGame();
          e.preventDefault();
        }
        return;
      }

      if (this.game.state === 'playing') {
        switch (e.code) {
          case 'ArrowLeft':
          case 'KeyA':
            this.handleLeft();
            e.preventDefault();
            break;
          case 'ArrowRight':
          case 'KeyD':
            this.handleRight();
            e.preventDefault();
            break;
          case 'ArrowUp':
          case 'KeyW':
          case 'Space':
            this.handleJump();
            e.preventDefault();
            break;
          case 'ArrowDown':
          case 'KeyS':
            this.handleSlide();
            e.preventDefault();
            break;
          case 'KeyP':
          case 'Escape':
            this.game.togglePause();
            e.preventDefault();
            break;
        }
      }
    });
  }

  /* Touch Swiping for Mobile */
  initTouch() {
    const container = document.getElementById('game-container');

    container.addEventListener('touchstart', (e) => {
      // Ignore if clicking UI buttons
      if (e.target.closest('button') || e.target.closest('.interactive-ui')) {
        return;
      }

      const touch = e.changedTouches[0];
      this.touchStartX = touch.clientX;
      this.touchStartY = touch.clientY;
      this.touchStartTime = performance.now();
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
      if (e.target.closest('button') || e.target.closest('.interactive-ui')) {
        return;
      }

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - this.touchStartX;
      const deltaY = touch.clientY - this.touchStartY;
      const elapsedTime = performance.now() - this.touchStartTime;

      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      // Check if tap or swipe
      if (absX < this.minSwipeDistance && absY < this.minSwipeDistance) {
        // Simple tap: If in gameover or start, start game!
        if (this.game.state === 'gameover' || this.game.state === 'start') {
          this.game.startGame();
        }
        return;
      }

      if (this.game.state !== 'playing') return;

      // Distinguish Horizontal vs Vertical Swipes
      if (absX > absY) {
        // Horizontal Swipe
        if (deltaX > 0) {
          this.handleRight();
        } else {
          this.handleLeft();
        }
      } else {
        // Vertical Swipe
        if (deltaY < 0) {
          this.handleJump();
        } else {
          this.handleSlide();
        }
      }
    }, { passive: true });

    // Prevent default scrolling on game area
    container.addEventListener('touchmove', (e) => {
      if (!e.target.closest('.glass-panel')) {
        e.preventDefault();
      }
    }, { passive: false });
  }

  /* Optional Virtual Buttons (D-Pad) */
  initVirtualControls() {
    const btnUp = document.getElementById('vbtn-up');
    const btnDown = document.getElementById('vbtn-down');
    const btnLeft = document.getElementById('vbtn-left');
    const btnRight = document.getElementById('vbtn-right');

    const bind = (elem, action) => {
      if (!elem) return;
      const trigger = (e) => {
        e.preventDefault();
        e.stopPropagation();
        action();
      };
      elem.addEventListener('touchstart', trigger, { passive: false });
      elem.addEventListener('mousedown', trigger);
    };

    bind(btnUp, () => this.handleJump());
    bind(btnDown, () => this.handleSlide());
    bind(btnLeft, () => this.handleLeft());
    bind(btnRight, () => this.handleRight());

    // Toggle virtual controls from settings checkbox
    const toggle = document.getElementById('toggle-vcontrols');
    const vContainer = document.getElementById('virtual-controls');
    if (toggle && vContainer) {
      const saved = localStorage.getItem('cat_runner_show_vcontrols') === 'true';
      toggle.checked = saved;
      if (saved) vContainer.classList.remove('hidden');

      toggle.addEventListener('change', () => {
        if (toggle.checked) {
          vContainer.classList.remove('hidden');
        } else {
          vContainer.classList.add('hidden');
        }
        localStorage.setItem('cat_runner_show_vcontrols', toggle.checked);
      });
    }
  }

  /* Trigger Haptic Vibration */
  hapticFeedback(type = 'light') {
    if (navigator.vibrate) {
      if (type === 'light') navigator.vibrate(25);
      if (type === 'heavy') navigator.vibrate([40, 30, 60]);
    }
  }

  /* Action Handlers */
  handleLeft() {
    if (this.game.state !== 'playing') return;
    this.game.cat.moveLeft();
    this.hapticFeedback('light');
    this.showActionHint('◀ LEFT');
  }

  handleRight() {
    if (this.game.state !== 'playing') return;
    this.game.cat.moveRight();
    this.hapticFeedback('light');
    this.showActionHint('RIGHT ▶');
  }

  handleJump() {
    if (this.game.state !== 'playing') return;
    this.game.cat.jump();
    this.hapticFeedback('light');
    this.showActionHint('▲ JUMP!');
  }

  handleSlide() {
    if (this.game.state !== 'playing') return;
    this.game.cat.slide();
    this.hapticFeedback('light');
    this.showActionHint('▼ SLIDE!');
  }

  showActionHint(text) {
    const hint = document.getElementById('action-hint');
    if (hint) {
      hint.textContent = text;
      hint.classList.remove('hidden');
      // Force CSS reflow to re-trigger animation
      void hint.offsetWidth;
      setTimeout(() => hint.classList.add('hidden'), 500);
    }
  }
}
