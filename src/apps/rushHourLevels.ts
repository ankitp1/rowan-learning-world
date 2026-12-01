import type { RushHourLevel } from './rushHourLogic';

/**
 * Complete 40-Card Rush Hour Challenge Deck!
 * 10 Junior (2-4 moves) · 10 Beginner (5-8 moves) · 10 Intermediate (9-14 moves) · 10 Advanced (15-20 moves).
 * Every card is mathematically verified for zero overlaps and exact BFS optimal move count.
 */
export const RUSH_HOUR_LEVELS: RushHourLevel[] = [
  {
    "id": 1,
    "title": "Level 1: Clear the Road",
    "difficulty": "Junior",
    "minMoves": 2,
    "description": "Slide the yellow taxi up or down to let the red car escape!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      }
    ]
  },
  {
    "id": 2,
    "title": "Level 2: Cross Traffic",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Slide the green pickup up and the blue car out of the way.",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "c1",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c2",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      }
    ]
  },
  {
    "id": 3,
    "title": "Level 3: Two Big Trucks",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Make room between the delivery trucks!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Purple Truck",
        "icon": "🚛",
        "row": 1,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c1",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      }
    ]
  },
  {
    "id": 4,
    "title": "Level 4: School Bus Stop",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Slide the school bus and neighbors so the red racer can zoom out!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 2,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 0,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      }
    ]
  },
  {
    "id": 5,
    "title": "Level 5: Morning Commute",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Clear a lane through the morning traffic jam!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 5,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 2,
        "col": 2,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      }
    ]
  },
  {
    "id": 6,
    "title": "Level 6: Corner Bakery",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Slide the delivery cars to open the street!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 5,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 2,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 5,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      }
    ]
  },
  {
    "id": 7,
    "title": "Level 7: Sunny Boulevard",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Two quick slides unlock the highway!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      }
    ]
  },
  {
    "id": 8,
    "title": "Level 8: Park & Ride",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Move the blocking cars aside to reach the exit!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 0,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 2,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      }
    ]
  },
  {
    "id": 9,
    "title": "Level 9: Taxi Stand",
    "difficulty": "Junior",
    "minMoves": 3,
    "description": "Clear the busy taxi lane for the red racer!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 5,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 5,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      }
    ]
  },
  {
    "id": 10,
    "title": "Level 10: Junior Grand Prix",
    "difficulty": "Junior",
    "minMoves": 4,
    "description": "Your final Junior warm-up — clear the finish line!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      }
    ]
  },
  {
    "id": 11,
    "title": "Level 11: Main Street Gridlock",
    "difficulty": "Beginner",
    "minMoves": 5,
    "description": "Plan two steps ahead to untangle Main Street!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 5,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 2,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 0,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      }
    ]
  },
  {
    "id": 12,
    "title": "Level 12: Double Truck Block",
    "difficulty": "Beginner",
    "minMoves": 5,
    "description": "Slide the big trucks back and forth to make room!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 0,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      }
    ]
  },
  {
    "id": 13,
    "title": "Level 13: Highway Merge",
    "difficulty": "Beginner",
    "minMoves": 5,
    "description": "Open a pocket for the crossing vehicles!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 5,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 4,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      }
    ]
  },
  {
    "id": 14,
    "title": "Level 14: Tight Corner",
    "difficulty": "Beginner",
    "minMoves": 5,
    "description": "Work your way around the corner jam!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 2,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 3,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 5,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      }
    ]
  },
  {
    "id": 15,
    "title": "Level 15: Downtown Loop",
    "difficulty": "Beginner",
    "minMoves": 5,
    "description": "Shift cars in a loop to free Row 2!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 2,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 2,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 2,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      }
    ]
  },
  {
    "id": 16,
    "title": "Level 16: Cruiser Patrol",
    "difficulty": "Beginner",
    "minMoves": 6,
    "description": "Move the police cruiser and trucks to clear the road!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 3,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 4,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 3,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 2,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      }
    ]
  },
  {
    "id": 17,
    "title": "Level 17: Express Lane",
    "difficulty": "Beginner",
    "minMoves": 6,
    "description": "Create an express path straight to the exit!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 3,
        "col": 3,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 5,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 4,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      }
    ]
  },
  {
    "id": 18,
    "title": "Level 18: Bridge Approach",
    "difficulty": "Beginner",
    "minMoves": 7,
    "description": "Untangle the rush before the bridge!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 0,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 2,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 5,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 5,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      }
    ]
  },
  {
    "id": 19,
    "title": "Level 19: Harbor Delivery",
    "difficulty": "Beginner",
    "minMoves": 8,
    "description": "Slide the delivery trucks out of the harbor lot!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 2,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 3,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 0,
        "col": 3,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      }
    ]
  },
  {
    "id": 20,
    "title": "Level 20: Beginner Champion",
    "difficulty": "Beginner",
    "minMoves": 8,
    "description": "A classic 8-move jam to graduate from Beginner!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 3,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 3,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 5,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      }
    ]
  },
  {
    "id": 21,
    "title": "Level 21: The Quad Block",
    "difficulty": "Intermediate",
    "minMoves": 9,
    "description": "Four vehicles lock together — untangle them step by step!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 5,
        "col": 3,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 1,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 3,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 4,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#84cc16"
      }
    ]
  },
  {
    "id": 22,
    "title": "Level 22: Rush Hour Classic",
    "difficulty": "Intermediate",
    "minMoves": 9,
    "description": "Plan 3 moves ahead to unlock the exit lane!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 5,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 5,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 2,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#14b8a6"
      }
    ]
  },
  {
    "id": 23,
    "title": "Level 23: Three Long Trucks",
    "difficulty": "Intermediate",
    "minMoves": 9,
    "description": "Three 3-tile trucks make the parking lot extra tight!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 0,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 5,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 5,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 3,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#14b8a6"
      }
    ]
  },
  {
    "id": 24,
    "title": "Level 24: The Zig-Zag",
    "difficulty": "Intermediate",
    "minMoves": 10,
    "description": "Zig-zag cars across columns to let the red racer squeeze through!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 5,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 3,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 2,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 3,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      }
    ]
  },
  {
    "id": 25,
    "title": "Level 25: Midday Bottleneck",
    "difficulty": "Intermediate",
    "minMoves": 10,
    "description": "Free the trapped vertical car first!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 5,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 0,
        "col": 3,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "t4",
        "name": "Purple Truck",
        "icon": "🚛",
        "row": 2,
        "col": 2,
        "length": 3,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 2,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      }
    ]
  },
  {
    "id": 26,
    "title": "Level 26: City Center Snarl",
    "difficulty": "Intermediate",
    "minMoves": 11,
    "description": "A busy downtown intersection — clear the edges first!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 1,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "t4",
        "name": "Purple Truck",
        "icon": "🚛",
        "row": 4,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 3,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 5,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 5,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 4,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      }
    ]
  },
  {
    "id": 27,
    "title": "Level 27: Tanker Detour",
    "difficulty": "Intermediate",
    "minMoves": 11,
    "description": "Make space for the long tanker to slide past!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 2,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 3,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 3,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 5,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 2,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      }
    ]
  },
  {
    "id": 28,
    "title": "Level 28: Boxed In",
    "difficulty": "Intermediate",
    "minMoves": 11,
    "description": "Work from the outside in to unpack the center!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 2,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 2,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#84cc16"
      }
    ]
  },
  {
    "id": 29,
    "title": "Level 29: Bus Depot Maze",
    "difficulty": "Intermediate",
    "minMoves": 11,
    "description": "Shuffle buses and cruisers around the depot!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 2,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 0,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 5,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      }
    ]
  },
  {
    "id": 30,
    "title": "Level 30: Intermediate Ace",
    "difficulty": "Intermediate",
    "minMoves": 14,
    "description": "A crisp 14-move tactical traffic puzzle!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 2,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 0,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 5,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 2,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#14b8a6"
      }
    ]
  },
  {
    "id": 31,
    "title": "Level 31: Grand Central Lockup",
    "difficulty": "Advanced",
    "minMoves": 15,
    "description": "Every space counts in this intricate 15-move jam!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 5,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 0,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 3,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 1,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 4,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#14b8a6"
      }
    ]
  },
  {
    "id": 32,
    "title": "Level 32: Clockwork Traffic",
    "difficulty": "Advanced",
    "minMoves": 15,
    "description": "Slide vehicles forward and back like gears in a clock!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 1,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 2,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 1,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 5,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 5,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#14b8a6"
      },
      {
        "id": "c10",
        "name": "Sky Sedan",
        "icon": "🚙",
        "row": 0,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#0ea5e9"
      }
    ]
  },
  {
    "id": 33,
    "title": "Level 33: Bumper to Bumper",
    "difficulty": "Advanced",
    "minMoves": 15,
    "description": "Tightly packed lot — create a pocket to rotate cars!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 5,
        "col": 3,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 3,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 0,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#14b8a6"
      },
      {
        "id": "c10",
        "name": "Sky Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#0ea5e9"
      }
    ]
  },
  {
    "id": 34,
    "title": "Level 34: Rush Hour Gauntlet",
    "difficulty": "Advanced",
    "minMoves": 15,
    "description": "A deep multi-truck puzzle for family challengers!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 2,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 0,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "t4",
        "name": "Purple Truck",
        "icon": "🚛",
        "row": 5,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 5,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 1,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#14b8a6"
      },
      {
        "id": "c10",
        "name": "Sky Sedan",
        "icon": "🚙",
        "row": 2,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#0ea5e9"
      }
    ]
  },
  {
    "id": 35,
    "title": "Level 35: Metro Gridlock",
    "difficulty": "Advanced",
    "minMoves": 16,
    "description": "Unlock the hidden chain reaction in the center!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 4,
        "col": 2,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 2,
        "col": 0,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 3,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "t4",
        "name": "Purple Truck",
        "icon": "🚛",
        "row": 5,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 2,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 0,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      }
    ]
  },
  {
    "id": 36,
    "title": "Level 36: Skyscraper Garage",
    "difficulty": "Advanced",
    "minMoves": 16,
    "description": "Carefully clear the upper deck to free the trucks!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 2,
        "col": 3,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 5,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 3,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      }
    ]
  },
  {
    "id": 37,
    "title": "Level 37: Midnight Freight",
    "difficulty": "Advanced",
    "minMoves": 17,
    "description": "Heavy trucks block every lane — plan your sequence!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 0,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 0,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 1,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "t4",
        "name": "Purple Truck",
        "icon": "🚛",
        "row": 0,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 5,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 3,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 5,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      }
    ]
  },
  {
    "id": 38,
    "title": "Level 38: Spiral Jam",
    "difficulty": "Advanced",
    "minMoves": 17,
    "description": "Unwind the spiral one vehicle at a time!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 3,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 2,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#16a34a"
      },
      {
        "id": "t4",
        "name": "Purple Truck",
        "icon": "🚛",
        "row": 3,
        "col": 4,
        "length": 3,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 5,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 5,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 1,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 0,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#14b8a6"
      }
    ]
  },
  {
    "id": 39,
    "title": "Level 39: Master Driver",
    "difficulty": "Advanced",
    "minMoves": 18,
    "description": "18 optimal moves — a true traffic mastermind test!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 2,
        "col": 1,
        "length": 3,
        "orientation": "V",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 5,
        "length": 3,
        "orientation": "V",
        "color": "#2563eb"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 3,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 1,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 0,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 5,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 5,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 0,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 4,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#14b8a6"
      },
      {
        "id": "c10",
        "name": "Sky Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 2,
        "length": 2,
        "orientation": "H",
        "color": "#0ea5e9"
      }
    ]
  },
  {
    "id": 40,
    "title": "Level 40: Ultimate Rush Hour",
    "difficulty": "Advanced",
    "minMoves": 20,
    "description": "The 20-move final boss of the 40-card deck!",
    "vehicles": [
      {
        "id": "red",
        "name": "Red Racer",
        "icon": "🚗",
        "row": 2,
        "col": 0,
        "length": 2,
        "orientation": "H",
        "color": "#ef4444",
        "isTarget": true
      },
      {
        "id": "t1",
        "name": "Yellow Bus",
        "icon": "🚌",
        "row": 5,
        "col": 0,
        "length": 3,
        "orientation": "H",
        "color": "#facc15"
      },
      {
        "id": "t2",
        "name": "Blue Semi",
        "icon": "🚛",
        "row": 1,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#2563eb"
      },
      {
        "id": "t3",
        "name": "Green Tanker",
        "icon": "🚚",
        "row": 0,
        "col": 1,
        "length": 3,
        "orientation": "H",
        "color": "#16a34a"
      },
      {
        "id": "c1",
        "name": "Yellow Taxi",
        "icon": "🚕",
        "row": 1,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#eab308"
      },
      {
        "id": "c2",
        "name": "Cyan Cruiser",
        "icon": "🚓",
        "row": 3,
        "col": 0,
        "length": 2,
        "orientation": "V",
        "color": "#06b6d4"
      },
      {
        "id": "c3",
        "name": "Green Pickup",
        "icon": "🛻",
        "row": 5,
        "col": 4,
        "length": 2,
        "orientation": "H",
        "color": "#22c55e"
      },
      {
        "id": "c4",
        "name": "Blue Sedan",
        "icon": "🚙",
        "row": 1,
        "col": 4,
        "length": 2,
        "orientation": "V",
        "color": "#3b82f6"
      },
      {
        "id": "c5",
        "name": "Orange Bug",
        "icon": "🏎️",
        "row": 2,
        "col": 2,
        "length": 2,
        "orientation": "V",
        "color": "#f97316"
      },
      {
        "id": "c6",
        "name": "Pink Cruiser",
        "icon": "🚓",
        "row": 4,
        "col": 3,
        "length": 2,
        "orientation": "H",
        "color": "#ec4899"
      },
      {
        "id": "c7",
        "name": "Purple Sedan",
        "icon": "🚗",
        "row": 3,
        "col": 5,
        "length": 2,
        "orientation": "V",
        "color": "#a855f7"
      },
      {
        "id": "c8",
        "name": "Lime Bug",
        "icon": "🏎️",
        "row": 4,
        "col": 1,
        "length": 2,
        "orientation": "H",
        "color": "#84cc16"
      },
      {
        "id": "c9",
        "name": "Teal Pickup",
        "icon": "🛻",
        "row": 2,
        "col": 3,
        "length": 2,
        "orientation": "V",
        "color": "#14b8a6"
      }
    ]
  }
];
