# Reusable set blocks
Each file is the `// ======== ROOM: ... ========` block for world.ts (paste it in place of the current room block, before `private shotSun(`).
- classroom.ts.txt: board, alphabet strip, EXIT door, teacher desk, 3x4 pupil desks. Needs story exports ROOM, BOARD, DOOR, TDESK, ROWS, COLS, SDESK_H, HERO.
- office.ts.txt: boss's office (city window, EXIT door, desk + "THE BOSS" nameplate, leather chair, INTEGRITY poster). Needs ROOM, DESK, DOOR, WINDOW, BOSS_P, GUY_P.
- living_room.ts.txt: desi living room (sofa, tea table, rug, photos, ceiling fan). Needs ROOM, SOFA, TABLE, SON_P, FAN and a `private fan` field + `this.fan.rotation.y` in update().
