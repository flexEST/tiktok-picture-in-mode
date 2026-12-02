(async function() {
  if (!('documentPictureInPicture' in window)) {
    alert('Your browser does not support Document Picture-in-Picture. Use Chrome or Edge 116+.');
    return;
  }

  const oldBtn = document.getElementById('tiktok-dpip-btn');
  if (oldBtn) oldBtn.remove();

  const triggerBtn = document.createElement('button');
  triggerBtn.id = 'tiktok-dpip-btn';
  triggerBtn.innerText = 'Open PiP Window';
  Object.assign(triggerBtn.style, {
    position: 'fixed',
    top: '15px',
    left: '15px',
    zIndex: '999999',
    padding: '10px 16px',
    backgroundColor: '#fe2c55',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontWeight: 'bold',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
  });
  document.body.appendChild(triggerBtn);

  let pipWindow = null;
  let rafId = null;
  let isSeeking = false;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const total = Math.floor(seconds);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function getActiveVideo() {
    const videos = Array.from(document.querySelectorAll('video'));
    const playing = videos.find(v => !v.paused && v.readyState >= 2 && v.videoWidth > 0);
    if (playing) return playing;

    return videos.find(v => {
      const r = v.getBoundingClientRect();
      return r.top >= -150 && r.top < window.innerHeight * 0.75 && v.readyState >= 2 && v.videoWidth > 0;
    }) || videos[0] || null;
  }

  function stepVideo(direction) {
    const selectors = direction > 0
      ? ['[data-e2e="arrow-right"]', 'button[aria-label*="next" i]']
      : ['[data-e2e="arrow-left"]', 'button[aria-label*="previous" i]'];

    for (const sel of selectors) {
      const btn = document.querySelector(sel);
      if (btn) {
        btn.click();
        return;
      }
    }

    window.scrollBy({ top: direction * window.innerHeight, behavior: 'smooth' });
  }

  function startRenderLoop(canvas, seekBar, timeLabel) {
    const ctx = canvas.getContext('2d');

    function drawFrame() {
      if (!pipWindow || pipWindow.closed) return;

      const vid = getActiveVideo();
      if (vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
        if (canvas.width !== vid.videoWidth || canvas.height !== vid.videoHeight) {
          canvas.width = vid.videoWidth;
          canvas.height = vid.videoHeight;
        }
        try {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
        } catch (_) {
          // Ignore transient frame errors while switching streams
        }

        const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 0;
        const cur = Number.isFinite(vid.currentTime) ? vid.currentTime : 0;

        seekBar.max = dur > 0 ? dur.toFixed(2) : '0';
        seekBar.disabled = dur <= 0;
        if (!isSeeking && dur > 0) {
          seekBar.value = Math.min(cur, dur).toFixed(2);
        }
        timeLabel.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
      } else {
        seekBar.disabled = true;
        if (!isSeeking) seekBar.value = '0';
        timeLabel.textContent = '0:00 / 0:00';
      }

      rafId = pipWindow.requestAnimationFrame(drawFrame);
    }

    rafId = pipWindow.requestAnimationFrame(drawFrame);
  }

  triggerBtn.addEventListener('click', async () => {
    if (pipWindow && !pipWindow.closed) {
      pipWindow.close();
      return;
    }

    pipWindow = await documentPictureInPicture.requestWindow({
      width: 340,
      height: 660
    });

    pipWindow.document.body.style.cssText = 'margin:0;background:#000;display:flex;flex-direction:column;height:100vh;overflow:hidden;font-family:sans-serif;color:#fff;';
    pipWindow.document.body.innerHTML = `
      <div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#000;">
        <canvas id="pip-canvas" style="max-width:100%;max-height:100%;object-fit:contain;"></canvas>
      </div>
      <div style="background:#161823;padding:8px 10px;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;">
        <div style="display:flex;align-items:center;gap:8px;">
          <input id="pip-seek" type="range" min="0" max="0" step="0.05" value="0" style="flex:1;accent-color:#fe2c55;cursor:pointer;" />
          <span id="pip-time" style="font-size:12px;font-variant-numeric:tabular-nums;min-width:74px;text-align:right;">0:00 / 0:00</span>
        </div>
        <div style="height:36px;display:flex;gap:8px;">
          <button id="pip-prev" style="flex:1;background:#2f303a;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">↑ Prev</button>
          <button id="pip-next" style="flex:1;background:#fe2c55;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">↓ Next</button>
        </div>
      </div>
    `;

    const canvas = pipWindow.document.getElementById('pip-canvas');
    const seekBar = pipWindow.document.getElementById('pip-seek');
    const timeLabel = pipWindow.document.getElementById('pip-time');

    const applySeek = () => {
      const vid = getActiveVideo();
      const targetTime = parseFloat(seekBar.value);
      if (vid && Number.isFinite(targetTime)) {
        vid.currentTime = targetTime;
        timeLabel.textContent = `${formatTime(targetTime)} / ${formatTime(vid.duration)}`;
      }
    };

    seekBar.addEventListener('pointerdown', () => {
      isSeeking = true;
    });
    seekBar.addEventListener('input', applySeek);
    seekBar.addEventListener('change', () => {
      applySeek();
      isSeeking = false;
    });
    pipWindow.addEventListener('pointerup', () => {
      isSeeking = false;
    });

    pipWindow.document.getElementById('pip-prev').addEventListener('click', () => stepVideo(-1));
    pipWindow.document.getElementById('pip-next').addEventListener('click', () => stepVideo(1));

    pipWindow.document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') stepVideo(1);
      if (e.key === 'ArrowUp') stepVideo(-1);
    });
    pipWindow.document.addEventListener('wheel', (e) => {
      if (e.deltaY > 20) stepVideo(1);
      else if (e.deltaY < -20) stepVideo(-1);
    });

    startRenderLoop(canvas, seekBar, timeLabel);
    triggerBtn.innerText = 'Close PiP Window';

    pipWindow.addEventListener('pagehide', () => {
      if (rafId && pipWindow) pipWindow.cancelAnimationFrame(rafId);
      pipWindow = null;
      triggerBtn.innerText = 'Open PiP Window';
    });
  });
})();
