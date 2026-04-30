// ─────────────────────────────────────────────
//  player.js — Pink Man player character
//  Edit this file to change how the player looks and feels.
// ─────────────────────────────────────────────

// ── Tuning values ──────────────────────────────
var PLAYER_SPEED = 5; // horizontal speed (Matter px/frame — approx 300 px/sec at 60fps)
var PLAYER_JUMP = -15; // jump velocity (Matter px/frame — negative = upward, more negative = higher)
var PLAYER_CHAR = "Pink Man"; // folder name inside assets/2d/Main Characters/

// ── Asset loading ──────────────────────────────
// Called from preload() in game.js
function playerPreload(scene) {
  var base = "assets/2d/Main Characters/" + PLAYER_CHAR + "/";
  scene.load.spritesheet("player-idle", base + "Idle (32x32).png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  scene.load.spritesheet("player-run", base + "Run (32x32).png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  scene.load.spritesheet("player-jump", base + "Jump (32x32).png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  scene.load.spritesheet("player-fall", base + "Fall (32x32).png", {
    frameWidth: 32,
    frameHeight: 32,
  });
  scene.load.audio(
    "jump-sfx",
    "assets/audio/GameSFX/Bounce Jump/Retro Jump Simple C2 02.wav",
  ); // jump sound effect
}

// ── Create player sprite + animations ──────────
// Called from create() in game.js. Returns the player sprite.
function playerCreate(scene, x, y, groundLayer) {
  // Create the player sprite using Matter physics (not Arcade)
  var player = scene.matter.add.sprite(x, y, "player-idle");
  player.setFixedRotation(); // prevent the player from tipping/spinning on collision
  player.setFriction(0); // no side friction — prevents sticking to walls
  player.setFrictionAir(0.02); // light air drag

  // Ground detection — Matter has no built-in blocked.down like Arcade.
  // Strategy: reset a flag before each physics step, then set it to true
  // if any active collision has a mostly-vertical normal (floor or ceiling).
  // playerUpdate then uses velocity.y to tell floor from ceiling.
  player.isTouchingFloor = false;

  // 1. Snapshot velocity and clear the flag before each physics step
  scene.matter.world.on("beforeupdate", function () {
    // Save velocity BEFORE Matter resolves collisions this step.
    // A ceiling hit will zero velocity.y by the time collisionactive fires,
    // so we need the pre-resolution value to tell floor from ceiling.
    player.preStepVelocityY = player.body.velocity.y;
    player.isTouchingFloor = false;
  });

  // 2. Shared check used by both handlers below
  function checkFloorContact(event) {
    event.pairs.forEach(function (pair) {
      if (pair.bodyA !== player.body && pair.bodyB !== player.body) {
        return;
      }
      if (!pair.collision || !pair.collision.normal) {
        return;
      }
      // A mostly-vertical normal means a horizontal surface (floor or ceiling).
      // Use the pre-step velocity to tell them apart:
      //   floor  — player was falling or standing still (preStepVelocityY ≥ 0)
      //   ceiling — player was moving upward (preStepVelocityY < 0)
      var nx = pair.collision.normal.x;
      var ny = pair.collision.normal.y;
      if (Math.abs(ny) > Math.abs(nx) && player.preStepVelocityY >= -0.5) {
        player.isTouchingFloor = true;
      }
    });
  }

  // collisionstart fires only on the FIRST frame of a new contact;
  // collisionactive fires every frame the contact continues.
  // Both are needed to catch ground on landing and while standing.
  scene.matter.world.on("collisionstart", checkFloorContact);
  scene.matter.world.on("collisionactive", checkFloorContact);

  // Animations — edit frameRate to speed up or slow down
  scene.anims.create({
    key: "idle",
    frames: scene.anims.generateFrameNumbers("player-idle", {
      start: 0,
      end: 10,
    }),
    frameRate: 11,
    repeat: -1, // loop forever
  });
  scene.anims.create({
    key: "run",
    frames: scene.anims.generateFrameNumbers("player-run", {
      start: 0,
      end: 11,
    }),
    frameRate: 12,
    repeat: -1,
  });
  scene.anims.create({
    key: "jump",
    frames: scene.anims.generateFrameNumbers("player-jump", {
      start: 0,
      end: 0,
    }),
    frameRate: 1,
    repeat: 0,
  });
  scene.anims.create({
    key: "fall",
    frames: scene.anims.generateFrameNumbers("player-fall", {
      start: 0,
      end: 0,
    }),
    frameRate: 1,
    repeat: 0,
  });

  return player;
}

// ── Movement + animation each frame ────────────
// Called from update() in game.js.
function playerUpdate(player, cursors) {
  // isTouchingFloor is set by collision events each physics step
  var onGround = player.isTouchingFloor; // true when standing on a tile

  // Left / right movement
  if (cursors.left.isDown) {
    player.setVelocityX(-PLAYER_SPEED);
    player.setFlipX(true); // face left
  } else if (cursors.right.isDown) {
    player.setVelocityX(PLAYER_SPEED);
    player.setFlipX(false); // face right
  } else {
    player.setVelocityX(0);
  }

  // Jump — only allowed while on the ground
  if (cursors.up.isDown && onGround) {
    player.setVelocityY(PLAYER_JUMP);
  }

  // Play jump sound once per keypress (JustDown prevents repeating every frame)
  if (Phaser.Input.Keyboard.JustDown(cursors.up) && onGround) {
    player.scene.sound.play("jump-sfx");
  }

  // Play the right animation based on what the player is doing
  if (!onGround) {
    if (player.body.velocity.y < 0) {
      player.anims.play("jump", true);
    } else {
      player.anims.play("fall", true);
    }
  } else if (cursors.left.isDown || cursors.right.isDown) {
    player.anims.play("run", true);
  } else {
    player.anims.play("idle", true);
  }
}
