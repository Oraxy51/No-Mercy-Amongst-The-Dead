// Canonical Scenario Layout — Phase 1: Gas the Truck (12x12)
window.NM_SCENARIOS = {
  gasTheTruck: {
    id: "gasTheTruck",
    name: "Gas the Truck",
    width: 12,
    height: 12,
    activeCap: 8,
    initialAwareness: 0,
    buildGrid() {
      const grid = [];
      for (let y = 0; y < 12; y++) {
        const row = [];
        for (let x = 0; x < 12; x++) {
          row.push({
            x, y,
            terrain: "asphalt",
            walkable: true,
            cover: "none",
            light: "bright",
            searchable: false,
            searched: false,
            tag: "Street",
            prop: null,
            hp: null
          });
        }
        grid.push(row);
      }

      // Extraction Truck at A6-B7 -> (0,5)-(1,6)
      for (let y = 5; y <= 6; y++) {
        for (let x = 0; x <= 1; x++) {
          grid[y][x].terrain = "truck";
          grid[y][x].walkable = false;
          grid[y][x].cover = "full";
          grid[y][x].prop = "truck";
        }
      }
      grid[5][1].prop = "truck_rear"; // B6 rear fuel tank interaction

      // Fuel Pumps at D3-E4 -> (3,2)-(4,3)
      for (let y = 2; y <= 3; y++) {
        for (let x = 3; x <= 4; x++) {
          grid[y][x].terrain = "pump";
          grid[y][x].walkable = false;
          grid[y][x].cover = "half";
          grid[y][x].prop = "fuel_pump";
          grid[y][x].hp = 5;
        }
      }

      // Gas Station Convenience Store at G1-L6 -> (6,0)-(11,5)
      for (let y = 0; y <= 5; y++) {
        for (let x = 6; x <= 11; x++) {
          grid[y][x].terrain = "floor";
          grid[y][x].tag = "Gas Station / Kitchen";
          grid[y][x].light = "dim";
          // Outer walls with door openings
          const isWall = (x === 6 || y === 5) && !((x === 6 && y === 2) || (x === 8 && y === 5));
          if (isWall) {
            grid[y][x].terrain = "wall";
            grid[y][x].walkable = false;
            grid[y][x].cover = "full";
          }
        }
      }
      // Searchable nodes inside Convenience Store
      grid[1][8].searchable = true;
      grid[2][10].searchable = true;
      grid[4][9].searchable = true;

      // Dilapidated Shed at I10-L12 -> (8,9)-(11,11)
      for (let y = 9; y <= 11; y++) {
        for (let x = 8; x <= 11; x++) {
          grid[y][x].terrain = "floor";
          grid[y][x].tag = "Garage / Hardware";
          grid[y][x].light = "dark";
          const isWall = (x === 8 || y === 9) && !(x === 8 && y === 10);
          if (isWall) {
            grid[y][x].terrain = "wall";
            grid[y][x].walkable = false;
            grid[y][x].cover = "full";
          }
        }
      }
      grid[10][10].searchable = true;
      grid[11][9].searchable = true;

      // Extra outdoor search node near pump
      grid[4][4].searchable = true;
      grid[4][4].tag = "Garage / Hardware";

      return grid;
    },
    initialZombies: [
      { type: "Shambler", x: 5, y: 3, state: "Idle" },   // F4
      { type: "Shambler", x: 8, y: 2, state: "Roaming" }, // I3
      { type: "Shambler", x: 7, y: 10, state: "Idle" }   // H11
    ]
  }
};