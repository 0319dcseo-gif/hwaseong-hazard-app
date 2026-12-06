/**
 * TS 화성교통안전체험교육센터 — 실전 주행·급제동 스키드·충돌 음향 물리 합성기 (SoundFX)
 * 외부 오디오 파일 없이 Web Audio API만으로 타이어 스키드음, ABS 진동음, 경적, 금속 충돌음, 유리 파쇄음을 합성합니다.
 */
(function () {
  'use strict';

  var audioCtx = null;
  var muted = localStorage.getItem('hwaseong_hpt_mute') === '1';
  var ttsEnabled = localStorage.getItem('hwaseong_hpt_tts') !== '0';

  function stopSpeak() {
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {}
  }

  /**
   * 50~70대 고령 교육생용 또렷한 한국어 음성 안내 (Web Speech API TTS)
   */
  function isSilentHost() {
    return typeof window !== 'undefined' && !!window.HPT_SILENT_MODE;
  }

  function speak(text) {
    if (isSilentHost() || !ttsEnabled || !text) return;
    try {
      if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') return;
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = 'ko-KR';
      u.rate = 0.96;
      u.pitch = 1.0;
      u.volume = 1.0;
      var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].lang && voices[i].lang.toLowerCase().indexOf('ko') === 0) {
          u.voice = voices[i];
          break;
        }
      }
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function ensureCtx() {
    if (isSilentHost() || muted) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch (e) { return null; }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function createNoiseBuffer(ctx, durationSec) {
    var len = Math.floor(ctx.sampleRate * durationSec);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  /**
   * 적시 브레이크 작동 시: 날카로운 타이어 스키드 + ABS 펄스 + 짧은 방어 경적
   */
  function playEmergencyBrake() {
    var ctx = ensureCtx();
    if (!ctx) return;
    var now = ctx.currentTime;

    // 1) 타이어 아스팔트 마찰 스키드음 (Bandpass white noise + pitch sweep)
    var noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.55);
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(920, now + 0.5);
    bp.Q.value = 6.5;

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.005, now + 0.52);

    noise.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    noise.start(now);

    // 2) ABS 유압 작동 저주파 진동 (드드드득)
    var absOsc = ctx.createOscillator();
    absOsc.type = 'sawtooth';
    absOsc.frequency.setValueAtTime(28, now);
    var absGain = ctx.createGain();
    absGain.gain.setValueAtTime(0.16, now);
    absGain.gain.exponentialRampToValueAtTime(0.005, now + 0.42);
    absOsc.connect(absGain);
    absGain.connect(ctx.destination);
    absOsc.start(now);
    absOsc.stop(now + 0.45);
  }

  /**
   * 미인지 또는 지연 반응 시: BeamNG 스타일 묵직한 차체 금속 충돌 + 전면유리 파쇄음
   */
  function playCrashImpact() {
    var ctx = ensureCtx();
    if (!ctx) return;
    var now = ctx.currentTime;

    // 1) 저음역 차체 충격 쿵(Sub-bass thud)
    var sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.48);
    var subG = ctx.createGain();
    subG.gain.setValueAtTime(0.55, now);
    subG.gain.exponentialRampToValueAtTime(0.005, now + 0.52);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.54);

    // 2) 철판 구겨짐 & 파편 크런치 노이즈
    var crunch = ctx.createBufferSource();
    crunch.buffer = createNoiseBuffer(ctx, 0.75);
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now);
    lp.frequency.exponentialRampToValueAtTime(320, now + 0.72);
    var cG = ctx.createGain();
    cG.gain.setValueAtTime(0.45, now);
    cG.gain.exponentialRampToValueAtTime(0.008, now + 0.72);
    crunch.connect(lp);
    lp.connect(cG);
    cG.connect(ctx.destination);
    crunch.start(now);

    // 3) 전면유리 고주파 파쇄음 (Glass shatter)
    [2900, 4100, 5300].forEach(function (freq, idx) {
      var gl = ctx.createBufferSource();
      gl.buffer = createNoiseBuffer(ctx, 0.28);
      var hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = freq;
      hp.Q.value = 9;
      var gg = ctx.createGain();
      var t0 = now + 0.03 + idx * 0.035;
      gg.gain.setValueAtTime(0.18, t0);
      gg.gain.exponentialRampToValueAtTime(0.002, t0 + 0.25);
      gl.connect(hp);
      hp.connect(gg);
      gg.connect(ctx.destination);
      gl.start(t0);
    });
  }

  function playWarningBeep() {
    var ctx = ensureCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.003, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  window.SoundFX = {
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      localStorage.setItem('hwaseong_hpt_mute', muted ? '1' : '0');
      if (!muted) ensureCtx();
      return muted;
    },
    isTtsEnabled: function () { return ttsEnabled; },
    toggleTts: function () {
      ttsEnabled = !ttsEnabled;
      localStorage.setItem('hwaseong_hpt_tts', ttsEnabled ? '1' : '0');
      if (!ttsEnabled) stopSpeak();
      else speak('음성 안내가 켜졌습니다.');
      return ttsEnabled;
    },
    speak: speak,
    stopSpeak: stopSpeak,
    unlock: ensureCtx,
    playEmergencyBrake: playEmergencyBrake,
    playCrashImpact: playCrashImpact,
    playWarningBeep: playWarningBeep
  };
})();
