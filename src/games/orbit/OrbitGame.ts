import * as THREE from 'three';
import { loadProgress, saveProgress } from '../../shared/storage';
import type { GameContext } from '../../app/AppShell';

interface Debris {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  grabbed: boolean;
}

export class OrbitGame {
  private ctx: GameContext | null = null;
  private container: HTMLElement | null = null;
  private controlsEl: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private ship: THREE.Mesh | null = null;
  private station: THREE.Mesh | null = null;
  private debris: Debris[] = [];
  private raf = 0;
  private keys: Record<string, boolean> = {};
  private vel = new THREE.Vector3();
  private grabbed: Debris | null = null;
  private level = 0;
  private collected = 0;
  private target = 5;
  private debrisCount = 12;
  private startTime = 0;
  private finished = false;
  private onKey = (e: KeyboardEvent, down: boolean) => { this.keys[e.code] = down; };
  private grabHandler = (e: KeyboardEvent) => { if (e.code !== 'Space') return; this.toggleGrab(); };

  mount(ctx: GameContext) {
    this.ctx = ctx;
    this.container = ctx.container;
    const progress = loadProgress('orbit-salvage');
    this.level = progress.clearedStages.length;
    this.target = 5 + this.level * 3;
    this.debrisCount = 12 + this.level * 4;
    const w = ctx.container.clientWidth || window.innerWidth || 800;
    const h = ctx.container.clientHeight || window.innerHeight || 600;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050814);
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
    this.camera.position.set(0, 8, 16);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(w, h);
    ctx.container.appendChild(this.renderer.domElement);

    // lights
    const amb = new THREE.AmbientLight(0x404060, 0.6);
    this.scene.add(amb);
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(5, 10, 5);
    this.scene.add(dir);

    // stars
    const starGeo = new THREE.BufferGeometry();
    const starCount = 500;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i++) positions[i] = (Math.random() - 0.5) * 200;
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 });
    this.scene.add(new THREE.Points(starGeo, starMat));

    // station
    const stationGeo = new THREE.BoxGeometry(6, 4, 6);
    const stationMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, metalness: 0.7, roughness: 0.3 });
    this.station = new THREE.Mesh(stationGeo, stationMat);
    this.station.position.set(0, 0, 0);
    this.scene.add(this.station);

    // ship
    const shipGeo = new THREE.ConeGeometry(0.6, 2, 8);
    const shipMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, metalness: 0.5, roughness: 0.4 });
    this.ship = new THREE.Mesh(shipGeo, shipMat);
    this.ship.position.set(0, 0, 12);
    this.ship.rotation.x = Math.PI / 2;
    this.scene.add(this.ship);

    // debris
    for (let i = 0; i < this.debrisCount; i++) {
      const geo = new THREE.IcosahedronGeometry(0.5, 0);
      const mat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.5 });
      const m = new THREE.Mesh(geo, mat);
      m.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 30);
      this.scene.add(m);
      this.debris.push({ mesh: m, vel: new THREE.Vector3((Math.random()-0.5)*0.02, (Math.random()-0.5)*0.02, (Math.random()-0.5)*0.02), grabbed: false });
    }

    // hud text
    const info = document.createElement('div');
    info.id = 'orbit-info';
    info.style.cssText = 'position:absolute;bottom:8px;left:8px;color:#94a3b8;font-size:12px;pointer-events:none;';
    info.textContent = `Orbit Salvage L${this.level + 1} - 목표 ${this.target}개. WASD 이동, Q/E 상하, Space 포획/해제.`;
    ctx.container.appendChild(info);
    this.addMobileControls(ctx.container);

    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    // grab key
    window.addEventListener('keydown', this.grabHandler);

    const onResize = () => {
      if (!this.container || !this.camera || !this.renderer) return;
      const w = this.container.clientWidth || 800;
      const h = this.container.clientHeight || 600;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    (this as any)._onResize = onResize;

    this.startTime = performance.now();
    this.animate();
  }

  setKey(code: string, down: boolean) { this.keys[code] = down; }
  triggerGrab() { this.toggleGrab(); }

  toggleGrab() {
    if (this.grabbed) {
      // release
      this.grabbed.grabbed = false;
      this.grabbed.vel.copy(this.vel).multiplyScalar(0.5);
      this.grabbed = null;
      return;
    }
    // find nearest debris within range
    let nearest: Debris | null = null;
    let best = 3;
    for (const d of this.debris) {
      if (d.grabbed) continue;
      const dist = d.mesh.position.distanceTo(this.ship!.position);
      if (dist < best) { best = dist; nearest = d; }
    }
    if (nearest) {
      nearest.grabbed = true;
      this.grabbed = nearest;
    }
  };

  private addMobileControls(container: HTMLElement) {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;bottom:12px;right:12px;display:grid;grid-template-columns:repeat(3,44px);gap:6px;z-index:6;';
    const mk = (label: string, code: string) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = 'padding:8px;border-radius:6px;border:none;background:rgba(94,234,212,.8);color:#0b1020;font-weight:700;';
      b.addEventListener('pointerdown', () => this.setKey(code, true));
      b.addEventListener('pointerup', () => this.setKey(code, false));
      b.addEventListener('pointerleave', () => this.setKey(code, false));
      return b;
    };
    const grab = document.createElement('button');
    grab.textContent = 'Grab';
    grab.style.cssText = 'padding:8px;border-radius:6px;border:none;background:rgba(244,114,182,.9);color:#0b1020;font-weight:700;grid-column:span 3;';
    grab.addEventListener('pointerdown', () => this.triggerGrab());
    wrap.appendChild(mk('W', 'KeyW'));
    wrap.appendChild(mk('Q↑', 'KeyQ'));
    wrap.appendChild(mk('E↓', 'KeyE'));
    // arrange second row
    const row2 = document.createElement('div');
    row2.style.cssText = 'display:contents;';
    wrap.appendChild(mk('A', 'KeyA'));
    wrap.appendChild(mk('S', 'KeyS'));
    wrap.appendChild(mk('D', 'KeyD'));
    wrap.appendChild(grab);
    container.appendChild(wrap);
    this.controlsEl = wrap;
  }

  private animate = () => {
    if (this.finished) return;
    this.raf = requestAnimationFrame(this.animate);
    const dt = 1 / 60;

    // thrust
    const thrust = 0.02;
    if (this.keys['KeyW']) this.vel.z -= thrust;
    if (this.keys['KeyS']) this.vel.z += thrust;
    if (this.keys['KeyA']) this.vel.x -= thrust;
    if (this.keys['KeyD']) this.vel.x += thrust;
    if (this.keys['KeyQ']) this.vel.y += thrust;
    if (this.keys['KeyE']) this.vel.y -= thrust;
    // damping
    this.vel.multiplyScalar(0.96);
    this.ship!.position.add(this.vel);

    // grabbed debris follows ship
    if (this.grabbed) {
      this.grabbed.mesh.position.lerp(this.ship!.position, 0.3);
      this.grabbed.mesh.position.y += 0.6;
    }

    // debris drift + collision-ish
    for (const d of this.debris) {
      if (d.grabbed) continue;
      d.mesh.position.add(d.vel);
      d.mesh.rotation.x += 0.01;
      // bounce boundary
      if (Math.abs(d.mesh.position.x) > 40) d.vel.x *= -1;
      if (Math.abs(d.mesh.position.y) > 20) d.vel.y *= -1;
      if (Math.abs(d.mesh.position.z) > 40) d.vel.z *= -1;
    }

    // docking check: if grabbed null and debris near station? Actually when ship carries debris to station, release auto-collect
    // Auto collect: if grabbed debris within station radius, count
    if (this.grabbed) {
      const distToStation = this.grabbed.mesh.position.distanceTo(this.station!.position);
      if (distToStation < 4) {
        // collect
        this.scene!.remove(this.grabbed.mesh);
        this.grabbed.grabbed = false;
        this.grabbed = null;
        this.collected++;
        if (this.collected >= this.target) {
          this.finish(true);
        }
      }
    }

    // camera follow
    this.camera!.position.lerp(new THREE.Vector3(this.ship!.position.x, this.ship!.position.y + 8, this.ship!.position.z + 16), 0.05);
    this.camera!.lookAt(this.ship!.position);

    this.renderer!.render(this.scene!, this.camera!);
  };

  private finish(cleared: boolean) {
    if (this.finished) return;
    this.finished = true;
    cancelAnimationFrame(this.raf);
    const time = (performance.now() - this.startTime) / 1000;
    const score = cleared ? this.collected * 200 + Math.max(0, 500 - Math.floor(time * 2)) + this.level * 100 : 0;
    if (cleared) {
      const p = loadProgress('orbit-salvage');
      if (!p.clearedStages.includes(this.level)) p.clearedStages.push(this.level);
      if (!p.bestScore || score > p.bestScore) p.bestScore = score;
      saveProgress('orbit-salvage', p);
    }
    this.ctx?.onExit({ gameId: 'orbit-salvage', score, time, cleared });
  }

  dispose() {
    if (this.controlsEl && this.controlsEl.parentNode) this.controlsEl.parentNode.removeChild(this.controlsEl);
    this.controlsEl = null;
    this.finished = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.grabHandler);
    const onResize = (this as any)._onResize;
    if (onResize) window.removeEventListener('resize', onResize);
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode) this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    const info = this.container?.querySelector('#orbit-info');
    if (info) info.remove();
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.ship = null;
    this.station = null;
    this.debris = [];
    this.grabbed = null;
    this.ctx = null;
  }
}