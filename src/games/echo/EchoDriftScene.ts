import Phaser from 'phaser';

interface SwitchObj { x: number; y: number; sprite: Phaser.GameObjects.Rectangle; active: boolean; }

export class EchoDriftScene extends Phaser.Scene {
  levelIndex: number;
  player!: Phaser.Physics.Arcade.Sprite;
  ghost!: Phaser.Physics.Arcade.Sprite;
  platforms!: Phaser.Physics.Arcade.StaticGroup;
  switches: SwitchObj[] = [];
  door!: Phaser.GameObjects.Rectangle;
  exit!: Phaser.GameObjects.Rectangle;
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  record: { x: number; y: number }[] = [];
  ghostStarted = false;
  ghostIndex = 0;
  ghostDelay = 180;
  onExit: (result: { score: number; time: number; cleared: boolean }) => void = () => {};
  startTime = 0;
  cleared = false;
  coyote = 0;
  jumpBuffer = 0;
  touchLeft = false;
  touchRight = false;
  touchJump = false;

  constructor(levelIndex = 0) {
    super('EchoDrift');
    this.levelIndex = Math.min(Math.max(levelIndex, 0), 2);
  }

  private levelData(w: number, h: number) {
    if (this.levelIndex === 0) {
      return {
        plats: [
          { x: 160, y: h - 120, w: 120, h: 16 },
          { x: 340, y: h - 200, w: 120, h: 16 },
          { x: 520, y: h - 130, w: 120, h: 16 },
          { x: 700, y: h - 210, w: 120, h: 16 },
        ],
        switches: [{ x: 340, y: h - 216 }],
        doorX: 760,
      };
    }
    if (this.levelIndex === 1) {
      return {
        plats: [
          { x: 120, y: h - 140, w: 110, h: 16 },
          { x: 300, y: h - 220, w: 110, h: 16 },
          { x: 480, y: h - 150, w: 110, h: 16 },
          { x: 650, y: h - 230, w: 110, h: 16 },
        ],
        switches: [{ x: 300, y: h - 236 }],
        doorX: 780,
      };
    }
    return {
      plats: [
        { x: 120, y: h - 140, w: 100, h: 16 },
        { x: 300, y: h - 220, w: 100, h: 16 },
        { x: 480, y: h - 150, w: 100, h: 16 },
        { x: 650, y: h - 230, w: 100, h: 16 },
      ],
      switches: [{ x: 300, y: h - 236 }, { x: 650, y: h - 246 }],
      doorX: Math.min(w - 40, 780),
    };
  }

  allSwitchesActive(): boolean {
    return this.switches.length > 0 && this.switches.every((s) => s.active);
  }

  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor('#0b1020');

    this.platforms = this.physics.add.staticGroup();
    const addPlat = (x: number, y: number, pw: number, ph: number) => {
      const r = this.add.rectangle(x, y, pw, ph, 0x2a3558);
      this.physics.add.existing(r, true);
      this.platforms.add(r);
    };
    addPlat(w / 2, h - 20, w, 40);
    const data = this.levelData(w, h);
    data.plats.forEach((p) => addPlat(p.x, p.y, p.w, p.h));

    const pGfx = this.add.graphics();
    pGfx.fillStyle(0x5eead4, 1); pGfx.fillCircle(12, 12, 12);
    pGfx.generateTexture('player', 24, 24);
    pGfx.destroy();
    this.player = this.physics.add.sprite(60, h - 80, 'player');
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.platforms);

    const gGfx = this.add.graphics();
    gGfx.fillStyle(0xf472b6, 0.6); gGfx.fillCircle(12, 12, 12);
    gGfx.generateTexture('ghost', 24, 24);
    gGfx.destroy();
    this.ghost = this.physics.add.sprite(-100, -100, 'ghost');
    this.ghost.setAlpha(0.6);
    this.ghost.body!.enable = false;

    data.switches.forEach((sw) => {
      const s = this.add.rectangle(sw.x, sw.y, 24, 12, 0xf472b6);
      this.physics.add.existing(s, true);
      const obj: SwitchObj = { x: sw.x, y: sw.y, sprite: s, active: false };
      this.switches.push(obj);
      const activate = () => this.activateSwitch(obj);
      this.physics.add.overlap(this.ghost, s, activate);
      this.physics.add.overlap(this.player, s, activate);
    });

    this.door = this.add.rectangle(data.doorX, h - 60, 20, 80, 0x5eead4);
    this.physics.add.existing(this.door, true);
    this.physics.add.collider(this.player, this.door, () => {
      if (!this.allSwitchesActive()) {
        // block
      }
    });

    this.exit = this.add.rectangle(w - 40, h - 60, 30, 60, 0xfacc15);
    this.physics.add.existing(this.exit, true);
    this.physics.add.overlap(this.player, this.exit, () => this.finish(true));

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      A: this.input.keyboard!.addKey('A'),
      D: this.input.keyboard!.addKey('D'),
      W: this.input.keyboard!.addKey('W'),
      SPACE: this.input.keyboard!.addKey('SPACE'),
    };

    this.startTime = this.time.now;
    this.add.text(8, 8, `Echo Drift L${this.levelIndex + 1} - 스위치를 모두 활성화해 문을 여세요.`, { fontSize: '12px', color: '#94a3b8' });
  }

  activateSwitch(sw: SwitchObj) {
    if (sw.active) return;
    sw.active = true;
    sw.sprite.setFillStyle(0x22c55e);
    if (this.allSwitchesActive()) {
      (this.door.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      this.door.setVisible(false);
    }
  }

  update() {
    if (this.cleared) return;
    const speed = 160;
    let vx = 0;
    if (this.cursors.left.isDown || this.wasd.A.isDown) vx = -speed;
    if (this.cursors.right.isDown || this.wasd.D.isDown) vx = speed;
    this.player.setVelocityX(vx);

    const onGround = this.player.body!.blocked.down;
    if (onGround) this.coyote = 100; else this.coyote = Math.max(0, this.coyote - 16.67);
    if (this.cursors.up.isDown || this.wasd.W.isDown || this.wasd.SPACE.isDown || this.touchJump) this.jumpBuffer = 100; else this.jumpBuffer = Math.max(0, this.jumpBuffer - 16.67);

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.player.setVelocityY(-360);
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.touchJump = false;
    }

    this.record.push({ x: this.player.x, y: this.player.y });

    if (!this.ghostStarted && this.record.length > this.ghostDelay) {
      this.ghostStarted = true;
      this.ghost.body!.enable = true;
      this.ghost.x = this.record[0].x;
      this.ghost.y = this.record[0].y;
    }
    if (this.ghostStarted) {
      if (this.ghostIndex < this.record.length - this.ghostDelay) {
        const r = this.record[this.ghostIndex];
        this.ghost.x = r.x;
        this.ghost.y = r.y;
        this.ghostIndex++;
      }
    }

    // block player if door closed
    if (!this.allSwitchesActive()) {
      // if overlapping door, push back
      if (this.physics.overlap(this.player, this.door)) {
        if (this.player.body!.velocity.x > 0) this.player.x = this.door.x - 20;
        else if (this.player.body!.velocity.x < 0) this.player.x = this.door.x + 20;
      }
    }

    if (this.player.y > this.scale.height + 50) {
      this.player.setPosition(60, this.scale.height - 80);
      this.player.setVelocity(0, 0);
    }
  }

  finish(cleared: boolean) {
    if (this.cleared) return;
    this.cleared = true;
    const time = (this.time.now - this.startTime) / 1000;
    const score = cleared ? Math.max(100, 1000 - Math.floor(time * 10) + this.levelIndex * 100) : 0;
    this.onExit({ score, time, cleared });
  }
}