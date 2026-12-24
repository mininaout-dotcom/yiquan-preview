(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const canvas = hero?.querySelector('canvas.water');
  const photo = hero?.querySelector('.still img');
  const video = hero?.querySelector('.film');
  if (!canvas || !photo || !window.WebGLRenderingContext) return;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  // Shore coordinates use fractions of the original photograph before CSS cropping.
  const level = .646;
  let visible = true, failed = false, draw, gl;
  let frame = 0, nextMove = 0, activeUntil = 0, lastDraw = 0;
  let touchStart;
  // In WebKit, isolate the decoded water strip before transferring to WebGL.
  // This avoids binding the native video surface to the transparent ripple layer.
  const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Chromium\//.test(navigator.userAgent);
  const strip = webkit ? document.createElement('canvas').getContext('2d', {alpha:false}) : null;
  let media, source;
  let width, height, top, sx, sy, ox, oy;
  const waves = new Float32Array(16);
  let index = 0;

  // Screen coordinates are measured from the top left. Only the exposed water
  // has a drawing buffer; the arch, trees and rocks stay at native resolution.
  const vertex = `
    attribute vec2 corner;
    uniform vec4 viewport;
    varying vec2 p;
    void main() {
      p = (corner * vec2(.5, -.5) + .5) * viewport.xy + viewport.zw;
      gl_Position = vec4(corner, 0., 1.);
    }`;

  const fragment = `
    precision highp float;
    uniform sampler2D scene;
    uniform vec4 crop;
    uniform vec4 sampleRect;
    uniform vec4 ripple[4];
    uniform float t, level, scale;
    varying vec2 p;
    void main() {
      vec2 uv = p * crop.xy + crop.zw;
      float rocks = .053 * (1.-smoothstep(.042,.056,uv.x))
                  + .07 * (1.-smoothstep(.295,.31,uv.x))
                  + .034 * (1.-smoothstep(.49,.505,uv.x));
      float platform = smoothstep(.632,.64,uv.x) * (.023 + .282 * max(0.,uv.x-.64));
      float edge = level + rocks + platform;
      float depth = uv.y - edge;
      float mask = smoothstep(.001,.036,depth) * smoothstep(0.,.008,1.-uv.y);
      if (mask <= .0) discard;

      // Only displace the travelling crests. The movie itself remains visible
      // everywhere else, including the still centre after a ring passes.
      vec2 q = p / scale;
      vec2 shift = vec2(0.);

      for(int i=0;i<4;i++) {
        vec4 wave = ripple[i];
        float age = t - wave.z;
        if(wave.w == 0. || age < 0. || age > 1.65) continue;
        vec2 delta = q-wave.xy;
        // Project a travelling, dispersive wave train onto a shallow plane.
        delta.y /= clamp(.18 + delta.y*.0017 + depth*.24,.15,.33);
        float radius = length(delta);
        float phase = radius - age*85.;
        float spread = 18.+age*12.;
        if (abs(phase) > 2.*spread) continue;
        float energy = exp(-phase*phase/(spread*spread)-age*1.25);
        float slope = sin(phase*.195 + .18*sin(q.x*.08+q.y*.31+t));
        shift += delta/(radius+.5) * vec2(1.15,2.25) * energy * slope * wave.w
                 * smoothstep(0.,.14,age) * (1.-smoothstep(1.0,1.65,age));
      }
      shift /= max(1.,length(shift)/1.55);
      float alpha = .78*mask*smoothstep(.03,.63,length(shift));
      if (alpha <= 0.) discard;
      vec2 refracted = uv + shift * scale * crop.xy * mask;
      refracted.y = max(refracted.y, edge);
      vec3 color = texture2D(scene, (refracted - sampleRect.xy) * sampleRect.zw).rgb;
      gl_FragColor = vec4(color * alpha, alpha);
    }`;

  function init() {
    gl = canvas.getContext('webgl', { alpha:true, antialias:false, depth:false, stencil:false,
      premultipliedAlpha:true, powerPreference:'low-power' });
    if (!gl) return;
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, vertex);
    attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const attr = gl.getAttribLocation(program, 'corner');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const loc = name => gl.getUniformLocation(program, name);
    const u = ['viewport','crop','level','scale','t','ripple[0]','sampleRect'].map(loc);
    let previous, oldWidth, oldHeight, oldSource;
    return time => {
      const live = media === video;
      const key = live ? (video.getVideoPlaybackQuality?.().totalVideoFrames || video.currentTime) : source;
      const w = width, h = height;
      if (oldSource !== source || oldWidth !== w || oldHeight !== h) {
        oldWidth = w; oldHeight = h; oldSource = source;
        previous = undefined;
        const ratio = Math.min(devicePixelRatio, 1.25, 2560/w, maxTexture/w);
        canvas.width = Math.round(w*ratio);
        canvas.height = Math.max(1,Math.round((h-top)*ratio));
        canvas.style.top = top+'px';
        canvas.style.height = (h-top)+'px';
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.uniform4f(u[0], w,h-top,0,top);
        gl.uniform4f(u[1],1/sx,1/sy,ox/sx,oy/sy);
        gl.uniform1f(u[2],level);
        gl.uniform1f(u[3], size());
        if (strip) {
          strip.canvas.width = canvas.width;
          strip.canvas.height = canvas.height;
          gl.uniform4f(u[6], ox/sx,(top+oy)/sy,sx/w,sy/(h-top));
        } else {
          gl.uniform4f(u[6], 0,0,1,1);
        }
      }
      if (previous !== key) {
        const iw = media.videoWidth || media.naturalWidth;
        const ih = media.videoHeight || media.naturalHeight;
        if (strip) {
          strip.drawImage(media, ox*iw/sx, (top+oy)*ih/sy, w*iw/sx, (h-top)*ih/sy,
                          0,0,canvas.width,canvas.height);
        } else if (Math.max(iw, ih) > maxTexture) {
          disable();
          return;
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, strip ? strip.canvas : media);
        previous = key;
      }
      gl.uniform1f(u[4],time);
      gl.uniform4fv(u[5],waves);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES,0,3);
      canvas.hidden = false;
    };
  }

  const size = () => Math.min(1.45, Math.max(.61, sy/900));
  function pointer(e) {
    if (!media || !width || e.target.closest('button,a,input,summary,[role=button]')) return;
    const time = performance.now()/1000;
    const hover = e.type === 'pointermove';
    if (hover && (e.pointerType !== 'mouse' || time < nextMove)) return;
    const box = canvas.parentElement.getBoundingClientRect();
    const x = (e.clientX-box.left)*width/box.width;
    const y = (e.clientY-box.top)*height/box.height;
    if (y < top || y > height || x<0 || x>width) return;
    const u = (x+ox)/sx, v = (y+oy)/sy;
    const rocks = (u < .056 ? .053 : 0) + (u < .31 ? .07 : 0) + (u < .505 ? .034 : 0);
    const platform = u < .632 ? 0 : .023 + .282 * Math.max(0,u-.64);
    if (v < level + rocks + platform) return;
    waves.set([x/size(), y/size(), time, hover ? .78 : .95], index);
    index = (index+4)%waves.length;
    activeUntil = time+1.65;
    nextMove = time+.39;
    if (!frame) frame = requestAnimationFrame(update);
  }
  function update(now) {
    if (now/1000 >= activeUntil) return stop();
    frame = requestAnimationFrame(update);
    if (now - lastDraw < 31) return;
    lastDraw = now;
    if (media === video && video.readyState < 2) {
      canvas.hidden = true;
      return;
    }
    try {
      draw ||= init();
      if (draw) draw(now/1000);
      else disable();
    } catch { disable(); }
  }
  function disable() { failed = true; sync(); }
  function stop() {
    cancelAnimationFrame(frame);
    frame = nextMove = 0;
    canvas.hidden = true;
    waves.fill(0);
  }
  function sync() {
    stop();
    media = null;
    if (failed || !visible || document.hidden || !motion.matches || root.matches('.paused,.resting')) return;
    const target = hero.classList.contains('has-film') ? video : photo;
    if (!target || target.currentSrc.startsWith('file:')) return;
    const iw = target.videoWidth || target.naturalWidth, ih = target.videoHeight || target.naturalHeight;
    if (!iw || !ih) return;
    media = target;
    source = target.currentSrc;
    width = canvas.parentElement.clientWidth;
    height = canvas.parentElement.clientHeight;
    const fit = Math.max(width/iw,height/ih);
    const pos = getComputedStyle(media).objectPosition.split(' ').map(v => v.endsWith('%') ? parseFloat(v) : 50);
    sx = iw*fit; sy = ih*fit;
    ox = (sx-width)*pos[0]/100; oy = (sy-height)*pos[1]/100;
    top = Math.max(0, Math.min(height-1, Math.floor(level*sy-oy)));
  }
  hero.addEventListener('pointermove',pointer,{passive:true});
  hero.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') pointer(e);
    else touchStart = e;
  },{passive:true});
  hero.addEventListener('pointerup', e => {
    if (touchStart?.pointerId === e.pointerId &&
        Math.hypot(e.clientX - touchStart.clientX, e.clientY - touchStart.clientY) < 9) pointer(e);
    touchStart = null;
  },{passive:true});
  hero.addEventListener('pointercancel', () => { touchStart=null; },{passive:true});
  window.addEventListener('scroll', () => { if (frame) stop(); },{passive:true});
  photo.addEventListener('load',sync);
  window.addEventListener('resize',sync);
  canvas.addEventListener('webglcontextlost',disable);
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  // Ignore scrolling classes and repeated playback events. Clearing a wave
  // is only necessary if the visible scene or playback state has changed.
  const changes = new MutationObserver(() => {
    const stopped = root.matches('.paused,.resting');
    const target = hero.classList.contains('has-film') ? video : photo;
    if (stopped ? media : media !== target) sync();
  });
  for (const element of [root, hero]) changes.observe(element,{attributes:true,attributeFilter:['class']});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
  }
  sync();
})();
