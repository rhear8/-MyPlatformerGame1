var config = {
  type: Phaser.AUTO,
  width: 800,
  height: 400,
  backgroundColor: "#1a1a2e",
  physics: {
    default: "matter",
    matter: {
      gravity: { y: 2 }, // how fast things fall (Matter units — tune this value)
      debug: false, // set to true to see physics body outlines
    },
  },
  scene: {
    preload: preload,
    create: create,
    update: update,
  },
};

var game = new Phaser.Game(config);

function preload() {
  // Background grid texture
  this.load.image("grid", "assets/2d/Background/Grid.png");

  // Tiled map and tileset image
  this.load.tilemapTiledJSON("level1", "maps/level1.tmj");
  this.load.image("terrain", "assets/2d/Terrain/Terrain (16x16).png");

  // Player assets — defined in player.js
  playerPreload(this);
}

function create() {
  // Build the tilemap from the loaded JSON file
  var map = this.make.tilemap({ key: "level1" });
  // 'Terrain' must match the tileset name inside level1.tmj
  var tileset = map.addTilesetImage("Terrain", "terrain");

  // Grid background — added first so it renders behind everything
  this.add
    .tileSprite(0, 0, map.widthInPixels, map.heightInPixels, "grid")
    .setOrigin(0, 0);

  // Ground tile layer — mark all non-empty tiles for collision
  var groundLayer = map.createLayer("ground", tileset, 0, 0);
  groundLayer.setCollisionByExclusion([-1]);
  // Convert each colliding tile into a Matter static physics body
  this.matter.world.convertTilemapLayer(groundLayer);

  // Read the spawn position from the Tiled object layer
  var spawnLayer = map.getObjectLayer("spawnpoints");
  var spawn = spawnLayer.objects.find(function (obj) {
    return obj.name === "player";
  });

  // Create the player at the spawn point — defined in player.js
  var player = playerCreate(this, spawn.x, spawn.y, groundLayer);

  // Camera follows the player and stays within the map
  this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
  this.cameras.main.startFollow(player);
  // Matter world bounds — invisible walls and floor/ceiling around the map
  this.matter.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

  // Arrow key input
  this.cursors = this.input.keyboard.createCursorKeys();

  // Attach to the scene so update() can access them
  this.player = player;
}

function update() {
  // Movement and animation — defined in player.js
  playerUpdate(this.player, this.cursors);
}
